import 'dotenv/config'

import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/db'

type BackupAsset = {
  url: string
  folderId: string | null
}

function getArgument(name: string) {
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : undefined
}

function decodeCopyValue(value: string) {
  if (value === String.raw`\N`) return null

  return value.replace(/\\([btnrfv\\])/g, (_match, escaped: string) => {
    const replacements: Record<string, string> = {
      b: '\b',
      f: '\f',
      n: '\n',
      r: '\r',
      t: '\t',
      v: '\v',
      '\\': '\\',
    }
    return replacements[escaped] ?? escaped
  })
}

function extractCopyRows(sql: string, tableName: string) {
  const marker = `COPY public."${tableName}" `
  const start = sql.indexOf(marker)
  if (start < 0) throw new Error(`Không tìm thấy dữ liệu bảng ${tableName} trong backup.`)

  const dataStart = sql.indexOf('\n', start)
  const remainingSql = dataStart >= 0 ? sql.slice(dataStart + 1) : ''
  const terminator = remainingSql.match(/\r?\n\\\.\r?\n/)
  if (dataStart < 0 || !terminator || terminator.index === undefined) {
    throw new Error(`Khối COPY của bảng ${tableName} không hợp lệ.`)
  }

  return remainingSql
    .slice(0, terminator.index)
    .split(/\r?\n/)
    .filter(Boolean)
    .map(line => line.split('\t').map(decodeCopyValue))
}

function readBackup(dumpPath: string) {
  const restore = spawnSync(
    'pg_restore',
    ['--data-only', '--table=Asset', '--table=MediaFolder', '--file=-', dumpPath],
    { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 },
  )

  if (restore.error) throw restore.error
  if (restore.status !== 0) {
    throw new Error(restore.stderr || `pg_restore kết thúc với mã ${restore.status}.`)
  }
  if (restore.stdout.includes('\uFFFD') || restore.stderr.includes('\uFFFD')) {
    throw new Error('Dữ liệu pg_restore không hợp lệ UTF-8.')
  }

  const assets: BackupAsset[] = extractCopyRows(restore.stdout, 'Asset').map(columns => ({
    url: columns[1] || '',
    folderId: columns[6],
  }))

  const folders = extractCopyRows(restore.stdout, 'MediaFolder').map(columns => ({
    id: columns[0] || '',
    name: columns[1] || '',
  }))

  return { assets, folders }
}

async function main() {
  const dumpArgument = getArgument('--dump')
  if (!dumpArgument) {
    throw new Error('Thiếu đường dẫn backup. Ví dụ: --dump D:\\backup\\mvpx.dump')
  }

  const shouldApply = process.argv.includes('--apply')
  const shouldPruneUnmapped = process.argv.includes('--prune-unmapped')
  const dumpPath = path.resolve(dumpArgument)
  const backup = readBackup(dumpPath)
  const currentAssets = await prisma.asset.findMany({
    select: { url: true, folderId: true },
  })
  const currentFolders = await prisma.mediaFolder.findMany({
    select: { id: true, name: true },
  })

  const currentUrls = new Set(currentAssets.map(asset => asset.url))
  const currentFolderIds = new Set(currentFolders.map(folder => folder.id))
  const backupFolderNames = new Map(backup.folders.map(folder => [folder.id, folder.name]))
  const mappedAssets = backup.assets.filter(asset => asset.folderId && currentUrls.has(asset.url))
  const missingFolderIds = [...new Set(
    mappedAssets
      .map(asset => asset.folderId)
      .filter((folderId): folderId is string => Boolean(folderId) && !currentFolderIds.has(folderId)),
  )]

  if (missingFolderIds.length > 0) {
    throw new Error(`Database thiếu ${missingFolderIds.length} thư mục có trong backup: ${missingFolderIds.join(', ')}`)
  }

  const mappingsByFolder = new Map<string, string[]>()
  for (const asset of mappedAssets) {
    const folderId = asset.folderId as string
    const urls = mappingsByFolder.get(folderId) || []
    urls.push(asset.url)
    mappingsByFolder.set(folderId, urls)
  }

  const changedAssets = mappedAssets.filter(asset => {
    const current = currentAssets.find(item => item.url === asset.url)
    return current?.folderId !== asset.folderId
  })
  const changedCount = changedAssets.length
  const backupUrls = new Set(backup.assets.map(asset => asset.url))
  const withoutBackupMapping = currentAssets.filter(asset => !backupUrls.has(asset.url))
  const missingCurrentFiles = backup.assets.filter(asset => !currentUrls.has(asset.url))

  console.log(`Backup có ${backup.assets.length} media và ${backup.folders.length} thư mục.`)
  console.log(`Database hiện có ${currentAssets.length} media và ${currentFolders.length} thư mục.`)
  console.log(`Khớp được ${mappedAssets.length} media có thư mục theo URL.`)
  console.log(`Cần cập nhật ${changedCount} quan hệ thư mục.`)
  console.log(`${withoutBackupMapping.length} media hiện tại không có trong backup.`)
  console.log(`${missingCurrentFiles.length} media trong backup không tồn tại ở database hiện tại.`)

  for (const [folderId, urls] of mappingsByFolder) {
    const folderName = currentFolders.find(folder => folder.id === folderId)?.name
      || backupFolderNames.get(folderId)
      || folderId
    console.log(`- ${folderName}: ${urls.length} media`)
  }

  if (shouldPruneUnmapped && withoutBackupMapping.length > 0) {
    console.log(`${withoutBackupMapping.length} metadata ngoài backup sẽ bị xóa; file vật lý được giữ nguyên.`)
  }

  if (!shouldApply || (changedCount === 0 && (!shouldPruneUnmapped || withoutBackupMapping.length === 0))) {
    if (!shouldApply && (changedCount > 0 || (shouldPruneUnmapped && withoutBackupMapping.length > 0))) {
      console.log('Chạy lại với --apply để thực hiện các thay đổi đã liệt kê.')
    }
    return
  }

  const result = await prisma.$transaction(
    async transaction => {
      let updatedCount = 0

      const changedMappingsByFolder = new Map<string, string[]>()
      for (const asset of changedAssets) {
        const folderId = asset.folderId as string
        const urls = changedMappingsByFolder.get(folderId) || []
        urls.push(asset.url)
        changedMappingsByFolder.set(folderId, urls)
      }

      for (const [folderId, urls] of changedMappingsByFolder) {
        const updateResult = await transaction.asset.updateMany({
          where: { url: { in: urls } },
          data: { folderId },
        })
        updatedCount += updateResult.count
      }

      const deleteResult = shouldPruneUnmapped && withoutBackupMapping.length > 0
        ? await transaction.asset.deleteMany({
            where: { url: { in: withoutBackupMapping.map(asset => asset.url) } },
          })
        : { count: 0 }

      return { updatedCount, deletedCount: deleteResult.count }
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  )

  console.log(`Đã khôi phục thư mục cho ${result.updatedCount} media.`)
  console.log(`Đã xóa ${result.deletedCount} metadata media ngoài backup; không xóa file vật lý.`)
}

main()
  .catch(error => {
    console.error('Khôi phục thư mục media thất bại:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

import 'dotenv/config'

import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/db'

const MIME_TYPES: Record<string, string> = {
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}

type UploadFile = {
  url: string
  fileName: string
  mimeType: string
  sizeBytes: number
  createdAt: Date
}

async function scanUploads(uploadRoot: string): Promise<UploadFile[]> {
  const files: UploadFile[] = []

  async function scanDirectory(directory: string) {
    const entries = await readdir(directory, { withFileTypes: true })

    for (const entry of entries) {
      const absolutePath = path.join(directory, entry.name)

      if (entry.isDirectory()) {
        await scanDirectory(absolutePath)
        continue
      }

      if (!entry.isFile()) continue

      const extension = path.extname(entry.name).toLowerCase()
      const mimeType = MIME_TYPES[extension]
      if (!mimeType) continue

      const fileStat = await stat(absolutePath)
      const relativePath = path.relative(uploadRoot, absolutePath).split(path.sep).join('/')

      files.push({
        url: `/uploads/${relativePath}`,
        fileName: entry.name,
        mimeType,
        sizeBytes: fileStat.size,
        createdAt: fileStat.mtime,
      })
    }
  }

  await scanDirectory(uploadRoot)
  return files
}

async function main() {
  const shouldApply = process.argv.includes('--apply')
  const uploadRoot = path.resolve(process.cwd(), 'public', 'uploads')
  const diskFiles = await scanUploads(uploadRoot)
  const uniqueFiles = [...new Map(diskFiles.map(file => [file.url, file])).values()]

  const existingAssets = await prisma.asset.findMany({ select: { url: true } })
  const existingUrls = new Set(existingAssets.map(asset => asset.url))
  const missingFiles = uniqueFiles.filter(file => !existingUrls.has(file.url))

  console.log(`Đã quét ${uniqueFiles.length} file ảnh trong ${uploadRoot}.`)
  console.log(`Database hiện có ${existingAssets.length} bản ghi media.`)
  console.log(`Cần bổ sung ${missingFiles.length} bản ghi media.`)

  if (!shouldApply || missingFiles.length === 0) {
    if (!shouldApply && missingFiles.length > 0) {
      console.log('Chạy lại với --apply để ghi các bản ghi còn thiếu vào database.')
    }
    return
  }

  const result = await prisma.$transaction(
    async transaction => {
      const currentAssets = await transaction.asset.findMany({ select: { url: true } })
      const currentUrls = new Set(currentAssets.map(asset => asset.url))
      const assetsToCreate = missingFiles.filter(file => !currentUrls.has(file.url))

      if (assetsToCreate.length === 0) return { count: 0 }

      return transaction.asset.createMany({
        data: assetsToCreate.map(file => ({ ...file, folderId: null })),
      })
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  )

  console.log(`Đã thêm ${result.count} bản ghi media vào database.`)
}

main()
  .catch(error => {
    console.error('Đồng bộ media thất bại:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

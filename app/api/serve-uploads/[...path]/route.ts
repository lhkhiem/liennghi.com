import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import { readFile } from 'fs/promises'

const CONTENT_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
}

async function readUploadFile(uploadRoot: string, pathSegments: string[]) {
  if (pathSegments.length === 0 || pathSegments.some(segment => !segment || segment === '.' || segment === '..' || segment.includes('\0'))) {
    return null
  }

  const normalizedRoot = path.resolve(uploadRoot)
  const requestedPath = path.resolve(normalizedRoot, ...pathSegments)
  const rootPrefix = `${normalizedRoot}${path.sep}`

  if (!requestedPath.startsWith(rootPrefix)) {
    return null
  }

  const candidates = [requestedPath]
  const webpPath = requestedPath.replace(/\.[^.]+$/, '.webp')
  if (webpPath !== requestedPath) candidates.push(webpPath)

  for (const candidate of candidates) {
    try {
      return { buffer: await readFile(candidate), filePath: candidate }
    } catch (error: any) {
      if (error?.code !== 'ENOENT' && error?.code !== 'EISDIR') throw error
    }
  }

  return null
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> | { path: string[] } }
) {
  try {
    const resolvedParams = await Promise.resolve(params)
    const pathSegments = resolvedParams.path || []

    // Xác định thư mục rootDir chuẩn xác
    let rootDir = process.cwd()
    if (rootDir.includes('.next/standalone') || rootDir.includes('.next\\standalone')) {
      rootDir = path.join(rootDir, '../../')
    }

    const uploadRoot = path.join(rootDir, 'public', 'uploads')
    const file = await readUploadFile(uploadRoot, pathSegments)
    if (!file) return new NextResponse('File not found', { status: 404 })

    const ext = path.extname(file.filePath).toLowerCase()
    const contentType = CONTENT_TYPES[ext] || 'application/octet-stream'

    return new NextResponse(file.buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    })
  } catch (error: any) {
    console.error('Lỗi khi đọc file serve-uploads:', error)
    return new NextResponse(`Internal Server Error: ${error?.message || String(error)}`, { status: 500 })
  }
}

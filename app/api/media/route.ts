import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const requestedFolderId = searchParams.get('folderId')
    const folderId = requestedFolderId && requestedFolderId !== 'root' && requestedFolderId !== 'null'
      ? requestedFolderId
      : null

    const assetFilter = search ? {
      OR: [
        { fileName: { contains: search, mode: 'insensitive' as const } },
        { url: { contains: search, mode: 'insensitive' as const } },
      ]
    } : { folderId }

    const assets = await prisma.asset.findMany({
      where: assetFilter,
      orderBy: { createdAt: 'desc' },
    })

    const folders = !search ? await prisma.mediaFolder.findMany({
      where: {
        parentId: folderId
      },
      orderBy: { createdAt: 'desc' },
    }) : []

    const allFolders = await prisma.mediaFolder.findMany({
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({ data: assets, folders: folders, allFolders: allFolders })
  } catch (error) {
    console.error('Error fetching media:', error)
    return NextResponse.json({ error: 'Không thể tải danh sách ảnh' }, { status: 500 })
  }
}

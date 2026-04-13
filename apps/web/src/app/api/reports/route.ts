import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { devStore, isDev } from '@/lib/dev-store'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const taskId = searchParams.get('taskId') ?? undefined
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '20')

  if (isDev) {
    const allReports = devStore.reports.findMany(session.user.id, taskId)
    const total = allReports.length
    const reports = allReports.slice((page - 1) * limit, page * limit)
    return NextResponse.json({ success: true, data: reports, total, page, limit })
  }

  const { prisma } = await import('@rnr/database')
  const skip = (page - 1) * limit
  const where = {
    task: { userId: session.user.id },
    ...(taskId && { taskId }),
  }

  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        task: { select: { title: true, topic: true } },
        deliveryLogs: true,
      },
    }),
    prisma.report.count({ where }),
  ])

  return NextResponse.json({ success: true, data: reports, total, page, limit })
}

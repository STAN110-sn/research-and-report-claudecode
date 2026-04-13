import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@rnr/database'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const report = await prisma.report.findFirst({
    where: { id, task: { userId: session.user.id } },
    include: {
      task: { select: { title: true, topic: true, reportFormat: true } },
      deliveryLogs: true,
    },
  })

  if (!report) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ success: true, data: report })
}

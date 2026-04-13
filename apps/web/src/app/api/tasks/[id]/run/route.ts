import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { devStore, isDev } from '@/lib/dev-store'
import { enqueueResearchJob } from '@/lib/queue'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  if (isDev) {
    const task = devStore.tasks.findFirst(id, session.user.id)
    if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    console.log(`[DEV] Research job would be queued for task ${id}`)
    return NextResponse.json({ success: true, message: 'Research job queued (dev mode - no worker)' })
  }

  const { prisma } = await import('@rnr/database')
  const task = await prisma.researchTask.findFirst({
    where: { id, userId: session.user.id },
  })
  if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await enqueueResearchJob(id, true)

  return NextResponse.json({ success: true, message: 'Research job queued' })
}

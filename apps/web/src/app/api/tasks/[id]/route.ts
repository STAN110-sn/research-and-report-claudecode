import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { updateResearchTaskSchema, SCHEDULE_PRESETS } from '@rnr/shared'
import { devStore, isDev } from '@/lib/dev-store'
import { registerTaskSchedule, removeTaskSchedule } from '@/lib/queue'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  if (isDev) {
    const task = devStore.tasks.findFirst(id, session.user.id)
    if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ success: true, data: task })
  }

  const { prisma } = await import('@rnr/database')
  const task = await prisma.researchTask.findFirst({ where: { id, userId: session.user.id } })
  if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ success: true, data: task })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const parsed = updateResearchTaskSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }

  const { scheduleType, cronExpression, timezone, ...rest } = parsed.data

  if (isDev) {
    const existing = devStore.tasks.findFirst(id, session.user.id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const task = devStore.tasks.update(id, {
      ...rest,
      ...(scheduleType && { scheduleType }),
      ...(cronExpression && { cronExpression }),
      ...(timezone && { timezone }),
    })
    return NextResponse.json({ success: true, data: task })
  }

  const { prisma } = await import('@rnr/database')
  const existing = await prisma.researchTask.findFirst({ where: { id, userId: session.user.id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const resolvedCron =
    scheduleType === 'CUSTOM'
      ? cronExpression
      : scheduleType === 'DAILY'
        ? SCHEDULE_PRESETS.DAILY.cronExpression
        : scheduleType === 'WEEKLY'
          ? SCHEDULE_PRESETS.WEEKLY.cronExpression
          : existing.cronExpression

  const task = await prisma.researchTask.update({
    where: { id },
    data: {
      ...rest,
      ...(scheduleType && { scheduleType }),
      ...(resolvedCron && { cronExpression: resolvedCron }),
      ...(timezone && { timezone }),
      ...(rest.deliveryConfig && { deliveryConfig: rest.deliveryConfig as object }),
    },
  })

  if (task.cronExpression) {
    await registerTaskSchedule(task.id, task.cronExpression, task.timezone)
  }

  return NextResponse.json({ success: true, data: task })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  if (isDev) {
    const existing = devStore.tasks.findFirst(id, session.user.id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    devStore.tasks.delete(id)
    return NextResponse.json({ success: true })
  }

  const { prisma } = await import('@rnr/database')
  const existing = await prisma.researchTask.findFirst({ where: { id, userId: session.user.id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await removeTaskSchedule(id)
  await prisma.researchTask.delete({ where: { id } })

  return NextResponse.json({ success: true })
}

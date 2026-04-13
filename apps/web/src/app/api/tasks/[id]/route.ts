import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@rnr/database'
import { updateResearchTaskSchema } from '@rnr/shared'
import { SCHEDULE_PRESETS } from '@rnr/shared'
import { registerTaskSchedule, removeTaskSchedule } from '@/lib/queue'

async function getTaskForUser(id: string, userId: string) {
  return prisma.researchTask.findFirst({ where: { id, userId } })
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const task = await getTaskForUser(id, session.user.id)
  if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ success: true, data: task })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const existing = await getTaskForUser(id, session.user.id)
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await req.json()
  const parsed = updateResearchTaskSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }

  const { scheduleType, cronExpression, timezone, ...rest } = parsed.data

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

  // Update BullMQ scheduler
  const effectiveCron = task.cronExpression
  if (effectiveCron) {
    await registerTaskSchedule(task.id, effectiveCron, task.timezone)
  }

  return NextResponse.json({ success: true, data: task })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const existing = await getTaskForUser(id, session.user.id)
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await removeTaskSchedule(id)
  await prisma.researchTask.delete({ where: { id } })

  return NextResponse.json({ success: true })
}

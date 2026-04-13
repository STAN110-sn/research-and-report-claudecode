import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@rnr/database'
import { createResearchTaskSchema } from '@rnr/shared'
import { SCHEDULE_PRESETS } from '@rnr/shared'
import { registerTaskSchedule } from '@/lib/queue'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '20')
  const skip = (page - 1) * limit

  const [tasks, total] = await Promise.all([
    prisma.researchTask.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { _count: { select: { reports: true } } },
    }),
    prisma.researchTask.count({ where: { userId: session.user.id } }),
  ])

  return NextResponse.json({ success: true, data: tasks, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = createResearchTaskSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
    }

    const { scheduleType, cronExpression, timezone, ...rest } = parsed.data

    // Resolve cron expression
    const resolvedCron =
      scheduleType === 'CUSTOM'
        ? cronExpression
        : scheduleType === 'DAILY'
          ? SCHEDULE_PRESETS.DAILY.cronExpression
          : SCHEDULE_PRESETS.WEEKLY.cronExpression

    const task = await prisma.researchTask.create({
      data: {
        ...rest,
        userId: session.user.id,
        scheduleType,
        cronExpression: resolvedCron,
        timezone,
        deliveryConfig: rest.deliveryConfig as object,
      },
    })

    // Register BullMQ cron job
    if (resolvedCron) {
      await registerTaskSchedule(task.id, resolvedCron, timezone)
    }

    return NextResponse.json({ success: true, data: task }, { status: 201 })
  } catch (err) {
    console.error('[tasks POST]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

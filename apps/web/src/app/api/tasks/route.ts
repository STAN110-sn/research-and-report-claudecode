import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { createResearchTaskSchema, SCHEDULE_PRESETS } from '@rnr/shared'
import { devStore, isDev } from '@/lib/dev-store'
import { registerTaskSchedule } from '@/lib/queue'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '20')

  if (isDev) {
    const allTasks = devStore.tasks.findMany(session.user.id)
    const total = allTasks.length
    const tasks = allTasks.slice((page - 1) * limit, page * limit)
    return NextResponse.json({ success: true, data: tasks, total, page, limit })
  }

  const { prisma } = await import('@rnr/database')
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
    const resolvedCron =
      scheduleType === 'CUSTOM'
        ? cronExpression
        : scheduleType === 'DAILY'
          ? SCHEDULE_PRESETS.DAILY.cronExpression
          : SCHEDULE_PRESETS.WEEKLY.cronExpression

    if (isDev) {
      const task = devStore.tasks.create({
        ...rest,
        userId: session.user.id,
        scheduleType,
        cronExpression: resolvedCron ?? null,
        timezone,
        isActive: true,
        lastRunAt: null,
        nextRunAt: null,
        deliveryConfig: rest.deliveryConfig ?? {},
      })
      return NextResponse.json({ success: true, data: task }, { status: 201 })
    }

    const { prisma } = await import('@rnr/database')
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

    if (resolvedCron) {
      await registerTaskSchedule(task.id, resolvedCron, timezone)
    }

    return NextResponse.json({ success: true, data: task }, { status: 201 })
  } catch (err) {
    console.error('[tasks POST]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

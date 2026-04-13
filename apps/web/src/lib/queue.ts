import { QUEUE_NAMES } from '@rnr/shared'
import type { ResearchJobPayload, DeliveryJobPayload, TrendJobPayload } from '@rnr/shared'

const isDev = process.env.NODE_ENV === 'development'

// Lazy-load BullMQ only in non-dev environments to avoid Redis connection requirement
let _researchQueue: import('bullmq').Queue<ResearchJobPayload> | null = null
let _deliveryQueue: import('bullmq').Queue<DeliveryJobPayload> | null = null
let _trendQueue: import('bullmq').Queue<TrendJobPayload> | null = null

function getQueues() {
  if (isDev) return { researchQueue: null, deliveryQueue: null, trendQueue: null }
  if (!_researchQueue) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Queue } = require('bullmq')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const IORedis = require('ioredis')
    const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
      maxRetriesPerRequest: null,
    })
    _researchQueue = new Queue<ResearchJobPayload>(QUEUE_NAMES.RESEARCH, { connection })
    _deliveryQueue = new Queue<DeliveryJobPayload>(QUEUE_NAMES.DELIVERY, { connection })
    _trendQueue = new Queue<TrendJobPayload>(QUEUE_NAMES.TREND, { connection })
  }
  return { researchQueue: _researchQueue, deliveryQueue: _deliveryQueue, trendQueue: _trendQueue }
}

export async function enqueueResearchJob(taskId: string, immediate = false) {
  if (isDev) {
    console.log(`[DEV] enqueueResearchJob skipped for task ${taskId}`)
    return
  }
  if (immediate) {
    const { researchQueue } = getQueues()
    return researchQueue!.add(
      'run-research',
      { taskId, triggeredBy: 'manual' },
      { attempts: 3, backoff: { type: 'exponential', delay: 5000 } }
    )
  }
}

export async function registerTaskSchedule(
  taskId: string,
  cronExpression: string,
  timezone: string
) {
  if (isDev) {
    console.log(`[DEV] registerTaskSchedule skipped for task ${taskId}`)
    return
  }
  const { researchQueue } = getQueues()
  await researchQueue!.upsertJobScheduler(
    `task-${taskId}`,
    { pattern: cronExpression, tz: timezone },
    {
      name: 'run-research',
      data: { taskId, triggeredBy: 'schedule' },
      opts: { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
    }
  )
}

export async function removeTaskSchedule(taskId: string) {
  if (isDev) {
    console.log(`[DEV] removeTaskSchedule skipped for task ${taskId}`)
    return
  }
  const { researchQueue } = getQueues()
  await researchQueue!.removeJobScheduler(`task-${taskId}`)
}

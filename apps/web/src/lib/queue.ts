import { Queue } from 'bullmq'
import IORedis from 'ioredis'
import { QUEUE_NAMES } from '@rnr/shared'
import type { ResearchJobPayload, DeliveryJobPayload, TrendJobPayload } from '@rnr/shared'

const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
})

export const researchQueue = new Queue<ResearchJobPayload>(QUEUE_NAMES.RESEARCH, { connection })
export const deliveryQueue = new Queue<DeliveryJobPayload>(QUEUE_NAMES.DELIVERY, { connection })
export const trendQueue = new Queue<TrendJobPayload>(QUEUE_NAMES.TREND, { connection })

export async function enqueueResearchJob(taskId: string, immediate = false) {
  if (immediate) {
    return researchQueue.add(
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
  await researchQueue.upsertJobScheduler(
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
  await researchQueue.removeJobScheduler(`task-${taskId}`)
}

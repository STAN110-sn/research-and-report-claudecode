import 'dotenv/config'
import { Worker } from 'bullmq'
import IORedis from 'ioredis'
import { QUEUE_NAMES } from '@rnr/shared'
import { researchProcessor } from './processors/research.processor.js'
import { deliveryProcessor } from './processors/delivery.processor.js'
import { trendProcessor } from './processors/trend.processor.js'

console.log('[worker] Starting Research & Report worker...')

const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
})

const workers = [
  new Worker(QUEUE_NAMES.RESEARCH, researchProcessor, {
    connection,
    concurrency: 2,
  }),
  new Worker(QUEUE_NAMES.DELIVERY, deliveryProcessor, {
    connection,
    concurrency: 5,
  }),
  new Worker(QUEUE_NAMES.TREND, trendProcessor, {
    connection,
    concurrency: 3,
  }),
]

workers.forEach((worker) => {
  worker.on('completed', (job) => {
    console.log(`[worker] Job ${job.id} on ${worker.name} completed`)
  })
  worker.on('failed', (job, err) => {
    console.error(`[worker] Job ${job?.id} on ${worker.name} failed:`, err.message)
  })
})

console.log(`[worker] Listening on queues: ${Object.values(QUEUE_NAMES).join(', ')}`)

// Graceful shutdown (critical for Heroku SIGTERM)
const shutdown = async () => {
  console.log('[worker] SIGTERM received, shutting down gracefully...')
  await Promise.all(workers.map((w) => w.close()))
  await connection.quit()
  console.log('[worker] Shutdown complete')
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

import type { Job } from 'bullmq'
import { prisma } from '@rnr/database'
import { runResearchPipeline } from '@rnr/research-engine'
import type { ResearchJobPayload, DeliveryJobPayload, TrendJobPayload } from '@rnr/shared'
import { QUEUE_NAMES } from '@rnr/shared'
import { Queue } from 'bullmq'
import IORedis from 'ioredis'

const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
})

const deliveryQueue = new Queue<DeliveryJobPayload>(QUEUE_NAMES.DELIVERY, { connection })
const trendQueue = new Queue<TrendJobPayload>(QUEUE_NAMES.TREND, { connection })

export async function researchProcessor(job: Job<ResearchJobPayload>) {
  const { taskId } = job.data
  console.log(`[research-processor] Starting job for task ${taskId}`)

  // Fetch task from DB
  const task = await prisma.researchTask.findUnique({ where: { id: taskId } })
  if (!task || !task.isActive) {
    console.log(`[research-processor] Task ${taskId} not found or inactive, skipping`)
    return
  }

  // Create pending report
  const report = await prisma.report.create({
    data: {
      taskId,
      title: `${task.title} - ${new Date().toLocaleDateString('ja-JP')}`,
      contentMarkdown: '',
      sourcesUsed: [],
      searchQueries: [],
      status: 'GENERATING',
    },
  })

  try {
    await job.updateProgress(10)

    const result = await runResearchPipeline({
      topic: task.topic,
      mandatoryUrls: task.mandatoryUrls,
      additionalNotes: task.additionalNotes ?? undefined,
      reportLength: task.reportLength,
      reportFormat: task.reportFormat,
    })

    await job.updateProgress(80)

    // Save report
    await prisma.report.update({
      where: { id: report.id },
      data: {
        title: result.title,
        contentMarkdown: result.contentMarkdown,
        contentHtml: result.contentHtml,
        sourcesUsed: result.sourcesUsed as object[],
        searchQueries: result.searchQueries,
        tokenUsage: result.tokenUsage as object,
        generationTimeMs: result.generationTimeMs,
        status: 'COMPLETED',
      },
    })

    // Update task last run time
    await prisma.researchTask.update({
      where: { id: taskId },
      data: { lastRunAt: new Date() },
    })

    // Enqueue delivery and trend jobs
    const deliveryConfig = task.deliveryConfig as {
      email?: { enabled: boolean }
      slack?: { enabled: boolean }
      drive?: { enabled: boolean }
    }

    const channels: DeliveryJobPayload['channels'] = []
    if (deliveryConfig.email?.enabled) channels.push('EMAIL')
    if (deliveryConfig.slack?.enabled) channels.push('SLACK')
    if (deliveryConfig.drive?.enabled) channels.push('GOOGLE_DRIVE')

    if (channels.length > 0) {
      await deliveryQueue.add('deliver-report', { reportId: report.id, channels })
    }

    await trendQueue.add('extract-trend', { taskId, reportId: report.id })

    await job.updateProgress(100)
    console.log(`[research-processor] Completed job for task ${taskId}, report ${report.id}`)
  } catch (err) {
    console.error(`[research-processor] Failed for task ${taskId}:`, err)
    await prisma.report.update({
      where: { id: report.id },
      data: {
        status: 'FAILED',
        errorMessage: err instanceof Error ? err.message : String(err),
      },
    })
    throw err // BullMQ will retry
  }
}

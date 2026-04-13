import type { Job } from 'bullmq'
import { prisma } from '@rnr/database'
import { extractTrendData } from '@rnr/research-engine'
import type { TrendJobPayload } from '@rnr/shared'

export async function trendProcessor(job: Job<TrendJobPayload>) {
  const { taskId, reportId } = job.data
  console.log(`[trend-processor] Extracting trend data from report ${reportId}`)

  const report = await prisma.report.findUnique({ where: { id: reportId } })
  if (!report || report.status !== 'COMPLETED') return

  try {
    const trendData = await extractTrendData(report.contentMarkdown)

    const now = new Date()
    await prisma.trendSnapshot.create({
      data: {
        taskId,
        reportId,
        keyTopics: trendData.keyTopics,
        sentiment: trendData.sentiment as object | undefined,
        keyFindings: trendData.keyFindings as object[],
        dataPoints: trendData.dataPoints as object,
        periodStart: new Date(now.getTime() - 24 * 60 * 60 * 1000), // 24h window
        periodEnd: now,
      },
    })

    console.log(`[trend-processor] Created trend snapshot for task ${taskId}`)
  } catch (err) {
    console.error(`[trend-processor] Failed for report ${reportId}:`, err)
    throw err
  }
}

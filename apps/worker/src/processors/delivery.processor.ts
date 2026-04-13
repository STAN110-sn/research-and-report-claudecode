import type { Job } from 'bullmq'
import { prisma } from '@rnr/database'
import type { DeliveryJobPayload } from '@rnr/shared'

export async function deliveryProcessor(job: Job<DeliveryJobPayload>) {
  const { reportId, channels } = job.data
  console.log(`[delivery-processor] Delivering report ${reportId} to ${channels.join(', ')}`)

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { task: { include: { user: true } } },
  })
  if (!report || report.status !== 'COMPLETED') {
    console.warn(`[delivery-processor] Report ${reportId} not found or not completed`)
    return
  }

  const deliveryConfig = report.task.deliveryConfig as Record<string, Record<string, unknown>>

  for (const channel of channels) {
    const log = await prisma.deliveryLog.create({
      data: { reportId, channel, status: 'PENDING' },
    })

    try {
      let metadata: Record<string, unknown> = {}

      if (channel === 'EMAIL') {
        const { Resend } = await import('resend')
        const resend = new Resend(process.env.RESEND_API_KEY)
        const recipients =
          (deliveryConfig.email?.recipients as string[]) ??
          (report.task.user.notificationEmail ? [report.task.user.notificationEmail] : [report.task.user.email])

        const result = await resend.emails.send({
          from: process.env.EMAIL_FROM ?? 'Research Report <noreply@example.com>',
          to: recipients,
          subject: `[Research Report] ${report.title}`,
          html: report.contentHtml ?? `<pre>${report.contentMarkdown}</pre>`,
        })
        metadata = { messageId: result.data?.id, recipients }
      }

      if (channel === 'SLACK') {
        const { WebClient } = await import('@slack/web-api')
        const slack = new WebClient(
          report.task.user.slackToken ?? process.env.SLACK_BOT_TOKEN
        )
        const slackChannel = deliveryConfig.slack?.channel as string
        const result = await slack.chat.postMessage({
          channel: slackChannel,
          text: `📊 *New Research Report: ${report.title}*\n\n${report.contentMarkdown.slice(0, 500)}...\n\n_View full report in Research & Report app_`,
          mrkdwn: true,
        })
        metadata = { messageId: result.ts, channel: slackChannel }
      }

      if (channel === 'GOOGLE_DRIVE') {
        const { google } = await import('googleapis')
        const tokenData = report.task.user.googleDriveToken
          ? JSON.parse(report.task.user.googleDriveToken)
          : null

        if (!tokenData) {
          throw new Error('Google Drive not connected for this user')
        }

        const auth = new google.auth.OAuth2(
          process.env.GOOGLE_DRIVE_CLIENT_ID,
          process.env.GOOGLE_DRIVE_CLIENT_SECRET
        )
        auth.setCredentials(tokenData)

        const drive = google.drive({ version: 'v3', auth })
        const folderId = deliveryConfig.drive?.folderId as string | undefined

        const result = await drive.files.create({
          requestBody: {
            name: `${report.title}.md`,
            mimeType: 'text/plain',
            ...(folderId && { parents: [folderId] }),
          },
          media: { mimeType: 'text/plain', body: report.contentMarkdown },
        })
        metadata = { fileId: result.data.id, fileName: result.data.name }
      }

      await prisma.deliveryLog.update({
        where: { id: log.id },
        data: { status: 'DELIVERED', metadata: metadata as object, deliveredAt: new Date() },
      })

      console.log(`[delivery-processor] Delivered to ${channel} for report ${reportId}`)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)
      console.error(`[delivery-processor] Failed to deliver to ${channel}:`, errorMessage)
      await prisma.deliveryLog.update({
        where: { id: log.id },
        data: { status: 'FAILED', errorMessage },
      })
    }
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { z } from 'zod'

const testDeliverySchema = z.object({
  channel: z.enum(['EMAIL', 'SLACK', 'GOOGLE_DRIVE']),
  config: z.record(z.unknown()),
})

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = testDeliverySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }

  const { channel } = parsed.data

  try {
    if (channel === 'EMAIL') {
      const { Resend } = await import('resend')
      const resend = new Resend(process.env.RESEND_API_KEY)
      await resend.emails.send({
        from: process.env.EMAIL_FROM ?? 'Research Report <noreply@example.com>',
        to: [session.user.email!],
        subject: '[Test] Research & Report Delivery Test',
        text: 'This is a test email from Research & Report. Your email delivery is configured correctly!',
      })
    } else if (channel === 'SLACK') {
      const { WebClient } = await import('@slack/web-api')
      const slack = new WebClient(process.env.SLACK_BOT_TOKEN)
      await slack.chat.postMessage({
        channel: (parsed.data.config.channel as string) ?? '#general',
        text: '🔬 Test message from Research & Report. Slack delivery is configured correctly!',
      })
    } else if (channel === 'GOOGLE_DRIVE') {
      return NextResponse.json({ error: 'Google Drive test not yet implemented' }, { status: 501 })
    }

    return NextResponse.json({ success: true, message: `Test ${channel} delivery sent` })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Delivery test failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

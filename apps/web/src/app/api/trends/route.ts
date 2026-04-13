import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@rnr/database'
import Anthropic from '@anthropic-ai/sdk'
import { AI_MODELS } from '@rnr/shared'
import { buildTrendSummaryPrompt } from '@rnr/research-engine/src/prompts/trend-analysis.js'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const taskId = searchParams.get('taskId')
  if (!taskId) return NextResponse.json({ error: 'taskId is required' }, { status: 400 })

  // Verify ownership
  const task = await prisma.researchTask.findFirst({
    where: { id: taskId, userId: session.user.id },
  })
  if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const snapshots = await prisma.trendSnapshot.findMany({
    where: { taskId },
    orderBy: { periodStart: 'asc' },
    take: 12, // last 12 data points
  })

  if (snapshots.length < 2) {
    return NextResponse.json({
      success: true,
      data: { snapshots, summary: null, hasEnoughData: false },
    })
  }

  // Generate AI trend summary
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const prompt = buildTrendSummaryPrompt(
    task.topic,
    snapshots.map((s) => ({
      periodStart: s.periodStart.toISOString(),
      keyFindings: s.keyFindings as Array<{ finding: string; confidence: number }>,
      keyTopics: s.keyTopics,
    }))
  )

  const response = await anthropic.messages.create({
    model: AI_MODELS.TREND,
    max_tokens: 1500,
    messages: [{ role: 'user', content: prompt }],
  })

  const summary = response.content[0].type === 'text' ? response.content[0].text : null

  return NextResponse.json({
    success: true,
    data: { snapshots, summary, hasEnoughData: true },
  })
}

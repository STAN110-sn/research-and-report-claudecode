import Anthropic from '@anthropic-ai/sdk'
import type { ReportLength } from '@rnr/shared'
import type { ResearchSource } from '@rnr/shared'
import { AI_MODELS, REPORT_LENGTH_CONFIG } from '@rnr/shared'
import { buildResearchSystemPrompt, buildResearchUserPrompt } from '../prompts/research.js'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface SynthesisResult {
  title: string
  contentMarkdown: string
  tokenUsage: { inputTokens: number; outputTokens: number }
}

export async function synthesizeReport(
  topic: string,
  sources: ResearchSource[],
  reportLength: ReportLength,
  additionalNotes?: string
): Promise<SynthesisResult> {
  const config = REPORT_LENGTH_CONFIG[reportLength]

  const response = await anthropic.messages.create({
    model: AI_MODELS.SYNTHESIS,
    max_tokens: config.maxTokens,
    system: buildResearchSystemPrompt(reportLength),
    messages: [
      {
        role: 'user',
        content: buildResearchUserPrompt(topic, sources, additionalNotes),
      },
    ],
  })

  const contentMarkdown =
    response.content[0].type === 'text' ? response.content[0].text : 'Report generation failed.'

  // Extract title from first H1 or H2 heading
  const titleMatch = contentMarkdown.match(/^#{1,2}\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1].trim() : topic

  return {
    title,
    contentMarkdown,
    tokenUsage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  }
}

export interface TrendExtractionResult {
  keyTopics: string[]
  sentiment: { overall: number; breakdown: Array<{ topic: string; score: number }> } | null
  keyFindings: Array<{ finding: string; confidence: number }>
  dataPoints: Record<string, unknown>
}

export async function extractTrendData(reportMarkdown: string): Promise<TrendExtractionResult> {
  const { buildTrendExtractionPrompt } = await import('../prompts/trend-analysis.js')

  const response = await anthropic.messages.create({
    model: AI_MODELS.TREND,
    max_tokens: 2000,
    messages: [{ role: 'user', content: buildTrendExtractionPrompt(reportMarkdown) }],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}'

  try {
    return JSON.parse(text)
  } catch {
    return {
      keyTopics: [],
      sentiment: null,
      keyFindings: [],
      dataPoints: {},
    }
  }
}

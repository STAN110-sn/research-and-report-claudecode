import type { ReportFormat, ReportLength } from '@rnr/shared'
import type { ResearchSource } from '@rnr/shared'
import { fetchUrls } from './url-fetcher.js'
import { generateSearchQueries, searchWeb } from './web-searcher.js'
import { synthesizeReport } from './synthesizer.js'
import { formatReport } from './formatter.js'

export interface ResearchInput {
  topic: string
  mandatoryUrls: string[]
  additionalNotes?: string
  reportLength: ReportLength
  reportFormat: ReportFormat
}

export interface ResearchOutput {
  title: string
  contentMarkdown: string
  contentHtml?: string
  sourcesUsed: ResearchSource[]
  searchQueries: string[]
  tokenUsage: { inputTokens: number; outputTokens: number }
  generationTimeMs: number
}

export async function runResearchPipeline(input: ResearchInput): Promise<ResearchOutput> {
  const startTime = Date.now()

  console.log(`[orchestrator] Starting research pipeline for topic: "${input.topic}"`)

  // Step 1: Fetch mandatory URLs
  let mandatorySources: ResearchSource[] = []
  if (input.mandatoryUrls.length > 0) {
    console.log(`[orchestrator] Fetching ${input.mandatoryUrls.length} mandatory URLs`)
    mandatorySources = await fetchUrls(input.mandatoryUrls)
  }

  // Step 2: Generate search queries and search the web
  console.log('[orchestrator] Generating search queries')
  const searchQueries = await generateSearchQueries(input.topic)

  console.log(`[orchestrator] Searching web with ${searchQueries.length} queries`)
  const webSources = await searchWeb(searchQueries, input.mandatoryUrls)

  // Combine and deduplicate sources (mandatory URLs take priority)
  const allSources = [...mandatorySources, ...webSources]
  console.log(`[orchestrator] Total sources: ${allSources.length}`)

  // Step 3: Synthesize report using Claude
  console.log('[orchestrator] Synthesizing report with Claude')
  const synthesis = await synthesizeReport(
    input.topic,
    allSources,
    input.reportLength,
    input.additionalNotes
  )

  // Step 4: Format output
  console.log(`[orchestrator] Formatting report as ${input.reportFormat}`)
  const formatted = await formatReport(synthesis.contentMarkdown, input.reportFormat)

  const generationTimeMs = Date.now() - startTime
  console.log(`[orchestrator] Pipeline complete in ${generationTimeMs}ms`)

  return {
    title: synthesis.title,
    contentMarkdown: synthesis.contentMarkdown,
    contentHtml: formatted.html,
    sourcesUsed: allSources,
    searchQueries,
    tokenUsage: synthesis.tokenUsage,
    generationTimeMs,
  }
}

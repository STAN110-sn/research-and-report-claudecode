import Anthropic from '@anthropic-ai/sdk'
import { tavily } from '@tavily/core'
import type { ResearchSource } from '@rnr/shared'
import { AI_MODELS, TAVILY_CONFIG } from '@rnr/shared'
import { buildSearchQueriesPrompt } from '../prompts/research.js'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
const tavilyClient = tavily({ apiKey: process.env.TAVILY_API_KEY! })

export async function generateSearchQueries(topic: string): Promise<string[]> {
  const response = await anthropic.messages.create({
    model: AI_MODELS.TREND,
    max_tokens: 500,
    messages: [{ role: 'user', content: buildSearchQueriesPrompt(topic) }],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '[]'
  try {
    const queries = JSON.parse(text)
    return Array.isArray(queries) ? queries.slice(0, 4) : []
  } catch {
    console.warn('[web-searcher] Failed to parse search queries, using topic as query')
    return [topic]
  }
}

export async function searchWeb(
  queries: string[],
  excludeUrls: string[] = []
): Promise<ResearchSource[]> {
  const allResults: ResearchSource[] = []
  const seenUrls = new Set(excludeUrls)

  for (const query of queries) {
    try {
      const result = await tavilyClient.search(query, {
        maxResults: TAVILY_CONFIG.MAX_RESULTS,
        searchDepth: TAVILY_CONFIG.SEARCH_DEPTH,
        includeAnswer: TAVILY_CONFIG.INCLUDE_ANSWER,
      })

      for (const r of result.results ?? []) {
        if (!seenUrls.has(r.url)) {
          seenUrls.add(r.url)
          allResults.push({
            url: r.url,
            title: r.title ?? r.url,
            snippet: r.content ?? '',
            publishedAt: r.publishedDate ?? undefined,
          })
        }
      }
    } catch (err) {
      console.error(`[web-searcher] Error searching "${query}":`, err)
    }
  }

  return allResults
}

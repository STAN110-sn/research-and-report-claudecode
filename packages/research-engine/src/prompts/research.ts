import type { ReportLength } from '@rnr/shared'
import { REPORT_LENGTH_CONFIG } from '@rnr/shared'
import type { ResearchSource } from '@rnr/shared'

export function buildResearchSystemPrompt(reportLength: ReportLength): string {
  const config = REPORT_LENGTH_CONFIG[reportLength]
  return `You are an expert research analyst. Your task is to synthesize information from multiple sources into a comprehensive, well-structured research report.

Guidelines:
- Target length: approximately ${config.targetWords} words
- Write in clear, professional language
- Structure the report with clear sections: Executive Summary, Key Findings, Detailed Analysis, Conclusion
- Cite sources inline using [Source N] notation
- Highlight the most important insights prominently
- Be objective and balanced in your analysis
- Focus on actionable insights and practical implications
- Include specific data points, statistics, or quotes where available

The report should be in Markdown format with proper headings (##, ###), bullet points, and bold text for emphasis.`
}

export function buildResearchUserPrompt(
  topic: string,
  sources: ResearchSource[],
  additionalNotes?: string
): string {
  const sourcesText = sources
    .map(
      (s, i) => `[Source ${i + 1}] ${s.title}
URL: ${s.url}
${s.publishedAt ? `Published: ${s.publishedAt}` : ''}
Content: ${s.snippet}
---`
    )
    .join('\n\n')

  return `Research Topic: ${topic}

${additionalNotes ? `Additional Instructions: ${additionalNotes}\n\n` : ''}Sources to analyze:

${sourcesText}

Please create a comprehensive research report based on the above sources. The report should synthesize the information, identify key trends and insights, and provide a clear analysis of the topic.`
}

export function buildSearchQueriesPrompt(topic: string): string {
  return `Generate 3 diverse web search queries to research the following topic comprehensively.

Topic: ${topic}

Requirements:
- Each query should target different aspects of the topic
- Queries should be specific and likely to return high-quality results
- Include both broad overview queries and specific detail queries
- Consider including queries for recent news/developments

Return ONLY a JSON array of strings, no explanation:
["query 1", "query 2", "query 3"]`
}

export function buildTrendExtractionPrompt(reportMarkdown: string): string {
  return `Analyze the following research report and extract structured trend data.

Report:
${reportMarkdown}

Extract and return a JSON object with the following structure:
{
  "keyTopics": ["topic1", "topic2", ...],  // 5-10 main topics/entities mentioned
  "sentiment": {
    "overall": 0.5,  // -1.0 (very negative) to 1.0 (very positive)
    "breakdown": [
      { "topic": "topic name", "score": 0.7 }
    ]
  },
  "keyFindings": [
    { "finding": "key insight text", "confidence": 0.9 }
  ],
  "dataPoints": {
    // Flexible KV for charting - extract any quantitative mentions
    // e.g. { "mentionCount": { "AI": 5, "blockchain": 2 }, "growthRates": { "market": "25%" } }
  }
}

Return ONLY the JSON object, no explanation or markdown code blocks.`
}

export function buildTrendSummaryPrompt(
  topic: string,
  snapshots: Array<{
    periodStart: string
    keyFindings: Array<{ finding: string; confidence: number }>
    keyTopics: string[]
  }>
): string {
  const snapshotsText = snapshots
    .map(
      (s, i) =>
        `Period ${i + 1} (${s.periodStart}):
Topics: ${s.keyTopics.join(', ')}
Key Findings: ${s.keyFindings.map((f) => f.finding).join('; ')}`
    )
    .join('\n\n')

  return `Analyze the following research snapshots over time for the topic "${topic}" and provide a trend summary.

${snapshotsText}

Identify:
1. Emerging trends that are gaining prominence
2. Declining trends that are fading
3. Consistent themes that persist across periods
4. Notable shifts or changes between periods

Write a concise trend analysis in Markdown format (300-500 words).`
}

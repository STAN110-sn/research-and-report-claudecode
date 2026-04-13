import * as cheerio from 'cheerio'
import type { ResearchSource } from '@rnr/shared'

const FETCH_TIMEOUT_MS = 10000
const MAX_CONTENT_LENGTH = 5000 // chars

export async function fetchUrl(url: string): Promise<ResearchSource | null> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; ResearchBot/1.0; +https://github.com/STAN110-sn/research-and-report-claudecode)',
        Accept: 'text/html,application/xhtml+xml',
      },
    })
    clearTimeout(timeout)

    if (!response.ok) {
      console.warn(`[url-fetcher] Failed to fetch ${url}: HTTP ${response.status}`)
      return null
    }

    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('text/html')) {
      return { url, title: url, snippet: `[Non-HTML content: ${contentType}]` }
    }

    const html = await response.text()
    const $ = cheerio.load(html)

    // Remove noise
    $('script, style, nav, footer, header, aside, .ad, .advertisement, [aria-hidden="true"]').remove()

    const title = $('title').text().trim() || $('h1').first().text().trim() || url

    // Extract main content heuristically
    const mainContent =
      $('main, article, [role="main"], .content, .post-content, #content').first().text() ||
      $('body').text()

    const snippet = mainContent
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_CONTENT_LENGTH)

    // Try to extract published date
    const publishedAt =
      $('meta[property="article:published_time"]').attr('content') ||
      $('time[datetime]').first().attr('datetime') ||
      undefined

    return { url, title, snippet, publishedAt }
  } catch (err) {
    console.warn(`[url-fetcher] Error fetching ${url}:`, err)
    return null
  }
}

export async function fetchUrls(urls: string[]): Promise<ResearchSource[]> {
  const results = await Promise.allSettled(urls.map(fetchUrl))
  return results
    .filter(
      (r): r is PromiseFulfilledResult<ResearchSource> =>
        r.status === 'fulfilled' && r.value !== null
    )
    .map((r) => r.value)
}

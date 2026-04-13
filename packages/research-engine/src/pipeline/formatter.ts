import { marked } from 'marked'
import type { ReportFormat } from '@rnr/shared'

export async function formatReport(
  markdown: string,
  format: ReportFormat
): Promise<{ html?: string; pdf?: Buffer }> {
  if (format === 'MARKDOWN') {
    return {}
  }

  const html = await markdownToHtml(markdown)

  if (format === 'HTML') {
    return { html }
  }

  // PDF generation via Puppeteer (installed separately in worker)
  if (format === 'PDF') {
    try {
      const pdfBuffer = await generatePdf(html)
      return { html, pdf: pdfBuffer }
    } catch (err) {
      console.error('[formatter] PDF generation failed, returning HTML only:', err)
      return { html }
    }
  }

  return {}
}

export async function markdownToHtml(markdown: string): Promise<string> {
  const body = await marked(markdown, { gfm: true, breaks: false })

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 800px; margin: 0 auto; padding: 2rem; line-height: 1.6; color: #1a1a1a; }
    h1, h2, h3 { color: #111; margin-top: 2rem; }
    h1 { border-bottom: 2px solid #e5e7eb; padding-bottom: 0.5rem; }
    h2 { border-bottom: 1px solid #e5e7eb; padding-bottom: 0.25rem; }
    blockquote { border-left: 4px solid #6366f1; padding-left: 1rem; color: #555; margin: 1rem 0; }
    code { background: #f3f4f6; padding: 0.2em 0.4em; border-radius: 3px; font-family: monospace; }
    pre { background: #f3f4f6; padding: 1rem; border-radius: 6px; overflow-x: auto; }
    a { color: #4f46e5; }
    ul, ol { padding-left: 1.5rem; }
    strong { font-weight: 600; }
  </style>
</head>
<body>
${body}
</body>
</html>`
}

async function generatePdf(html: string): Promise<Buffer> {
  // Dynamic import to avoid requiring puppeteer in non-worker environments
  const puppeteer = await import('puppeteer')
  const browser = await puppeteer.default.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  try {
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })
    const pdf = await page.pdf({
      format: 'A4',
      margin: { top: '1in', right: '1in', bottom: '1in', left: '1in' },
      printBackground: true,
    })
    return Buffer.from(pdf)
  } finally {
    await browser.close()
  }
}

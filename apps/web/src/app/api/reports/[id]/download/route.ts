import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@rnr/database'
import { markdownToHtml } from '@rnr/research-engine'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { searchParams } = new URL(req.url)
  const format = (searchParams.get('format') ?? 'md').toLowerCase()

  const report = await prisma.report.findFirst({
    where: { id, task: { userId: session.user.id } },
  })
  if (!report) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const safeTitle = report.title.replace(/[^a-z0-9]/gi, '_').slice(0, 50)

  if (format === 'html') {
    const html = report.contentHtml ?? (await markdownToHtml(report.contentMarkdown))
    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeTitle}.html"`,
      },
    })
  }

  // Default: markdown
  return new NextResponse(report.contentMarkdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safeTitle}.md"`,
    },
  })
}

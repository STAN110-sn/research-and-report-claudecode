import { auth } from '@/lib/auth'
import { devStore, isDev } from '@/lib/dev-store'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { format } from 'date-fns'
import { Download, ArrowLeft, ExternalLink } from 'lucide-react'

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const t = await getTranslations()
  const session = await auth()
  const userId = session!.user!.id!

  let report: {
    id: string; title: string; status: string; createdAt: Date;
    contentMarkdown: string; contentHtml: string | null;
    sourcesUsed: object[]; tokenUsage: object | null;
    generationTimeMs: number | null;
    task: { title: string; topic: string; reportFormat: string };
    deliveryLogs: object[]
  } | null | undefined

  if (isDev) {
    report = devStore.reports.findFirst(id, userId)
  } else {
    const { prisma } = await import('@rnr/database')
    report = await prisma.report.findFirst({
      where: { id, task: { userId } },
      include: {
        task: { select: { title: true, topic: true, reportFormat: true } },
        deliveryLogs: true,
      },
    })
  }

  if (!report) notFound()

  const sources = report.sourcesUsed as Array<{ url: string; title: string; snippet: string }>
  const tokenUsage = report.tokenUsage as { inputTokens: number; outputTokens: number } | null

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/${locale}/reports`} className="text-gray-400 hover:text-gray-600 transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 truncate">{report.title}</h1>
          <p className="text-sm text-gray-500">{report.task.title}</p>
        </div>
        <Link
          href={`/api/reports/${report.id}/download?format=md`}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <Download className="h-4 w-4" />
          {t('reports.download')}
        </Link>
      </div>

      {/* Metadata */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-6 text-sm text-gray-500">
        <div>
          <span className="font-medium text-gray-700">{t('reports.generatedAt')}:</span>{' '}
          {format(report.createdAt, 'yyyy-MM-dd HH:mm')}
        </div>
        {report.generationTimeMs && (
          <div>
            <span className="font-medium text-gray-700">{t('reports.generationTime')}:</span>{' '}
            {(report.generationTimeMs / 1000).toFixed(1)}s
          </div>
        )}
        {tokenUsage && (
          <div>
            <span className="font-medium text-gray-700">{t('reports.tokenUsage')}:</span>{' '}
            {(tokenUsage.inputTokens + tokenUsage.outputTokens).toLocaleString()} tokens
          </div>
        )}
      </div>

      {/* Report content */}
      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <div
          className="markdown-content"
          dangerouslySetInnerHTML={{ __html: report.contentHtml ?? `<pre>${report.contentMarkdown}</pre>` }}
        />
      </div>

      {/* Sources */}
      {sources.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('reports.sources')}</h2>
          <ul className="space-y-3">
            {sources.slice(0, 10).map((source, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="text-xs font-medium text-gray-400 mt-0.5 w-6 shrink-0">[{i + 1}]</span>
                <div className="min-w-0">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-blue-600 hover:underline flex items-center gap-1"
                  >
                    {source.title}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{source.snippet}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

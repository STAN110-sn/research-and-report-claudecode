import { auth } from '@/lib/auth'
import { devStore, isDev } from '@/lib/dev-store'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { ja, enUS } from 'date-fns/locale'
import { FileText, Download } from 'lucide-react'

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations()
  const session = await auth()
  const dateLocale = locale === 'ja' ? ja : enUS
  const userId = session!.user!.id!

  let reports: Array<{
    id: string; title: string; status: string; createdAt: Date;
    task: { title: string }; deliveryLogs: object[]
  }>

  if (isDev) {
    reports = devStore.reports.findMany(userId).slice(0, 50)
  } else {
    const { prisma } = await import('@rnr/database')
    reports = await prisma.report.findMany({
      where: { task: { userId } },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { task: { select: { title: true } }, deliveryLogs: true },
    })
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('reports.title')}</h1>

      {reports.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-16 text-center">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">{t('reports.noReports')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div key={report.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <Link href={`/${locale}/reports/${report.id}`} className="hover:text-blue-600 transition-colors">
                    <h3 className="font-semibold text-gray-900 line-clamp-1">{report.title}</h3>
                  </Link>
                  <p className="text-sm text-gray-500 mt-0.5">{report.task.title}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      report.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                      report.status === 'GENERATING' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {t(`reports.${report.status.toLowerCase() as 'generating' | 'completed' | 'failed'}`)}
                    </span>
                    <span className="text-xs text-gray-400">
                      {formatDistanceToNow(report.createdAt, { addSuffix: true, locale: dateLocale })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/api/reports/${report.id}/download?format=md`}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <Download className="h-3 w-3" />
                    {t('reports.download')}
                  </Link>
                  <Link
                    href={`/${locale}/reports/${report.id}`}
                    className="px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    {t('reports.viewReport')}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

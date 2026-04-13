import { auth } from '@/lib/auth'
import { devStore, isDev } from '@/lib/dev-store'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { ja, enUS } from 'date-fns/locale'
import { FileText, ListTodo, PlayCircle, TrendingUp } from 'lucide-react'

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations()
  const session = await auth()
  const dateLocale = locale === 'ja' ? ja : enUS
  const userId = session!.user!.id!

  let taskCount: number
  let reportCount: number
  let activeTasks: number
  let recentReports: Array<{ id: string; title: string; status: string; createdAt: Date; task: { title: string } }>

  if (isDev) {
    taskCount = devStore.tasks.count(userId)
    reportCount = devStore.reports.count(userId)
    activeTasks = devStore.tasks.findMany(userId).filter((t) => t.isActive).length
    recentReports = devStore.reports.findMany(userId).slice(0, 5).map((r) => ({
      id: r.id,
      title: r.title,
      status: r.status,
      createdAt: r.createdAt,
      task: { title: r.task.title },
    }))
  } else {
    const { prisma } = await import('@rnr/database')
    const results = await Promise.all([
      prisma.researchTask.count({ where: { userId } }),
      prisma.report.count({ where: { task: { userId } } }),
      prisma.researchTask.count({ where: { userId, isActive: true } }),
      prisma.report.findMany({
        where: { task: { userId } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { task: { select: { title: true } } },
      }),
    ])
    taskCount = results[0]
    reportCount = results[1]
    activeTasks = results[2]
    recentReports = results[3]
  }

  const stats = [
    { label: t('dashboard.totalTasks'), value: taskCount, icon: ListTodo, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: t('dashboard.totalReports'), value: reportCount, icon: FileText, color: 'text-green-600', bg: 'bg-green-50' },
    { label: t('dashboard.activeTasks'), value: activeTasks, icon: PlayCircle, color: 'text-purple-600', bg: 'bg-purple-50' },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('dashboard.title')}</h1>
        <p className="mt-1 text-gray-500">{t('dashboard.subtitle')}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-6 flex items-center gap-4">
            <div className={`${bg} p-3 rounded-lg`}>
              <Icon className={`h-6 w-6 ${color}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Reports */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">{t('dashboard.recentReports')}</h2>
          <Link href={`/${locale}/reports`} className="text-sm text-blue-600 hover:underline">
            {t('common.all')} →
          </Link>
        </div>
        {recentReports.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <TrendingUp className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">{t('dashboard.noReports')}</p>
            <Link
              href={`/${locale}/tasks/new`}
              className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
            >
              {t('dashboard.createFirstTask')}
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recentReports.map((report) => (
              <li key={report.id}>
                <Link
                  href={`/${locale}/reports/${report.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <p className="font-medium text-gray-900 line-clamp-1">{report.title}</p>
                    <p className="text-sm text-gray-500">{report.task.title}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      report.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                      report.status === 'GENERATING' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {t(`reports.${report.status.toLowerCase() as 'generating' | 'completed' | 'failed'}`)}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">
                      {formatDistanceToNow(report.createdAt, { addSuffix: true, locale: dateLocale })}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

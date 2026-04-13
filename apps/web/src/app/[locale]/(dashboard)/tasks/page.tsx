import { auth } from '@/lib/auth'
import { devStore, isDev } from '@/lib/dev-store'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { Plus, Play, Pencil, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ja, enUS } from 'date-fns/locale'

export default async function TasksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations()
  const session = await auth()
  const dateLocale = locale === 'ja' ? ja : enUS
  const userId = session!.user!.id!

  let tasks: Array<{
    id: string; title: string; topic: string; isActive: boolean;
    scheduleType: string; cronExpression: string | null;
    lastRunAt: Date | null; _count: { reports: number }
  }>

  if (isDev) {
    tasks = devStore.tasks.findMany(userId)
  } else {
    const { prisma } = await import('@rnr/database')
    tasks = await prisma.researchTask.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { reports: true } } },
    })
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('tasks.title')}</h1>
        </div>
        <Link
          href={`/${locale}/tasks/new`}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          {t('tasks.createNew')}
        </Link>
      </div>

      {tasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-16 text-center">
          <Clock className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">{t('tasks.noTasks')}</p>
          <Link
            href={`/${locale}/tasks/new`}
            className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
          >
            {t('tasks.createNew')}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div key={task.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900 truncate">{task.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      task.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {task.isActive ? t('tasks.active') : t('tasks.inactive')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-2">{task.topic}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                    <span>{task._count.reports} reports</span>
                    <span>
                      {task.scheduleType === 'DAILY' ? t('tasks.scheduleDaily') :
                       task.scheduleType === 'WEEKLY' ? t('tasks.scheduleWeekly') :
                       task.cronExpression}
                    </span>
                    {task.lastRunAt && (
                      <span>
                        {t('tasks.lastRun')}: {formatDistanceToNow(task.lastRunAt, { addSuffix: true, locale: dateLocale })}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <form action={`/api/tasks/${task.id}/run`} method="POST">
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <Play className="h-3 w-3" />
                      {t('tasks.runNow')}
                    </button>
                  </form>
                  <Link
                    href={`/${locale}/tasks/${task.id}`}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <Pencil className="h-4 w-4" />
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

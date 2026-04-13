import { getTranslations } from 'next-intl/server'
import TaskForm from '@/components/tasks/task-form'

export default async function NewTaskPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations('tasks')

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('createNew')}</h1>
      <TaskForm locale={locale} />
    </div>
  )
}

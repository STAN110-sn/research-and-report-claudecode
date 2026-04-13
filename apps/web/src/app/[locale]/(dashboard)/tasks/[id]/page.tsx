import { auth } from '@/lib/auth'
import { devStore, isDev } from '@/lib/dev-store'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import TaskForm from '@/components/tasks/task-form'
import type { CreateResearchTaskInput } from '@rnr/shared'

export default async function EditTaskPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const t = await getTranslations('tasks')
  const session = await auth()
  const userId = session!.user!.id!

  let task: { title: string; topic: string; mandatoryUrls: string[]; additionalNotes: string | null; reportLength: string; reportFormat: string; scheduleType: string; cronExpression: string | null; timezone: string; deliveryConfig: unknown } | null | undefined

  if (isDev) {
    task = devStore.tasks.findFirst(id, userId)
  } else {
    const { prisma } = await import('@rnr/database')
    task = await prisma.researchTask.findFirst({ where: { id, userId } })
  }

  if (!task) notFound()

  const defaultValues: Partial<CreateResearchTaskInput> = {
    title: task.title,
    topic: task.topic,
    mandatoryUrls: task.mandatoryUrls,
    additionalNotes: task.additionalNotes ?? '',
    reportLength: task.reportLength as CreateResearchTaskInput['reportLength'],
    reportFormat: task.reportFormat as CreateResearchTaskInput['reportFormat'],
    scheduleType: task.scheduleType as CreateResearchTaskInput['scheduleType'],
    cronExpression: task.cronExpression ?? '',
    timezone: task.timezone,
    deliveryConfig: task.deliveryConfig as CreateResearchTaskInput['deliveryConfig'],
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('edit' as 'taskTitle')}</h1>
      <TaskForm locale={locale} defaultValues={defaultValues} taskId={id} />
    </div>
  )
}

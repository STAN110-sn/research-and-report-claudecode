import { auth } from '@/lib/auth'
import { prisma } from '@rnr/database'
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

  const task = await prisma.researchTask.findFirst({
    where: { id, userId: session!.user!.id! },
  })
  if (!task) notFound()

  const defaultValues: Partial<CreateResearchTaskInput> = {
    title: task.title,
    topic: task.topic,
    mandatoryUrls: task.mandatoryUrls,
    additionalNotes: task.additionalNotes ?? '',
    reportLength: task.reportLength,
    reportFormat: task.reportFormat,
    scheduleType: task.scheduleType,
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

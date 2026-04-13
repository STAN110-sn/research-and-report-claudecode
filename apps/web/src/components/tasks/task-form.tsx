'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Loader2 } from 'lucide-react'
import { createResearchTaskSchema, type CreateResearchTaskInput } from '@rnr/shared'

interface TaskFormProps {
  locale: string
  defaultValues?: Partial<CreateResearchTaskInput>
  taskId?: string
}

export default function TaskForm({ locale, defaultValues, taskId }: TaskFormProps) {
  const t = useTranslations()
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isEdit = !!taskId

  const form = useForm<CreateResearchTaskInput>({
    resolver: zodResolver(createResearchTaskSchema),
    defaultValues: {
      title: '',
      topic: '',
      mandatoryUrls: [],
      additionalNotes: '',
      reportLength: 'MEDIUM',
      reportFormat: 'MARKDOWN',
      scheduleType: 'WEEKLY',
      cronExpression: '',
      timezone: 'Asia/Tokyo',
      deliveryConfig: {
        email: { enabled: false, recipients: [] },
        slack: { enabled: false, channel: '' },
        drive: { enabled: false, folderId: '' },
      },
      ...defaultValues,
    },
  })

  const [urlInput, setUrlInput] = useState('')
  const mandatoryUrls = form.watch('mandatoryUrls') ?? []
  const scheduleType = form.watch('scheduleType')
  const deliveryConfig = form.watch('deliveryConfig')

  const addUrl = () => {
    if (!urlInput.trim()) return
    try {
      new URL(urlInput.trim())
      form.setValue('mandatoryUrls', [...mandatoryUrls, urlInput.trim()])
      setUrlInput('')
    } catch {
      // invalid URL — do nothing
    }
  }

  const removeUrl = (idx: number) => {
    form.setValue('mandatoryUrls', mandatoryUrls.filter((_, i) => i !== idx))
  }

  const onSubmit = async (data: CreateResearchTaskInput) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const url = isEdit ? `/api/tasks/${taskId}` : '/api/tasks'
      const method = isEdit ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        setError(err.error)
        return
      }
      router.push(`/${locale}/tasks`)
      router.refresh()
    } catch {
      setError(t('common.error'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>
      )}

      {/* Basic info */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">基本情報</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.taskTitle')} *</label>
          <input {...form.register('title')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
          {form.formState.errors.title && <p className="mt-1 text-sm text-red-600">{form.formState.errors.title.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.topic')} *</label>
          <textarea
            {...form.register('topic')}
            rows={4}
            placeholder={t('tasks.topicPlaceholder')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
          />
          {form.formState.errors.topic && <p className="mt-1 text-sm text-red-600">{form.formState.errors.topic.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.mandatoryUrls')}</label>
          <p className="text-xs text-gray-500 mb-2">{t('tasks.mandatoryUrlsHelp')}</p>
          <div className="space-y-2">
            {mandatoryUrls.map((url, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="flex-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-gray-700 truncate">{url}</span>
                <button type="button" onClick={() => removeUrl(idx)} className="p-1 text-red-400 hover:text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
                placeholder="https://..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <button type="button" onClick={addUrl} className="flex items-center gap-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm transition-colors">
                <Plus className="h-4 w-4" />
                {t('tasks.addUrl')}
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.additionalNotes')}</label>
          <textarea
            {...form.register('additionalNotes')}
            rows={2}
            placeholder={t('tasks.additionalNotesPlaceholder')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none text-sm"
          />
        </div>
      </section>

      {/* Report config */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">レポート設定</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.reportLength')}</label>
            <select {...form.register('reportLength')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none">
              <option value="SHORT">{t('tasks.lengthShort')}</option>
              <option value="MEDIUM">{t('tasks.lengthMedium')}</option>
              <option value="LONG">{t('tasks.lengthLong')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.reportFormat')}</label>
            <select {...form.register('reportFormat')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none">
              <option value="MARKDOWN">{t('tasks.formatMarkdown')}</option>
              <option value="HTML">{t('tasks.formatHtml')}</option>
              <option value="PDF">{t('tasks.formatPdf')}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Schedule */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('tasks.schedule')}</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.scheduleType')}</label>
            <select {...form.register('scheduleType')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none">
              <option value="DAILY">{t('tasks.scheduleDaily')}</option>
              <option value="WEEKLY">{t('tasks.scheduleWeekly')}</option>
              <option value="CUSTOM">{t('tasks.scheduleCustom')}</option>
            </select>
          </div>
          {scheduleType === 'CUSTOM' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.cronExpression')}</label>
              <input
                {...form.register('cronExpression')}
                placeholder="0 9 * * 1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono text-sm"
              />
              <p className="mt-1 text-xs text-gray-500">{t('tasks.cronHelp')}</p>
            </div>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('tasks.timezone')}</label>
          <select {...form.register('timezone')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none">
            <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
            <option value="America/New_York">America/New_York (EST)</option>
            <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
            <option value="Europe/London">Europe/London (GMT)</option>
            <option value="UTC">UTC</option>
          </select>
        </div>
      </section>

      {/* Delivery */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('tasks.delivery')}</h2>

        {/* Email */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              {...form.register('deliveryConfig.email.enabled')}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm font-medium text-gray-700">{t('tasks.deliveryEmail')}</span>
          </label>
          {deliveryConfig?.email?.enabled && (
            <input
              {...form.register('deliveryConfig.email.recipients.0')}
              type="email"
              placeholder={t('tasks.emailRecipients')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          )}
        </div>

        {/* Slack */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              {...form.register('deliveryConfig.slack.enabled')}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm font-medium text-gray-700">{t('tasks.deliverySlack')}</span>
          </label>
          {deliveryConfig?.slack?.enabled && (
            <input
              {...form.register('deliveryConfig.slack.channel')}
              placeholder="#research-reports"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          )}
        </div>

        {/* Google Drive */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              {...form.register('deliveryConfig.drive.enabled')}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm font-medium text-gray-700">{t('tasks.deliveryDrive')}</span>
          </label>
          {deliveryConfig?.drive?.enabled && (
            <input
              {...form.register('deliveryConfig.drive.folderId')}
              placeholder={t('tasks.driveFolderId')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          )}
        </div>
      </section>

      <div className="flex items-center gap-3 justify-end">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          {t('common.cancel')}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? t('common.save') : t('tasks.createNew')}
        </button>
      </div>
    </form>
  )
}

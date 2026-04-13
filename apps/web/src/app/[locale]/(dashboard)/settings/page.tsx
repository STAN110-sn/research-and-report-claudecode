'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

type Channel = 'EMAIL' | 'SLACK' | 'GOOGLE_DRIVE'

export default function SettingsPage() {
  const t = useTranslations()
  const { data: session } = useSession()
  const [testingChannel, setTestingChannel] = useState<Channel | null>(null)
  const [testResults, setTestResults] = useState<Record<Channel, { success: boolean; message: string } | null>>({
    EMAIL: null,
    SLACK: null,
    GOOGLE_DRIVE: null,
  })
  const [slackChannel, setSlackChannel] = useState('')

  const testDelivery = async (channel: Channel) => {
    setTestingChannel(channel)
    try {
      const res = await fetch('/api/delivery/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, config: { channel: slackChannel } }),
      })
      const data = await res.json()
      setTestResults((prev) => ({
        ...prev,
        [channel]: { success: res.ok, message: data.message ?? data.error ?? '' },
      }))
    } catch {
      setTestResults((prev) => ({
        ...prev,
        [channel]: { success: false, message: t('common.error') },
      }))
    } finally {
      setTestingChannel(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('settings.title')}</h1>

      {/* Profile */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('settings.profile')}</h2>
        <div className="flex items-center gap-4">
          {session?.user?.image ? (
            <img src={session.user.image} alt="" className="w-12 h-12 rounded-full" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-lg font-bold">
              {session?.user?.name?.charAt(0).toUpperCase() ?? 'U'}
            </div>
          )}
          <div>
            <p className="font-medium text-gray-900">{session?.user?.name}</p>
            <p className="text-sm text-gray-500">{session?.user?.email}</p>
          </div>
        </div>
      </section>

      {/* Email */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('settings.email')}</h2>
        <p className="text-sm text-gray-500">
          Set <code className="bg-gray-100 px-1 rounded">RESEND_API_KEY</code> and{' '}
          <code className="bg-gray-100 px-1 rounded">EMAIL_FROM</code> in environment variables.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => testDelivery('EMAIL')}
            disabled={!!testingChannel}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            {testingChannel === 'EMAIL' && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('settings.testDelivery')}
          </button>
          {testResults.EMAIL && (
            <div className={`flex items-center gap-1.5 text-sm ${testResults.EMAIL.success ? 'text-green-600' : 'text-red-600'}`}>
              {testResults.EMAIL.success ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {testResults.EMAIL.message}
            </div>
          )}
        </div>
      </section>

      {/* Slack */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('settings.slack')}</h2>
        <p className="text-sm text-gray-500">
          Set <code className="bg-gray-100 px-1 rounded">SLACK_BOT_TOKEN</code> in environment variables.
        </p>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Test channel</label>
          <input
            type="text"
            value={slackChannel}
            onChange={(e) => setSlackChannel(e.target.value)}
            placeholder="#general"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => testDelivery('SLACK')}
            disabled={!!testingChannel || !slackChannel}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            {testingChannel === 'SLACK' && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('settings.testDelivery')}
          </button>
          {testResults.SLACK && (
            <div className={`flex items-center gap-1.5 text-sm ${testResults.SLACK.success ? 'text-green-600' : 'text-red-600'}`}>
              {testResults.SLACK.success ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {testResults.SLACK.message}
            </div>
          )}
        </div>
      </section>

      {/* Google Drive */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('settings.googleDrive')}</h2>
        <p className="text-sm text-gray-500">
          Set <code className="bg-gray-100 px-1 rounded">GOOGLE_DRIVE_CLIENT_ID</code> and{' '}
          <code className="bg-gray-100 px-1 rounded">GOOGLE_DRIVE_CLIENT_SECRET</code> in environment variables.
        </p>
        <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Google Drive delivery configuration coming soon.
        </p>
      </section>
    </div>
  )
}

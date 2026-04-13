'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { TrendingUp } from 'lucide-react'

interface Task {
  id: string
  title: string
}

interface TrendSnapshot {
  periodStart: string
  keyTopics: string[]
  sentiment: { overall: number } | null
  keyFindings: Array<{ finding: string; confidence: number }>
}

export default function TrendsPage() {
  const t = useTranslations()
  const params = useParams()
  const locale = params.locale as string

  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')
  const [trendData, setTrendData] = useState<{
    snapshots: TrendSnapshot[]
    summary: string | null
    hasEnoughData: boolean
  } | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetch('/api/tasks?limit=50')
      .then((r) => r.json())
      .then((d) => setTasks(d.data ?? []))
  }, [])

  useEffect(() => {
    if (!selectedTaskId) return
    setIsLoading(true)
    fetch(`/api/trends?taskId=${selectedTaskId}`)
      .then((r) => r.json())
      .then((d) => setTrendData(d.data))
      .finally(() => setIsLoading(false))
  }, [selectedTaskId])

  const chartData = trendData?.snapshots.map((s, i) => ({
    period: `#${i + 1}`,
    sentiment: s.sentiment?.overall ?? 0,
    topics: s.keyTopics.length,
  }))

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('trends.title')}</h1>
        <p className="mt-1 text-gray-500">{t('trends.subtitle')}</p>
      </div>

      {/* Task selector */}
      <div>
        <select
          value={selectedTaskId}
          onChange={(e) => setSelectedTaskId(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none min-w-64"
        >
          <option value="">{t('trends.selectTask')}</option>
          {tasks.map((task) => (
            <option key={task.id} value={task.id}>
              {task.title}
            </option>
          ))}
        </select>
      </div>

      {isLoading && (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">
          {t('common.loading')}
        </div>
      )}

      {!isLoading && trendData && !trendData.hasEnoughData && (
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-16 text-center">
          <TrendingUp className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">{t('trends.noData')}</p>
        </div>
      )}

      {!isLoading && trendData?.hasEnoughData && (
        <>
          {/* Sentiment chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('trends.sentiment')}</h2>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                <YAxis domain={[-1, 1]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="sentiment" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Key findings */}
          {trendData.snapshots.slice(-1)[0]?.keyFindings.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('trends.keyFindings')}</h2>
              <ul className="space-y-2">
                {trendData.snapshots.slice(-1)[0].keyFindings.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                    <span className="text-sm text-gray-700">{f.finding}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* AI trend summary */}
          {trendData.summary && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('trends.trendSummary')}</h2>
              <div className="markdown-content prose-sm" dangerouslySetInnerHTML={{ __html: trendData.summary }} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

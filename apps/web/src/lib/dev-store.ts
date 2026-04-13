/**
 * In-memory store for development mode (no DB required).
 * All data is lost on server restart — for UI testing only.
 */

import type { CreateResearchTaskInput } from '@rnr/shared'

type DevTask = CreateResearchTaskInput & {
  id: string
  userId: string
  isActive: boolean
  lastRunAt: Date | null
  nextRunAt: Date | null
  createdAt: Date
  updatedAt: Date
  cronExpression: string | null
  _count: { reports: number }
}

type DevReport = {
  id: string
  taskId: string
  title: string
  contentMarkdown: string
  contentHtml: string | null
  status: 'GENERATING' | 'COMPLETED' | 'FAILED'
  sourcesUsed: object[]
  searchQueries: string[]
  tokenUsage: object | null
  generationTimeMs: number | null
  errorMessage: string | null
  createdAt: Date
  task: { title: string; topic: string; reportFormat: string }
  deliveryLogs: object[]
}

// Module-level singleton (persists across hot reloads in dev)
const store: { tasks: DevTask[]; reports: DevReport[] } =
  (global as Record<string, unknown>).__devStore as typeof store ?? { tasks: [], reports: [] }
;(global as Record<string, unknown>).__devStore = store

function cuid() {
  return `dev_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export const devStore = {
  tasks: {
    findMany(userId: string): DevTask[] {
      return store.tasks
        .filter((t) => t.userId === userId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    },
    count(userId: string): number {
      return store.tasks.filter((t) => t.userId === userId).length
    },
    findFirst(id: string, userId: string): DevTask | undefined {
      return store.tasks.find((t) => t.id === id && t.userId === userId)
    },
    create(data: Omit<DevTask, 'id' | 'createdAt' | 'updatedAt' | '_count'>): DevTask {
      const task: DevTask = {
        ...data,
        id: cuid(),
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { reports: 0 },
      }
      store.tasks.push(task)
      return task
    },
    update(id: string, data: Partial<DevTask>): DevTask | undefined {
      const idx = store.tasks.findIndex((t) => t.id === id)
      if (idx === -1) return undefined
      store.tasks[idx] = { ...store.tasks[idx], ...data, updatedAt: new Date() }
      return store.tasks[idx]
    },
    delete(id: string): void {
      store.tasks = store.tasks.filter((t) => t.id !== id)
      store.reports = store.reports.filter((r) => r.taskId !== id)
    },
  },
  reports: {
    findMany(userId: string, taskId?: string): DevReport[] {
      const userTaskIds = store.tasks.filter((t) => t.userId === userId).map((t) => t.id)
      return store.reports
        .filter((r) => userTaskIds.includes(r.taskId) && (!taskId || r.taskId === taskId))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    },
    count(userId: string): number {
      const userTaskIds = store.tasks.filter((t) => t.userId === userId).map((t) => t.id)
      return store.reports.filter((r) => userTaskIds.includes(r.taskId)).length
    },
    findFirst(id: string, userId: string): DevReport | undefined {
      const userTaskIds = store.tasks.filter((t) => t.userId === userId).map((t) => t.id)
      return store.reports.find((r) => r.id === id && userTaskIds.includes(r.taskId))
    },
  },
}

export const isDev = process.env.NODE_ENV === 'development'

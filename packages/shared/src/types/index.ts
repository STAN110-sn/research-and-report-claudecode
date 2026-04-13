// Re-export Prisma enums as shared types
export type {
  ReportLength,
  ReportFormat,
  ScheduleType,
  ReportStatus,
  DeliveryChannel,
  DeliveryStatus,
} from '@rnr/database'

// ============================================================
// Delivery config types
// ============================================================

export interface EmailDeliveryConfig {
  enabled: boolean
  recipients: string[] // override user's default notification email
}

export interface SlackDeliveryConfig {
  enabled: boolean
  channel: string // channel ID or name
}

export interface DriveDeliveryConfig {
  enabled: boolean
  folderId: string
}

export interface DeliveryConfig {
  email: EmailDeliveryConfig
  slack: SlackDeliveryConfig
  drive: DriveDeliveryConfig
}

// ============================================================
// Research source types
// ============================================================

export interface ResearchSource {
  url: string
  title: string
  snippet: string
  publishedAt?: string
}

// ============================================================
// Job payload types (shared between web and worker)
// ============================================================

export interface ResearchJobPayload {
  taskId: string
  triggeredBy: 'schedule' | 'manual'
}

export interface DeliveryJobPayload {
  reportId: string
  channels: DeliveryChannel[]
}

export interface TrendJobPayload {
  taskId: string
  reportId: string
}

// ============================================================
// API response types
// ============================================================

export interface ApiSuccess<T = unknown> {
  success: true
  data: T
}

export interface ApiError {
  success: false
  error: string
  details?: unknown
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError

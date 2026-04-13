// ============================================================
// Queue names
// ============================================================

export const QUEUE_NAMES = {
  RESEARCH: 'research',
  DELIVERY: 'delivery',
  TREND: 'trend',
} as const

// ============================================================
// Report config
// ============================================================

export const REPORT_LENGTH_CONFIG = {
  SHORT: {
    label: 'Short',
    labelJa: '短め',
    targetWords: 500,
    maxTokens: 2000,
  },
  MEDIUM: {
    label: 'Medium',
    labelJa: '標準',
    targetWords: 1500,
    maxTokens: 5000,
  },
  LONG: {
    label: 'Long',
    labelJa: '詳細',
    targetWords: 3000,
    maxTokens: 10000,
  },
} as const

// ============================================================
// Schedule presets
// ============================================================

export const SCHEDULE_PRESETS = {
  DAILY: {
    cronExpression: '0 9 * * *',
    label: 'Daily at 9:00 AM',
    labelJa: '毎日 9:00',
  },
  WEEKLY: {
    cronExpression: '0 9 * * 1',
    label: 'Weekly on Monday 9:00 AM',
    labelJa: '毎週月曜 9:00',
  },
} as const

// ============================================================
// AI model config
// ============================================================

export const AI_MODELS = {
  RESEARCH: 'claude-opus-4-6',
  SYNTHESIS: 'claude-sonnet-4-6',
  TREND: 'claude-haiku-4-5-20251001',
} as const

export const TAVILY_CONFIG = {
  MAX_RESULTS: 8,
  SEARCH_DEPTH: 'advanced' as const,
  INCLUDE_ANSWER: true,
  INCLUDE_RAW_CONTENT: false,
} as const

// ============================================================
// Pagination
// ============================================================

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const

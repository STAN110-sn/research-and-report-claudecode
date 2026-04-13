import { z } from 'zod'

export const deliveryConfigSchema = z.object({
  email: z.object({
    enabled: z.boolean().default(false),
    recipients: z.array(z.string().email()).default([]),
  }),
  slack: z.object({
    enabled: z.boolean().default(false),
    channel: z.string().default(''),
  }),
  drive: z.object({
    enabled: z.boolean().default(false),
    folderId: z.string().default(''),
  }),
})

export const createResearchTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  topic: z.string().min(10, 'Topic must be at least 10 characters').max(2000),
  mandatoryUrls: z
    .array(z.string().url('Invalid URL'))
    .max(10, 'Maximum 10 mandatory URLs')
    .default([]),
  additionalNotes: z.string().max(1000).optional(),
  reportLength: z.enum(['SHORT', 'MEDIUM', 'LONG']).default('MEDIUM'),
  reportFormat: z.enum(['MARKDOWN', 'HTML', 'PDF']).default('MARKDOWN'),
  scheduleType: z.enum(['DAILY', 'WEEKLY', 'CUSTOM']),
  cronExpression: z.string().optional(),
  timezone: z.string().default('Asia/Tokyo'),
  deliveryConfig: deliveryConfigSchema.default({}),
})

export const updateResearchTaskSchema = createResearchTaskSchema.partial().extend({
  isActive: z.boolean().optional(),
})

export type CreateResearchTaskInput = z.infer<typeof createResearchTaskSchema>
export type UpdateResearchTaskInput = z.infer<typeof updateResearchTaskSchema>
export type DeliveryConfigInput = z.infer<typeof deliveryConfigSchema>

import { z } from 'zod'

export const CaseNoteSubmissionSchema = z.object({
  pathways: z.array(z.string()).min(1),
  title: z.string(),
  details: z.string(),
  shouldNotify: z.boolean(),
})

export const NonContactSessionSubmissionSchema = z.object({
  pathways: z.array(z.string()).min(1),
  title: z.string(),
  details: z.string(),
  startDate: z.coerce.date(),
  durationHours: z.number(),
  durationMinutes: z.number(),
})

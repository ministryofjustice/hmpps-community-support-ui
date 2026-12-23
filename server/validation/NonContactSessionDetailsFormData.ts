import { isAfter, isExists, startOfDay } from 'date-fns'
import { z } from 'zod'
import { globalContent } from '../../assets/content/GlobalContent'

const { errors, activity, title, time } = globalContent.referral.id.notes['non-contact-session-details']

const dateRegex: RegExp = /^$|^(\d{1,2})\/(\d{1,2})\/(\d{4})$/

const getDate = (dateStr: string): Date | undefined => {
  if (!dateRegex.test(dateStr)) {
    return undefined
  }
  const [dayStr, monthStr, yearStr] = dateStr.split('/')
  const day = parseInt(dayStr, 10)
  const month = parseInt(monthStr, 10)
  const year = parseInt(yearStr, 10)
  return isExists(year, month - 1, day) ? startOfDay(`${year}-${month}-${day}`) : undefined
}

const isFutureDate = (date: Date | undefined) => (date ? !isAfter(date, new Date()) : true)

const DateSchema = z
  .string()
  .nonempty({ error: errors.date.empty })
  .transform(getDate)
  .refine(data => data !== undefined, { error: errors.date.invalid })

const isNumeric = (value: string): boolean => !Number.isNaN(Number(value))

const minuteSchema = z
  .int({ error: errors.time.minute.invalid })
  .min(0, { error: errors.time.minute.invalid })
  .max(59, { error: errors.time.minute.tooLarge })

const hourSchema = z
  .int({ error: errors.time.hour.invalid })
  .min(0, { error: errors.time.hour.invalid })
  .max(time.hour.max, { error: errors.time.hour.tooLarge })

const EMPTY_DURATION = 'EMPTY_DURATION'

const durationFieldSchema = (schema: z.ZodNumber, invalid: string) =>
  z
    .string()
    .refine(value => value !== EMPTY_DURATION, { error: errors.time.empty, abort: true })
    .refine(isNumeric, { error: invalid })
    .transform(Number)
    .pipe(schema)
    .optional()

const durationFieldsSchema = z.object({
  'time-Hour': durationFieldSchema(hourSchema, errors.time.hour.invalid),
  'time-Minute': durationFieldSchema(minuteSchema, errors.time.minute.invalid),
})

const isBlankDuration = (value: unknown): boolean => value === undefined || value === ''
const isZeroDuration = (value: unknown): boolean => !isBlankDuration(value) && Number(value) === 0

// Blank time fields become undefined, and the hour is marked empty when the duration is blank or zero, so the error comes from the field itself
const markEmptyDuration = (input: unknown): unknown => {
  if (typeof input !== 'object' || input === null) return input
  const raw = input as Record<string, unknown>
  const body = {
    ...raw,
    'time-Hour': raw['time-Hour'] === '' ? undefined : raw['time-Hour'],
    'time-Minute': raw['time-Minute'] === '' ? undefined : raw['time-Minute'],
  }
  if (!durationFieldsSchema.safeParse(body).success) return body
  const hour = body['time-Hour']
  const minute = body['time-Minute']
  if ((isBlankDuration(hour) && isBlankDuration(minute)) || (isZeroDuration(hour) && isZeroDuration(minute))) {
    return { ...body, 'time-Hour': EMPTY_DURATION }
  }
  return input
}

export const NonContactSessionDetailsSchema = z.preprocess(
  markEmptyDuration,
  z.object({
    date: DateSchema.refine(isFutureDate, { error: errors.date.future }),
    ...durationFieldsSchema.shape,
    title: z
      .string()
      .min(1, { error: errors.title.empty })
      .max(title.maxLength, { error: errors.title.max.replace('{{ size }}', title.maxLength.toString()) }),
    activity: z
      .string()
      .overwrite(value => value.replace(/\r/g, ''))
      .refine(value => value.trim() !== '', { error: errors.activity.empty })
      .max(activity.maxLength, {
        error: errors.activity.max.replace('{{ size }}', activity.maxLength.toLocaleString()),
      }),
  }),
)

type NonContactSessionDetailsData = z.infer<typeof NonContactSessionDetailsSchema>
export default NonContactSessionDetailsData

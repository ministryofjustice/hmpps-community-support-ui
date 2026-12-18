import z from 'zod'
import validString from './ValidString'

export const EmptyValueError = 'Empty' as const
const nextSchema = z.object({ next: z.string() })
const answerSchema = validString('Too many characters', EmptyValueError).min(1, { error: EmptyValueError })

export const surveyAnwsersFormDataSchema = (questionIds: string[]) =>
  z.intersection(nextSchema, z.object(Object.fromEntries(questionIds.map(id => [id, answerSchema]))))

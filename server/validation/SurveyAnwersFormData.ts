import { SurveyQuestion } from '@community-support-api'
import z from 'zod'
import validString from './ValidString'
import { isValidDttAnswer } from '../reports/dttReview'

export const EmptyValueError = 'Empty' as const
const answerSchema = validString('Too many characters', EmptyValueError).min(1, { error: EmptyValueError })

export const surveyAnwsersFormDataSchema = (questionIds: string[], questions: SurveyQuestion[] = []) =>
  z.object(
    Object.fromEntries(
      questionIds.map(id => {
        const question = questions.find(item => item.id === id)
        return [
          id,
          question
            ? answerSchema.refine(value => isValidDttAnswer(question, value), { error: EmptyValueError })
            : answerSchema,
        ]
      }),
    ),
  )

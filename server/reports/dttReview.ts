import {
  DttCheckAnswersBffDto,
  DttSubmissionRequest,
  QuestionGroupBffDto,
  SurveyQuestion,
} from '@community-support-api'
import { DttAnswer } from '../@types/express'

export type DttGroup = QuestionGroupBffDto & { ordinal: number }
export type DttReview = ReturnType<typeof buildDttReview>

export function buildDttReview(checkAnswers: DttCheckAnswersBffDto, groups: DttGroup[]) {
  const questions = new Map<string, { question: SurveyQuestion; ordinal: number }>()
  groups.forEach(group => {
    group.questions.forEach(question => {
      if (questions.has(question.id)) throw new Error('Duplicate DTT question')
      questions.set(question.id, { question, ordinal: group.ordinal })
    })
  })
  const included = new Set<string>()
  const sections = checkAnswers.summaryLists.map(section => {
    const ordinals = new Set<number>()
    section.rows.forEach(row => {
      const entry = questions.get(row.questionId)
      if (!entry || included.has(row.questionId)) throw new Error('Invalid DTT summary question')
      included.add(row.questionId)
      ordinals.add(entry.ordinal)
    })
    if (ordinals.size !== 1) throw new Error('DTT summary section must map to one question group')
    return { ...section, ordinal: [...ordinals][0] }
  })
  if (!questions.size || included.size !== questions.size) throw new Error('Incomplete DTT summary')
  return { versionId: checkAnswers.versionId, sections, groups, questions }
}

export const isValidDttAnswer = (question: SurveyQuestion, response: string | undefined): boolean => {
  if (typeof response !== 'string' || !response.trim() || response.length > 65000) return false
  return question.answerType === 'FREE_TEXT' || question.possibleAnswers.some(answer => answer.id === response)
}

export function firstIncompleteGroup(review: DttReview, answers: DttAnswer[]): number | undefined {
  const responses = new Map(answers.map(answer => [answer.questionId, answer.response]))
  return review.groups.find(group =>
    group.questions.some(question => !isValidDttAnswer(question, responses.get(question.id))),
  )?.ordinal
}

export function buildDttSubmission(review: DttReview, answers: DttAnswer[]): DttSubmissionRequest {
  if (firstIncompleteGroup(review, answers) !== undefined) throw new Error('Incomplete DTT answers')
  const responses = new Map(answers.map(answer => [answer.questionId, answer.response]))
  return {
    versionId: review.versionId,
    answers: [...review.questions.values()].map(({ question }) => ({
      questionId: question.id,
      ...(question.answerType === 'FREE_TEXT'
        ? { freeText: responses.get(question.id) }
        : { possibleAnswerId: responses.get(question.id) }),
    })),
  }
}

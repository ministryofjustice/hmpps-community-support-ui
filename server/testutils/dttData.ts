import { DttCheckAnswersBffDto } from '@community-support-api'
import { DttGroup } from '../reports/dttReview'
import { ReportData } from '../@types/express'

export const choiceQuestionId = '11111111-1111-4111-8111-111111111111'
export const textQuestionId = '22222222-2222-4222-8222-222222222222'
export const lowAnswerId = '33333333-3333-4333-8333-333333333333'
export const highAnswerId = '44444444-4444-4444-8444-444444444444'
export const versionId = '55555555-5555-4555-8555-555555555555'
export const caseReference = 'AB1234CD'

export const dttGroups: DttGroup[] = [
  {
    ordinal: 1,
    groupName: 'Wellbeing',
    next: 7,
    previous: null,
    questions: [
      {
        id: choiceQuestionId,
        text: 'How do you feel?',
        answerType: 'RADIO',
        orderNumber: 1,
        errorMessage: 'Select how you feel',
        possibleAnswers: [
          { id: lowAnswerId, value: 'Not good', orderNumber: 1 },
          { id: highAnswerId, value: 'Very good', orderNumber: 2 },
        ],
      },
    ],
  },
  {
    ordinal: 7,
    groupName: 'Personal capital',
    next: null,
    previous: 1,
    questions: [
      {
        id: textQuestionId,
        text: 'Tell us more',
        answerType: 'FREE_TEXT',
        orderNumber: 1,
        errorMessage: 'Enter more details',
        possibleAnswers: [],
      },
    ],
  },
]

export const dttCheckAnswers: DttCheckAnswersBffDto = {
  versionId,
  summaryLists: [
    { title: 'Wellbeing', rows: [{ key: { text: 'How do you feel?' }, questionId: choiceQuestionId }] },
    { title: 'Personal capital', rows: [{ key: { text: 'Tell us more' }, questionId: textQuestionId }] },
  ],
}

export const dttDraft: ReportData = {
  caseReference,
  survey: 'jcs',
  versionId,
  answers: [
    { questionId: choiceQuestionId, response: highAnswerId },
    { questionId: textQuestionId, response: 'Some details' },
  ],
}

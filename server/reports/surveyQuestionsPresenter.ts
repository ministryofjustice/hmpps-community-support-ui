import { MojSubNavigation } from '@moj-frontend'
import {
  GovukFrontendButton,
  GovukFrontendRadios,
  GovukFrontendRadiosItem,
  GovukFrontendSelect,
  GovukFrontendSelectItem,
  GovukFrontendTextarea,
} from '@govuk-frontend'
import { PossibleAnswer, QuestionGroupBffDto, SurveyQuestion } from '@community-support-api'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'

type DropDown = GovukFrontendSelect & { questionType: 'dropdown' }
type Radio = GovukFrontendRadios & { questionType: 'radios' }
type TextEntry = GovukFrontendTextarea & { questionType: 'text' }

export type QuestionViewModel = DropDown | Radio | TextEntry

export interface SurveyQuestionsViewModel {
  pageTitle: string
  title: string
  description?: string
  next: number | null
  navBar: MojSubNavigation
  questions: QuestionViewModel[]
  button: GovukFrontendButton
}

export default class SurveyQuestionsPresenter extends ReferralLayoutPresenter<SurveyQuestionsViewModel> {
  constructor(
    caseReference: string,
    private readonly questions: QuestionGroupBffDto,
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
    // console.log(JSON.stringify(this.questions, null, 2))
  }

  getTemplatePath(): string {
    return 'referral/reports/jcsStart'
  }

  buildViewModel(): SurveyQuestionsViewModel {
    const content = this.globalContent().referral.id.report.add['justice-capital-survey']
    const { groupName, description, questions, next } = this.questions
    return {
      pageTitle: content.pageTitle,
      title: groupName,
      description,
      next: next || null,
      navBar: this.getMojSubNavigationArgs(),
      questions: buildQuestions(questions),
      button: {
        text: content.buttonText,
        href: '#',
      },
    }
  }
}

const buildRadioItems = (answers: PossibleAnswer[]): GovukFrontendRadiosItem[] =>
  answers.toSorted((a, b) => a.orderNumber - b.orderNumber).map(answer => ({ value: answer.id, text: answer.value }))

const buildRadioQuestion = (question: SurveyQuestion, error: boolean = false): Radio => ({
  questionType: 'radios',
  name: question.id,
  fieldset: {
    legend: { text: question.text },
  },
  hint: question.hint ? { text: question.hint } : null,
  items: buildRadioItems(question.possibleAnswers),
  errorMessage: error ? { text: question.errorMessage } : null,
})

const buildDropDownItems = (answers: PossibleAnswer[]): GovukFrontendSelectItem[] =>
  answers.toSorted((a, b) => a.orderNumber - b.orderNumber).map(answer => ({ value: answer.id, text: answer.value }))

const buildDropDownQuestion = (question: SurveyQuestion, error: boolean = false): DropDown => ({
  questionType: 'dropdown',
  name: question.id,
  label: { text: question.text },
  hint: question.hint ? { text: question.hint } : null,
  items: buildDropDownItems(question.possibleAnswers),
  errorMessage: error ? { text: question.errorMessage } : null,
})

const buildFreeTextQuestion = (question: SurveyQuestion, error: boolean = false): TextEntry => ({
  questionType: 'text',
  name: question.id,
  spellcheck: true,
  rows: '5',
  label: { text: question.text },
  hint: question.hint ? { text: question.hint } : null,
  errorMessage: error ? { text: question.errorMessage } : null,
})

const buildQuestion = (question: SurveyQuestion): QuestionViewModel => {
  switch (question.answerType) {
    case 'RADIO':
      return buildRadioQuestion(question)
    case 'DROPDOWN':
      return buildDropDownQuestion(question)
    case 'FREE_TEXT':
    default:
      return buildFreeTextQuestion(question)
  }
}

const buildQuestions = (questions: SurveyQuestion[]): QuestionViewModel[] =>
  questions.toSorted((a, b) => a.orderNumber - b.orderNumber).map(buildQuestion)

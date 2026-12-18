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
  }

  getTemplatePath(): string {
    return 'referral/reports/surveyQuestions'
  }

  buildViewModel(): SurveyQuestionsViewModel {
    const content = this.globalContent().referral.id.report.id.id
    const { groupName, description, questions, next } = this.questions
    return {
      pageTitle: content.pageTitle,
      title: groupName,
      description,
      next: next || null,
      navBar: this.getMojSubNavigationArgs(),
      questions: buildQuestions(content, questions),
      button: {
        text: content.buttonText,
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
    legend: {
      text: question.text,
      isPageHeading: true,
      classes: 'govuk-fieldset__legend--m',
    },
  },
  classes: 'govuk-radios--inline',
  hint: question.hint ? { text: question.hint } : null,
  items: buildRadioItems(question.possibleAnswers),
  errorMessage: error ? { text: question.errorMessage } : null,
})

const buildDropDownItems = (answers: PossibleAnswer[]): GovukFrontendSelectItem[] =>
  answers.toSorted((a, b) => a.orderNumber - b.orderNumber).map(answer => ({ value: answer.id, text: answer.value }))

const buildDropDownQuestion = (
  defaultOptionValue: string,
  question: SurveyQuestion,
  error: boolean = false,
): DropDown => ({
  questionType: 'dropdown',
  name: question.id,
  label: {
    text: question.text,
    isPageHeading: true,
    classes: 'govuk-fieldset__legend--m',
  },
  hint: question.hint ? { text: question.hint } : null,
  items: [
    {
      value: '',
      text: defaultOptionValue,
      selected: true,
    } as GovukFrontendSelectItem,
  ].concat(buildDropDownItems(question.possibleAnswers)),
  errorMessage: error ? { text: question.errorMessage } : null,
})

const buildFreeTextQuestion = (question: SurveyQuestion, error: boolean = false): TextEntry => ({
  questionType: 'text',
  name: question.id,
  spellcheck: true,
  rows: '5',
  label: {
    text: question.text,
    isPageHeading: true,
    classes: 'govuk-fieldset__legend--m',
  },
  hint: question.hint ? { text: question.hint } : null,
  errorMessage: error ? { text: question.errorMessage } : null,
})

const buildQuestion =
  (content: Record<string, string>) =>
  (question: SurveyQuestion): QuestionViewModel => {
    switch (question.answerType) {
      case 'RADIO':
        return buildRadioQuestion(question)
      case 'DROPDOWN':
        return buildDropDownQuestion(content.dropDownDefault, question)
      case 'FREE_TEXT':
      default:
        return buildFreeTextQuestion(question)
    }
  }

const buildQuestions = (content: Record<string, string>, questions: SurveyQuestion[]): QuestionViewModel[] =>
  questions.toSorted((a, b) => a.orderNumber - b.orderNumber).map(buildQuestion(content))

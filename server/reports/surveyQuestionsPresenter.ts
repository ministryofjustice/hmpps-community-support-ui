import { MojSubNavigation } from '@moj-frontend'
import {
  GovukFrontendBackLink,
  GovukFrontendButton,
  GovukFrontendRadios,
  GovukFrontendRadiosItem,
  GovukFrontendSelect,
  GovukFrontendSelectItem,
  GovukFrontendTextarea,
} from '@govuk-frontend'
import { PossibleAnswer, QuestionGroupBffDto, SurveyQuestion } from '@community-support-api'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'
import pageRoutes from '../routes/pageRoutes'

type DropDown = GovukFrontendSelect & { questionType: 'dropdown' }
type Radio = GovukFrontendRadios & { questionType: 'radios' }
type TextEntry = GovukFrontendTextarea & { questionType: 'text' }

export type QuestionViewModel = DropDown | Radio | TextEntry

export interface SurveyQuestionsViewModel {
  pageTitle: string
  backLink: GovukFrontendBackLink
  title: string
  description?: string
  next: number | null
  navBar: MojSubNavigation
  questions: QuestionViewModel[]
  button: GovukFrontendButton
  notice?: string
}

export default class SurveyQuestionsPresenter extends ReferralLayoutPresenter<SurveyQuestionsViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly questions: QuestionGroupBffDto,
    private readonly answers: Record<string, string>,
    private readonly errorMessages: Record<string, string>,
    private readonly editing = false,
    private readonly notice?: string,
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
  }

  getTemplatePath(): string {
    return 'referral/reports/surveyQuestions'
  }

  buildViewModel(): SurveyQuestionsViewModel {
    const content = this.globalContent().referral.id.report.id.id
    const { groupName, description, questions, next, previous } = this.questions
    return {
      pageTitle: content.pageTitle,
      backLink: {
        href: this.editing
          ? pageRoutes.reports.checkYourAnswers.url({ caseReference: this.caseReference })
          : getBackLinkUrl(this.caseReference, previous),
      },
      title: groupName,
      description,
      next: next || null,
      notice: this.notice,
      navBar: this.getMojSubNavigationArgs(),
      questions: buildQuestions(content, questions, this.answers, this.errorMessages),
      button: {
        text: content.buttonText,
      },
    }
  }
}

const buildRadioItems = (answers: PossibleAnswer[], existingAnswer: string | undefined): GovukFrontendRadiosItem[] =>
  answers
    .toSorted((a, b) => a.orderNumber - b.orderNumber)
    .map(answer => ({ value: answer.id, text: answer.value, checked: existingAnswer === answer.id }))

const buildRadioQuestion = (
  question: SurveyQuestion,
  existingAnswer: string | undefined,
  error: string | undefined,
): Radio => ({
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
  items: buildRadioItems(question.possibleAnswers, existingAnswer),
  errorMessage: error ? { text: error } : null,
})

const buildDropDownItems = (answers: PossibleAnswer[], existingAnswer: string | undefined): GovukFrontendSelectItem[] =>
  answers
    .toSorted((a, b) => a.orderNumber - b.orderNumber)
    .map(answer => ({ value: answer.id, text: answer.value, selected: existingAnswer === answer.id }))

const buildDropDownQuestion = (
  defaultOptionValue: string,
  question: SurveyQuestion,
  existingAnswer: string | undefined,
  error: string | undefined,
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
      selected: !existingAnswer,
    } as GovukFrontendSelectItem,
  ].concat(buildDropDownItems(question.possibleAnswers, existingAnswer)),
  errorMessage: error ? { text: error } : null,
})

const buildFreeTextQuestion = (
  question: SurveyQuestion,
  existingAnswer: string | undefined,
  error: string | undefined,
): TextEntry => ({
  questionType: 'text',
  name: question.id,
  spellcheck: true,
  rows: '5',
  label: {
    text: question.text,
    isPageHeading: true,
    classes: 'govuk-fieldset__legend--m',
  },
  value: existingAnswer,
  hint: question.hint ? { text: question.hint } : null,
  errorMessage: error ? { text: error } : null,
})

const buildQuestion =
  (content: Record<string, string>, answers: Record<string, string>, errorMessages: Record<string, string>) =>
  (question: SurveyQuestion): QuestionViewModel => {
    const existingAnswer = answers[question.id]
    const errorMessage = errorMessages[question.id]
    switch (question.answerType) {
      case 'RADIO':
        return buildRadioQuestion(question, existingAnswer, errorMessage)
      case 'DROPDOWN':
        return buildDropDownQuestion(content.dropDownDefault, question, existingAnswer, errorMessage)
      case 'FREE_TEXT':
      default:
        return buildFreeTextQuestion(question, existingAnswer, errorMessage)
    }
  }

const buildQuestions = (
  content: Record<string, string>,
  questions: SurveyQuestion[],
  answers: Record<string, string>,
  errorMessages: Record<string, string>,
): QuestionViewModel[] =>
  questions.toSorted((a, b) => a.orderNumber - b.orderNumber).map(buildQuestion(content, answers, errorMessages))

const getBackLinkUrl = (caseReference: string, previous: number | undefined | null) => {
  if (previous === undefined || previous === null) {
    return pageRoutes.reports.justiceCapitalSurveyStart.pattern.replace(':caseReference', caseReference)
  }
  return pageRoutes.reports.justiceCapitalSurvey.pattern
    .replace(':caseReference', caseReference)
    .replace(':survey', 'jcs')
    .replace(':group', previous.toLocaleString())
}

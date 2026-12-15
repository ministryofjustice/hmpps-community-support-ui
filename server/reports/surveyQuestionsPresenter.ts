import { MojSubNavigation } from '@moj-frontend'
import { GovukFrontendButton, GovukFrontendRadios, GovukFrontendSelect, GovukFrontendTextarea } from '@govuk-frontend'
import { QuestionGroupBffDto, SurveyQuestion } from '@community-support-api'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'

type DropDown = GovukFrontendSelect & { questionType: 'dropdown' }
type Radio = GovukFrontendRadios & { questionType: 'radios' }
type TextEntry = GovukFrontendTextarea & { questionType: 'text' }

export type QuestionViewModel = DropDown | Radio | TextEntry

export interface SurveyQuestionsViewModel {
  pageTitle: string
  title: string
  description?: string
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
    return 'referral/reports/jcsStart'
  }

  buildViewModel(): SurveyQuestionsViewModel {
    const content = this.globalContent().referral.id.report.add['justice-capital-survey']
    const { groupName, description, questions } = this.questions
    return {
      pageTitle: content.pageTitle,
      title: groupName,
      description,
      navBar: this.getMojSubNavigationArgs(),
      questions: buildQuestions(questions),
      button: {
        text: content.buttonText,
        href: '#',
        isStartButton: true,
      },
    }
  }
}

const buildFreeTextQuestion = (question: SurveyQuestion, error: boolean = false): TextEntry => ({
  questionType: 'text',
  name: question.questionId,
  spellcheck: true,
  rows: '5',
  label: { text: question.text },
  hint: question.hint ? { text: question.hint } : null,
  errorMessage: error ? { text: question.errorMessage } : null,
})

const buildQuestion = (question: SurveyQuestion): QuestionViewModel => {
  switch (question.answerType) {
    case 'CHOICE':
    case 'FREE_TEXT':
    default:
      return buildFreeTextQuestion(question)
  }
}

const buildQuestions = (questions: SurveyQuestion[]): QuestionViewModel[] =>
  questions.toSorted((a, b) => a.orderNumber - b.orderNumber).map(buildQuestion)

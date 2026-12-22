import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'
import { DttAnswer } from '../@types/express'
import { DttReview } from './dttReview'
import { DttCheckYourAnswersViewModel } from './dttCheckYourAnswersViewModel'
import pageRoutes from '../routes/pageRoutes'
import { escapeSpecialHtmlCharacters } from '../utils/viewUtils'

export default class DttCheckYourAnswersPresenter extends ReferralLayoutPresenter<DttCheckYourAnswersViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly review: DttReview,
    private readonly answers: DttAnswer[],
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
  }

  getTemplatePath() {
    return 'referral/reports/dttCheckYourAnswers'
  }

  buildViewModel(): DttCheckYourAnswersViewModel {
    const content = this.globalContent().referral.id.report.checkYourAnswers
    const responses = new Map(this.answers.map(answer => [answer.questionId, answer.response]))
    return {
      pageTitle: content.pageTitle,
      title: content.title,
      introduction: content.introduction,
      submitHeading: content.submitHeading,
      submitIntroduction: content.submitIntroduction,
      navBar: this.getMojSubNavigationArgs(),
      backLink: {
        text: content.backLinkText,
        href: pageRoutes.reports.justiceCapitalSurvey.url(
          {
            caseReference: this.caseReference,
            survey: 'jcs',
            group: this.review.groups.at(-1).ordinal,
          },
          { change: true },
        ),
      },
      summaryLists: this.review.sections.map(section => ({
        card: {
          title: { text: section.title },
          actions: {
            items: [
              {
                text: content.changeLinkText,
                href: pageRoutes.reports.justiceCapitalSurvey.url(
                  {
                    caseReference: this.caseReference,
                    survey: 'jcs',
                    group: section.ordinal,
                  },
                  { change: true },
                ),
              },
            ],
          },
        },
        rows: section.rows.map(row => {
          const { question } = this.review.questions.get(row.questionId)
          const response = responses.get(row.questionId)
          return {
            key: {
              ...row.key,
              classes: 'govuk-!-width-two-thirds',
            },
            value: {
              ...(question.answerType === 'FREE_TEXT'
                ? { html: `<span>${escapeSpecialHtmlCharacters(response).replace(/\r\n|\r|\n/g, '<br>')}</span>` }
                : { text: question.possibleAnswers.find(answer => answer.id === response).value }),
              classes: 'dtt-answer govuk-!-width-one-third',
            },
          }
        }),
      })),
      submitHref: pageRoutes.reports.checkYourAnswers.url({ caseReference: this.caseReference }),
      button: { text: content.submitButtonText, preventDoubleClick: true },
    }
  }
}

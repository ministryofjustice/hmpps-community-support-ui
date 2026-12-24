import { DttSubmissionBffDto } from '@community-support-api'
import { GovukFrontendBackLink, GovukFrontendSummaryList } from '@govuk-frontend'
import { MojSubNavigation } from '@moj-frontend'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'
import pageRoutes from '../routes/pageRoutes'
import { escapeSpecialHtmlCharacters } from '../utils/viewUtils'

interface DttSubmissionViewModel {
  pageTitle: string
  title: string
  heading: string
  backLink: GovukFrontendBackLink
  navBar: MojSubNavigation
  subNavigationArgs: MojSubNavigation
  summaryLists: GovukFrontendSummaryList[]
}

export default class DttSubmissionPresenter extends ReferralLayoutPresenter<DttSubmissionViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly submission: DttSubmissionBffDto,
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
  }

  getTemplatePath() {
    return 'referral/reports/dttSubmission'
  }

  buildViewModel(): DttSubmissionViewModel {
    return {
      pageTitle: this.submission.pageTitle,
      title: this.submission.title,
      heading: this.submission.heading,
      backLink: {
        text: this.globalContent().referral.id.report.submission.backLinkText,
        href: pageRoutes.reports.landing.url({ caseReference: this.caseReference }),
      },
      navBar: this.getMojSubNavigationArgs(),
      subNavigationArgs: {
        label: this.submission.title,
        items: [
          {
            href: pageRoutes.reports.submission.url({
              caseReference: this.caseReference,
              submissionId: this.submission.submissionId,
            }),
            text: this.submission.title,
            active: true,
          },
        ],
      },
      summaryLists: this.submission.summaryLists.map(section => ({
        card: { title: { text: section.title } },
        rows: section.rows.map(row => ({
          key: { ...row.key, classes: 'govuk-!-width-two-thirds' },
          value: {
            ...(row.value.html
              ? { html: row.value.html }
              : {
                  html: `<span>${escapeSpecialHtmlCharacters(row.value.text ?? '').replace(/\r\n|\r|\n/g, '<br>')}</span>`,
                }),
            classes: 'dtt-answer govuk-!-width-one-third',
          },
        })),
      })),
    }
  }
}

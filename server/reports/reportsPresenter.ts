import type { MojSortableTable } from '@moj-frontend'
import { format } from 'date-fns'
import { GovukFrontendTableRow } from '@govuk-frontend'
import { ReportBffResponse, ReportContent } from '@community-support-api'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'
import { ReportsContent, ReportsViewModel, TableData } from './reportViewModel'
import pageRoutes from '../routes/pageRoutes'
import { escapeSpecialHtmlCharacters } from '../utils/viewUtils'

export default class ReportsPresenter extends ReferralLayoutPresenter<ReportsViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly reportResponse: ReportBffResponse,
    private readonly submitted = false,
    private readonly submissionId?: string,
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
  }

  getTemplatePath(): string {
    return 'referral/reports/page'
  }

  buildViewModel(): ReportsViewModel {
    const content: ReportsContent = this.globalContent().referral.id.report.page
    const { reports } = this.reportResponse

    const tableData: TableData =
      reports.length === 0
        ? { hasReports: false, noReportsMessage: content.noReportsMessage }
        : {
            hasReports: true,
            table: buildTable(reports, this.caseReference, content),
          }
    return {
      pageTitle: content.pageTitle,
      viewSubmissionLink:
        this.submitted && this.submissionId
          ? {
              text: this.globalContent().referral.id.report.submission.viewLinkText,
              href: pageRoutes.reports.submission.url({
                caseReference: this.caseReference,
                submissionId: this.submissionId,
              }),
            }
          : undefined,
      notification: this.submitted
        ? {
            variant: 'success',
            title: this.globalContent().referral.id.report.checkYourAnswers.successMessage,
            dismissible: true,
          }
        : undefined,
      navBar: this.getMojSubNavigationArgs(),
      title: content.title,
      ...tableData,
      addReportButton: {
        text: content.addNoteButtonText,
        href: content.links.addReport.replace('{{ caseReference }}', this.caseReference),
        attributes: { 'data-testid': 'add-report-button' },
      },
    }
  }
}

const buildTable = (reports: ReportContent[], caseReference: string, content: ReportsContent): MojSortableTable => {
  const rows: GovukFrontendTableRow[] = reports.map(report => {
    const url = pageRoutes.reports.submission.url({ caseReference, submissionId: report.id })
    return [
      { text: report.type },
      { text: format(report.createdAt, 'd MMM y') },
      {
        html: `<a class="govuk-link" href="${escapeSpecialHtmlCharacters(url)}">${escapeSpecialHtmlCharacters(content.viewLinkText)}</a>`,
      },
    ]
  })
  return {
    head: [
      {
        text: content.typeColumnHeader,
        attributes: {
          'aria-sort': 'none',
        },
      },
      {
        text: content.dateColumnHeader,
        attributes: {
          'aria-sort': 'ascending',
        },
      },
      {
        text: content.actionColumnHeader,
        attributes: {
          'aria-sort': 'none',
        },
      },
    ],
    rows,
    caption: content.subheading,
    captionClasses: 'govuk-table__caption--m',
    attributes: {
      'data-module': 'moj-sortable-table',
    },
  }
}

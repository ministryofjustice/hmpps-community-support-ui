import type { MojSortableTable } from '@moj-frontend'
import { format } from 'date-fns'
import { GovukFrontendTableRow } from '@govuk-frontend'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'
import { ReportsViewModel, TableData } from './reportViewModel'
import { ReportBffResponse, ReportContent } from '../services/ReportService'

export default class ReportsPresenter extends ReferralLayoutPresenter<ReportsViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly reportResponse: ReportBffResponse,
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
  }

  getTemplatePath(): string {
    return 'referral/reports/page'
  }

  buildViewModel(): ReportsViewModel {
    const content = this.globalContent().referral.id.report.page
    const { reports } = this.reportResponse

    const tableData: TableData =
      reports.length === 0
        ? { hasNotes: false, noReportsMessage: content.noReportsMessage }
        : {
            hasNotes: true,
            table: buildTable(reports, this.caseReference, content),
          }
    return {
      pageTitle: content.pageTitle,
      navBar: this.getMojSubNavigationArgs(),
      title: content.title,
      ...tableData,
      addReportButton: {
        text: content.addNoteButtonText,
        href: `/referral/${this.caseReference}/reports/add`,
        attributes: { 'data-testid': 'add-report-button' },
      },
    }
  }
}

const buildTable = (
  reports: ReportContent[],
  caseReference: string,
  content: Record<string, string>,
): MojSortableTable => {
  const rows: GovukFrontendTableRow[] = reports.map(report => [
    { text: report.type },
    { text: format(report.createdAt, 'd MMM y') },
    { html: `<a href=/referral/${caseReference}/report/${report.id}>${content.viewLinkText}</a>` },
  ])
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

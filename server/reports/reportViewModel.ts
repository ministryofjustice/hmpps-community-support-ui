import { GovukFrontendButton } from '@govuk-frontend'
import { MojAlert, MojSortableTable, MojSubNavigation } from '@moj-frontend'
import { GlobalContent } from '../../assets/content/GlobalContent'

export type ReportsContent = GlobalContent['referral']['id']['report']['page']

interface NoReportContent {
  hasReports: false
  noReportsMessage: string
}

interface ReportTableContent {
  hasReports: true
  table: MojSortableTable
}

export type TableData = NoReportContent | ReportTableContent

export type ReportsViewModel = TableData & {
  notification?: MojAlert
  viewSubmissionLink?: { text: string; href: string }
  pageTitle: string
  navBar: MojSubNavigation
  title: string
  addReportButton: GovukFrontendButton
}

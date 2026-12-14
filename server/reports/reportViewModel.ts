import { GovukFrontendButton } from '@govuk-frontend'
import { MojSortableTable, MojSubNavigation } from '@moj-frontend'
import { GlobalContent } from '../../assets/content/GlobalContent'

export type ReportsContent = GlobalContent['referral']['id']['report']['page']

interface NoReportContent {
  hasNotes: false
  noReportsMessage: string
}

interface ReportTableContent {
  hasNotes: true
  table: MojSortableTable
}

export type TableData = NoReportContent | ReportTableContent

export type ReportsViewModel = TableData & {
  pageTitle: string
  navBar: MojSubNavigation
  title: string
  addReportButton: GovukFrontendButton
}

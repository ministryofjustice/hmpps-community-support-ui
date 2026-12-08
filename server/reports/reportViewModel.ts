import { GovukFrontendButton } from '@govuk-frontend'
import { MojSortableTable, MojSubNavigation } from '@moj-frontend'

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

export interface PageData {
  page: number
  size: number
  totalElements: number
  totalPages: number
}

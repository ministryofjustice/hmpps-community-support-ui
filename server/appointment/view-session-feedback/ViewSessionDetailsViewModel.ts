import {
  GovukFrontendBackLink,
  GovukFrontendDetails,
  GovukFrontendSummaryList,
  GovukFrontendTable,
} from '@govuk-frontend'
import { MojSubNavigation } from '@moj-frontend'

export type ViewSessionDetailsViewModel = {
  pageTitle: string
  backLink: GovukFrontendBackLink
  subNavigationArgs: MojSubNavigation
  sessionDetailsSummary: GovukFrontendSummaryList
  historyContainer: GovukFrontendDetails
  historyTable: GovukFrontendTable
  hasHistory: boolean
}

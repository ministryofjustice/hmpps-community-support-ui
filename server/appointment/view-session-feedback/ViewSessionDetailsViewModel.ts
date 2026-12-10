import { GovukFrontendBackLink, GovukFrontendSummaryList } from '@govuk-frontend'
import { MojSubNavigation } from '@moj-frontend'

export type ViewSessionDetailsViewModel = {
  pageTitle: string
  pageHeader: string
  backLink: GovukFrontendBackLink
  appointmentDetailsSummary: GovukFrontendSummaryList
  subNavigationArgs: MojSubNavigation
}

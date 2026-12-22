import {
  GovukFrontendBackLink,
  GovukFrontendDetails,
  GovukFrontendSummaryList,
  GovukFrontendTable,
} from '@govuk-frontend'
import { MojSubNavigation } from '@moj-frontend'
import { GlobalContent } from '../../../assets/content/GlobalContent'

export type ViewSessionDetailsContent = GlobalContent['icsFeedback']['id']['session']['details']

export type ViewSessionDetailsViewModel = {
  pageTitle: string
  backLink: GovukFrontendBackLink
  subNavigationArgs: MojSubNavigation
  sessionDetailsSummary: GovukFrontendSummaryList
  historyContainer: GovukFrontendDetails
  historyTable: GovukFrontendTable
  hasHistory: boolean
}

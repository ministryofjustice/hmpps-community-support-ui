import { GovukFrontendBackLink, GovukFrontendButton, GovukFrontendSummaryList } from '@govuk-frontend'
import { MojSubNavigation } from '@moj-frontend'

export interface DttCheckYourAnswersViewModel {
  pageTitle: string
  title: string
  introduction: string
  submitHeading: string
  submitIntroduction: string
  navBar: MojSubNavigation
  backLink: GovukFrontendBackLink
  summaryLists: GovukFrontendSummaryList[]
  submitHref: string
  button: GovukFrontendButton
}

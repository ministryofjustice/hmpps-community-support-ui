import { GovukFrontendBackLink, GovukFrontendSummaryList } from '@govuk-frontend'
import { MojSubNavigation } from '@moj-frontend'
import { GlobalContent } from '../../../assets/content/GlobalContent'

export type ViewSessionFeedbackContent = GlobalContent['icsFeedback']['id']['session']['id']

export type ViewSessionFeedbackViewModel = {
  pageTitle: string
  pageHeader: string
  backLink: GovukFrontendBackLink
  feedbackSubmissionDetailsSummary: GovukFrontendSummaryList
  sessionDetailsSummary?: GovukFrontendSummaryList
  recordSessionAttendanceSummary?: GovukFrontendSummaryList
  sessionFeedbackSummary: GovukFrontendSummaryList
  issuesAndConcernsSummary?: GovukFrontendSummaryList
  additionalSupportNeedsSummary?: GovukFrontendSummaryList
  nextStepsSummary?: GovukFrontendSummaryList
  subNavigationArgs: MojSubNavigation
}

export type ViewSessionSideNavContent = Pick<
  GlobalContent['icsFeedback']['id']['session']['layout'],
  | 'sideNavigationLabel'
  | 'sessionDetailsSideTabText'
  | 'sessionDetailsSideTabHref'
  | 'feedbackSideTabText'
  | 'feedbackSideTabHref'
>

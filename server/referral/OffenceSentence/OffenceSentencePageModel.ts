import { GovukFrontendBackLink, GovukFrontendButton, GovukFrontendSummaryList } from '@govuk-frontend'
import { YesWithDetailOrNo } from '../../@types/govukFrontend/derived'
import { GlobalContent } from '../../../assets/content/GlobalContent'

export type OffenceSentencePageContent = GlobalContent['referral']['taskList']['offenceSentence']

export interface OffenceSentencePageViewModel {
  pageTitle: string
  heading: string
  crnLabel: string
  crn: string
  dateOfBirthLabel: string
  dateOfBirth: string
  pageSubHeader: string
  bodyText: string
  backLink: GovukFrontendBackLink
  submitHref: string
  button: GovukFrontendButton
  sentenceId?: string
  canChangeSentence?: boolean
  offenceSentenceCardHeading: string
  offenceSentenceSummary: GovukFrontendSummaryList
  radios: YesWithDetailOrNo
}

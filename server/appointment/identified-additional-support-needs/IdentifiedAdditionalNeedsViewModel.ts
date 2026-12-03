import {
  GovukFrontendBackLink,
  GovukFrontendButton,
  GovukFrontendSummaryList,
  GovukFrontendTextarea,
} from '@govuk-frontend'
import { GlobalContent } from '../../../assets/content/GlobalContent'
import { GovukFrontendRadiosWithConditional } from '../../@types/govukFrontend/derived'

export type IdentifiedAdditionalNeedsContent = GlobalContent['icsFeedback']['id']['identifiedAdditionalNeeds']
export type DidYouIdentifyRadioContent = IdentifiedAdditionalNeedsContent['didYouIdentifyRadio']
export type DidYouIdentifyRadioItemsContent = DidYouIdentifyRadioContent['items']

export interface IdentifiedAdditionalNeedsFormData {
  didYouIdentify?: boolean
  identifyDetails?: string
}

export type IdentifiedAdditionalNeedsViewModel = {
  pageTitle: string
  pageHeader: string
  pageSubHeader: string
  firstname: string
  existingSupportNeedsDetails?: GovukFrontendSummaryList
  didYouIdentifyRadio: (conditionalHtml: string) => GovukFrontendRadiosWithConditional
  identifyDetailsTextBoxArgs: GovukFrontendTextarea
  submitButton: GovukFrontendButton
  backLink: GovukFrontendBackLink
  formData: IdentifiedAdditionalNeedsFormData
}

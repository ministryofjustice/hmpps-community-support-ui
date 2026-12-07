import { GovukFrontendBackLink, GovukFrontendButton, GovukFrontendSelect, GovukFrontendInput } from '@govuk-frontend'
import { GlobalContent } from '../../../assets/content/GlobalContent'
import { GovukFrontendRadiosWithConditional } from '../../@types/govukFrontend/derived'

export interface SelectItem {
  value: string | number
  text: string
}

export interface HowSessionTookPlaceFormData {
  sessionTakePlace?: string
  ByPhone?: string
  ByVideo?: string
  InSomewhereElse?: string
  probationOffice?: string
  addressLine1?: string
  addressLine2?: string
  addressTown?: string
  addressCounty?: string
  addressPostcode?: string
}

export type ConditionalHowSessionTookPlaceHtml = {
  probationOfficeSelect: string
  addressInputs: string
  phoneReasonInput: string
  videoReasonInput: string
}

export interface HowSessionTookPlaceViewModel {
  pageHeader: string
  submitButton: GovukFrontendButton
  submitHref: string
  backLink: GovukFrontendBackLink
  probationOfficeSelectArgs: GovukFrontendSelect
  addressInputsArgs: GovukFrontendInput[]
  phoneReasonInputArgs: GovukFrontendInput
  videoReasonInputArgs: GovukFrontendInput
  howSessionTookPlaceRadio: (conditionalHtml: ConditionalHowSessionTookPlaceHtml) => GovukFrontendRadiosWithConditional
}

export type HowSessionTookPlaceContent = GlobalContent['icsFeedback']['id']['howSessionTookPlace']

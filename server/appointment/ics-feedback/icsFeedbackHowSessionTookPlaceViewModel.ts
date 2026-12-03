import { GovukFrontendBackLink, GovukFrontendSummaryList } from '@govuk-frontend'
import { GlobalContent } from '../../../assets/content/GlobalContent'
import { GovukFrontendRadiosWithConditional } from '../../@types/govukFrontend/derived'

export interface IcsFeedbackHowSessionTookPlaceFormData {
  didSessionTakePlaceAsPlanned?: string
  phoneCall?: string
  phoneCallReason?: string
  howSessionTookPlace?: string
  videoCallReason?: string
  probationDeliveryUnit?: string
  addressLine1?: string
  addressLine2?: string
  townOrCity?: string
  county?: string
  postcode?: string
}

export type IcsFeedbackHowSessionTookPlaceViewModel = {
  methodTitle: string
  pageHeader: string
  submitButtonText: string
  submitHref: string
  backLink: GovukFrontendBackLink
  sessionLocationLines: string[]
  sessionMethodSummary?: GovukFrontendSummaryList
  didSessionTakePlaceRadiosArgs: () => GovukFrontendRadiosWithConditional
}

export type IcsFeedbackHowSessionTookPlaceContent = GlobalContent['icsFeedback']['id']['didSessionTakePlace']

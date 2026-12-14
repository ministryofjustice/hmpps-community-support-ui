import { SessionMethodRequest } from '@community-support-api'
import { GovukFrontendBackLink, GovukFrontendButton, GovukFrontendSelect, GovukFrontendInput } from '@govuk-frontend'
import { GlobalContent } from '../../../assets/content/GlobalContent'
import { GovukFrontendRadiosWithConditional } from '../../@types/govukFrontend/derived'

export interface HowSessionTookPlaceFormData {
  sessionTakePlace?: string
  ByPhone?: string
  ByVideo?: string
  probationOffice?: string
  addressLine1?: string
  addressLine2?: string
  addressTown?: string
  addressCounty?: string
  addressPostcode?: string
}

export const buildFormDataFromSession = (
  session?: SessionMethodRequest | null,
): HowSessionTookPlaceFormData | undefined => {
  if (!session) return undefined

  const savedMethodValues: Partial<Record<SessionMethodRequest['type'], string>> = {
    PHONE: 'ByPhone',
    VIDEO: 'ByVideo',
    IN_PERSON_PROBATION_OFFICE: 'InProbationOffice',
    IN_PERSON_OTHER_LOCATION: 'InSomewhereElse',
  }

  return {
    sessionTakePlace: savedMethodValues[session.type],
    ByPhone: session.type === 'PHONE' ? session.additionalDetails : undefined,
    ByVideo: session.type === 'VIDEO' ? session.additionalDetails : undefined,
    probationOffice: session.pdu,
    addressLine1: session.addressLine1,
    addressLine2: session.addressLine2,
    addressTown: session.townOrCity,
    addressCounty: session.county,
    addressPostcode: session.postcode,
  }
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
  backLink: GovukFrontendBackLink
  probationOfficeSelectArgs: GovukFrontendSelect
  addressInputsArgs: GovukFrontendInput[]
  phoneReasonInputArgs: GovukFrontendInput
  videoReasonInputArgs: GovukFrontendInput
  howSessionTookPlaceRadio: (conditionalHtml: ConditionalHowSessionTookPlaceHtml) => GovukFrontendRadiosWithConditional
}

export type HowSessionTookPlaceContent = GlobalContent['icsFeedback']['id']['howSessionTookPlace']

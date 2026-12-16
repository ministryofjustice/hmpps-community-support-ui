import { Request } from 'express'
import { SessionMethod, SessionMethodRequest } from '@community-support-api'
import HowSessionTookPlaceSchemaData from '../../validation/HowSessionTookPlaceFormData'
import { HowSessionTookPlaceFormData } from './howSessionTookPlaceViewModel'
import logger from '../../../logger'

export const buildHowSessionTookPlace = (formData: HowSessionTookPlaceSchemaData): SessionMethodRequest => {
  switch (formData.sessionTakePlace) {
    case 'ByPhone':
      return { type: 'PHONE', additionalDetails: formData.ByPhone }
    case 'ByVideo':
      return { type: 'VIDEO', additionalDetails: formData.ByVideo }
    case 'InProbationOffice':
      return { type: 'IN_PERSON_PROBATION_OFFICE', pdu: formData.probationOffice }
    case 'InSomewhereElse':
      return {
        type: 'IN_PERSON_OTHER_LOCATION',
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        townOrCity: formData.addressTown,
        county: formData.addressCounty,
        postcode: formData.addressPostcode,
      }
    default:
      throw new Error('Unsupported session method')
  }
}

export const buildHowSessionTookPlaceInitially = (planned: SessionMethod): SessionMethodRequest => {
  switch (planned.type) {
    case 'IN_PERSON_PROBATION_OFFICE':
      return { type: planned.type, pdu: planned.probationOfficeName }
    case 'IN_PERSON_OTHER_LOCATION':
      return {
        type: planned.type,
        addressLine1: planned.addressLine1,
        addressLine2: planned.addressLine2,
        townOrCity: planned.townOrCity,
        county: planned.county,
        postcode: planned.postcode,
      }
    default:
      return { type: planned.type } as SessionMethodRequest
  }
}

type IcsFeedbackSession = Request['session']['icsFeedbackSubmission']

export const buildIcsFeedbackSubmission = (
  didSessionTakePlaceAsPlanned: boolean,
  submission: IcsFeedbackSession,
  plannedMethod: SessionMethod,
): IcsFeedbackSession => {
  if (!didSessionTakePlaceAsPlanned) {
    return { ...submission, didSessionTakePlaceAsPlanned }
  }

  return {
    ...submission,
    didSessionTakePlaceAsPlanned,
    record: { ...submission.record, howSessionTookPlace: buildHowSessionTookPlaceInitially(plannedMethod) },
  }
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

import { Request } from 'express'
import { SessionMethod } from '@community-support-api'
import {
  buildFormDataFromSession,
  buildHowSessionTookPlace,
  buildHowSessionTookPlaceInitially,
  buildIcsFeedbackSubmission,
} from './howSessionTookPlaceMapper'

describe('buildFormDataFromSession', () => {
  it('returns undefined when there is no saved session method', () => {
    expect(buildFormDataFromSession(undefined)).toBeUndefined()
    expect(buildFormDataFromSession(null)).toBeUndefined()
  })

  it('maps a phone method', () => {
    expect(buildFormDataFromSession({ type: 'PHONE', additionalDetails: 'No video' })).toEqual(
      expect.objectContaining({ sessionTakePlace: 'ByPhone', ByPhone: 'No video', ByVideo: undefined }),
    )
  })

  it('maps a probation office method', () => {
    expect(buildFormDataFromSession({ type: 'IN_PERSON_PROBATION_OFFICE', pdu: 'Derby: Derwent Centre' })).toEqual(
      expect.objectContaining({ sessionTakePlace: 'InProbationOffice', probationOffice: 'Derby: Derwent Centre' }),
    )
  })

  it('maps an other-location method', () => {
    expect(
      buildFormDataFromSession({
        type: 'IN_PERSON_OTHER_LOCATION',
        addressLine1: '123 High Street',
        townOrCity: 'Derby',
        postcode: 'DE1 2EQ',
      }),
    ).toEqual(
      expect.objectContaining({
        sessionTakePlace: 'InSomewhereElse',
        addressLine1: '123 High Street',
        addressTown: 'Derby',
        addressPostcode: 'DE1 2EQ',
      }),
    )
  })
})

describe('buildHowSessionTookPlace', () => {
  it('maps video details', () => {
    expect(buildHowSessionTookPlace({ sessionTakePlace: 'ByVideo', ByVideo: 'No camera' })).toEqual({
      type: 'VIDEO',
      additionalDetails: 'No camera',
    })
  })

  it('renames the address fields', () => {
    expect(
      buildHowSessionTookPlace({
        sessionTakePlace: 'InSomewhereElse',
        addressLine1: '1 High St',
        addressLine2: '',
        addressTown: 'Derby',
        addressCounty: 'Derbyshire',
        addressPostcode: 'DE1 2EQ',
      }),
    ).toEqual({
      type: 'IN_PERSON_OTHER_LOCATION',
      addressLine1: '1 High St',
      addressLine2: '',
      townOrCity: 'Derby',
      county: 'Derbyshire',
      postcode: 'DE1 2EQ',
    })
  })
})

describe('buildPlannedSessionMethod', () => {
  it('maps a probation office to pdu', () => {
    expect(
      buildHowSessionTookPlaceInitially({
        type: 'IN_PERSON_PROBATION_OFFICE',
        appointmentCategory: 'IN_PERSON',
        probationOfficeName: 'Derby: Derwent Centre',
      }),
    ).toEqual({ type: 'IN_PERSON_PROBATION_OFFICE', pdu: 'Derby: Derwent Centre' })
  })

  it('returns only the type for a phone appointment', () => {
    expect(buildHowSessionTookPlaceInitially({ type: 'PHONE', appointmentCategory: 'VIRTUAL' })).toEqual({
      type: 'PHONE',
    })
  })
})

describe('buildIcsFeedbackSubmission', () => {
  const submission = {
    caseReferenceId: 'case-1',
    appointmentId: 'appt-1',
    record: { didSessionHappen: true },
  } as Request['session']['icsFeedbackSubmission']
  const planned = { type: 'PHONE', appointmentCategory: 'VIRTUAL' } as SessionMethod

  it('keeps the record and flags the session as not as planned', () => {
    expect(buildIcsFeedbackSubmission(false, submission, planned)).toEqual({
      ...submission,
      didSessionTakePlaceAsPlanned: false,
    })
  })

  it('sets the planned method on the record when as planned', () => {
    const result = buildIcsFeedbackSubmission(true, submission, planned)
    expect(result.didSessionTakePlaceAsPlanned).toBe(true)
    expect(result.record).toEqual({ didSessionHappen: true, howSessionTookPlace: { type: 'PHONE' } })
  })

  it('does not mutate the original submission', () => {
    buildIcsFeedbackSubmission(true, submission, planned)
    expect(submission.didSessionTakePlaceAsPlanned).toBeUndefined()
  })
})

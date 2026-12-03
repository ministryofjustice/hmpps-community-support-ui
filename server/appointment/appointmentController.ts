import { Request, Response } from 'express'
import {
  AppointmentIcsResponse,
  CreateAppointmentRequest,
  AppointmentTimeResponse,
  IcsFeedbackSubmission,
  ReferralInformation,
  SessionMethod,
  SessionMethodRequest,
} from '@community-support-api'
import { format, formatDate, isBefore, parse, parseISO } from 'date-fns'
import { Prison } from '@prison-api'
import { ZodType } from 'zod'
import timeFormat, { formatTime12Hr, parseTime12Hr } from '../utils/timeFormat'
import { ErrorMiddlewareErrors, HowSessionTookPlace, IcsFeedbackHowSessionTookPlaceSession } from '../@types/express'
import ConfirmIcsPresenter, { type AdditionalInformation } from './confirm-ics/confirmIcsPresenter'
import InitialContactSessionDetailsPresenter, {
  InitialContactSessionDetailsContent,
} from '../referral/InitialContactSessionDetailsPresenter'
import ReferralService from '../services/referralService'
import AppointmentService from '../services/AppointmentService'
import ScheduleIcsPresenter from './schedule-ics/scheduleIcsPresenter'
import IcsFeedbackHowSessionTookPlacePresenter from './ics-feedback/icsFeedbackHowSessionTookPlacePresenter'
import ReferenceDataService from '../services/referenceDataService'
import RecordSessionAttendancePresenter from './record-ics/RecordSessionAttendancePresenter'
import IcsFeedbackCheckYourAnswersPresenter from './check-ics-feedback/icsFeedbackCheckYourAnswersPresenter'
import SessionFeedbackPresenter from './session-feedback/sessionFeedbackPresenter'
import RecordSessionAttendanceFormData, {
  RecordSessionAttendanceFormDataSchema,
} from '../validation/RecordSessionAttendanceFormData'
import { ReferralProgressBannerContent } from '../referral/progress/ReferralProgressBannerContent'
import AppointmentValidator from './AppointmentValidator'
import { IcsFeedbackHowSessionTookPlaceFormData } from './ics-feedback/icsFeedbackHowSessionTookPlaceViewModel'
import { getChangeRequesterType } from './change-ics-details-reason/ChangeAppointmentDetails'
import { SessionFeedbackFormDataSchemaBuilder } from '../validation/SessionFeedbackFormData'
import ViewChangeSessionDetailsPresenter from './view-change-session-details/ViewChangeSessionDetailsPresenter'
import RecordSessionDetailsPresenter from './record-ics/RecordSessionDetailsPresenter'
import { RecordSessionDetailsFormDataSchema } from '../validation/RecordSessionDetailsFormData'
import HowTheyTriedToContactThePersonPresenter from './howTheyTriedToContactThePerson/howTheyTriedToContactThePersonPresenter'
import icsFeedbackHowTheyTriedToContactThePersonFormDataSchema from '../validation/icsFeedbackHowTheyTriedToContactThePersonFormDataSchema'
import {
  formatDynamicErrorMessages,
  validateRequestBody,
  validateRequestBodyAgainstSchema,
} from '../validation/validationUtils'
import WhyDidSessionNotHappenPresenter from './why-did-session-not-happen/WhyDidSessionNotHappenPresenter'
import { WhyDidSessionNotHappenFormDataSchema } from '../validation/WhyDidSessionNotHappenFormData'
import { IcsFeedbackFormSchema } from '../validation/IcsFeedbackHowSessionTookPlaceFormData'
import buildScheduleIcsAppointmentFormData, {
  buildCreateAppointmentFormData,
} from '../validation/ScheduleIcsAppointmentFormData'
import buildHowSessionTookPlaceFormData from '../validation/HowSessionTookPlaceFormData'

import { appointmentTypeRules, parseAppointmentType, SessionAppointmentType } from './appointmentTypeRules'
import NextStepsPresenter from './next-steps/NextStepsPresenter'
import { NextStepsFormDataSchema } from '../validation/NextStepsFormData'
import ChangeIcsDetailsReasonPresenter from './change-ics-details-reason/ChangeIcsDetailsReasonPresenter'
import { ChangeIcsDetailsReasonSchema } from '../validation/ChangeIcsDetailsReasonFormData'
import {
  saveFormToSession,
  ScheduledIcsFormData,
  ScheduledIcsFormDataResolver,
} from './schedule-ics/ScheduledIcsFormDataResolver'
import IssuesOrConcernsPresenter from './issues-or-concerns/IssuesOrConcernsPresenter'
import { IssuesOrConcernsFormDataSchema } from '../validation/IssuesOrConcernsFormData'
import {
  buildAppointmentSessionMethodRequest,
  normaliseAppointmentMethod,
} from './create-an-appointment/appointmentMethod'
import AppointmentTypePresenter from './create-an-appointment/appointment-type/AppointmentTypePresenter'
import AppointmentCheckYourAnswersPresenter from './create-an-appointment/check-your-answers/AppointmentCheckYourAnswersPresenter'
import { AppointmentTypeSchema } from '../validation/AppointmentTypeFormData'
import logger from '../../logger'
import AppointmentSessionData from './create-an-appointment/AppointmentSessionData'
import { toIsoDate } from '../utils/dateFormat'
import { toApiInformedBy } from './informedByLabels'
import IdentifiedAdditionalNeedsPresenter from './identified-additional-support-needs/IdentifiedAdditionalNeedsPresenter'
import { IdentifiedAdditionalNeedsFormDataSchema } from '../validation/IdentifiedAdditonalNeedsFormData'
import { getAppointmentTypeLabel } from './create-an-appointment/appointmentTypeLabel'
import DidAttendPresenter from './did-attend/DidAttendPresenter'
import DidAttendFormData, { DidAttendFormDataSchema } from '../validation/DidAttendFormData'
import { globalContent } from '../../assets/content/GlobalContent'
import HowSessionTookPlacePresenter from './howSessionTookPlace/howSessionTookPlacePresenter'

const recordAttendanceRedirectUrl = (data: RecordSessionAttendanceFormData, caseRefId: string): string => {
  if (data.happened === 'Yes') {
    return `/ics-feedback/${caseRefId}/did-session-take-place`
  }
  return `/ics-feedback/${caseRefId}/did-attend`
}

const didAttendRedirectUrl = (data: DidAttendFormData, caseRefId: string): string => {
  if (data.didAttend === 'Yes') {
    return `/ics-feedback/${caseRefId}/why-did-the-session-not-happen`
  }
  return `/ics-feedback/${caseRefId}/how-they-tried-to-contact-the-person`
}

const restartFeedback = (req: Request, res: Response): boolean => {
  const caseRefId = req.params.caseRefId as string | undefined
  if (!caseRefId) {
    return false
  }
  const icsFeedback = req.session.icsFeedbackSubmission
  if (!icsFeedback || icsFeedback.caseReferenceId !== caseRefId) {
    delete req.session.icsFeedbackSubmission
    res.redirect(`/ics-feedback/${caseRefId}/attendance`)
    return true
  }
  return false
}

const getInitialContactSessionDetailsContent = (historical: boolean): (() => InitialContactSessionDetailsContent) => {
  return () => ({
    ...globalContent.referralDetails.id.page,
    ...(historical
      ? globalContent.referralDetails.id.changedIcsDetails.id
      : globalContent.referralDetails.id.icsViewOrChange),
  })
}

const buildHowSessionTookPlace = (
  formData: IcsFeedbackHowSessionTookPlaceFormData,
  plannedSessionMethod: SessionMethod,
): Partial<HowSessionTookPlace> => {
  if (formData.didSessionTakePlaceAsPlanned === 'yes') {
    if (plannedSessionMethod.type === 'IN_PERSON_PROBATION_OFFICE') {
      return { type: plannedSessionMethod.type, pdu: plannedSessionMethod.probationOfficeName }
    }

    if (plannedSessionMethod.type === 'IN_PERSON_OTHER_LOCATION') {
      return {
        type: plannedSessionMethod,
        addressLine1: plannedSessionMethod.addressLine1 || '',
        addressLine2: plannedSessionMethod.addressLine2 || '',
        townOrCity: plannedSessionMethod.townOrCity || '',
        county: plannedSessionMethod.county || '',
        postcode: plannedSessionMethod.postcode || '',
      }
    }
    return { type: plannedSessionMethod.type }
  }

  switch (formData.howSessionTookPlace) {
    case 'PHONE':
      return {
        type: 'PHONE',
        additionalDetails: formData.phoneCallReason,
      }
    case 'VIDEO':
      return {
        type: 'VIDEO',
        additionalDetails: formData.videoCallReason,
      }
    case 'IN_PERSON_PROBATION_OFFICE':
      return {
        type: 'IN_PERSON_PROBATION_OFFICE',
        pdu: formData.probationDeliveryUnit,
      }
    case 'IN_PERSON_OTHER_LOCATION':
      return {
        type: 'IN_PERSON_OTHER_LOCATION',
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        townOrCity: formData.townOrCity,
        county: formData.county,
        postcode: formData.postcode,
      }
    default:
      return {}
  }
}

const loadIcsFeedbackFromSession = (
  icsFeedback: IcsFeedbackHowSessionTookPlaceSession | undefined,
): IcsFeedbackHowSessionTookPlaceFormData => {
  if (!icsFeedback?.howSessionTookPlace) return {}
  const { type, additionalDetails, pdu, addressLine1, addressLine2, townOrCity, county, postcode } =
    icsFeedback.howSessionTookPlace
  switch (type) {
    case 'PHONE':
      return additionalDetails
        ? {
            phoneCall: 'no',
            howSessionTookPlace: 'PHONE',
            phoneCallReason: additionalDetails,
          }
        : { phoneCall: 'yes' }
    case 'VIDEO':
      return {
        phoneCall: 'no',
        howSessionTookPlace: type,
        videoCallReason: additionalDetails,
      }
    case 'IN_PERSON_PROBATION_OFFICE':
      return {
        phoneCall: 'no',
        howSessionTookPlace: type,
        probationDeliveryUnit: pdu,
      }
    case 'IN_PERSON_OTHER_LOCATION':
      return {
        phoneCall: 'no',
        howSessionTookPlace: type,
        addressLine1,
        addressLine2,
        townOrCity,
        county,
        postcode,
      }
    default:
      return {}
  }
}

const getPendingFormData = (req: Request) => {
  if (req.session.pending) {
    const formData = req.session.pending
    delete req.session.pending
    return formData
  }
  const { icsFeedbackSubmission } = req.session
  const storedHowSessionTookPlace = icsFeedbackSubmission?.record?.howSessionTookPlace as
    HowSessionTookPlace | undefined

  return loadIcsFeedbackFromSession(
    storedHowSessionTookPlace ? { howSessionTookPlace: storedHowSessionTookPlace } : undefined,
  )
}

const storePending = (req: Request) => {
  if (!req.session.pending) {
    req.session.pending = {}
  }
  req.session.pending = req.body as Record<string, string>
}

const icsAppointmentDetailsHref = (caseRefId: string): string =>
  `/referral/${caseRefId}/create-an-appointment/appointment-details?session=ICS`

const getFlashedFormValues = (req: Request): Record<string, string> | undefined => {
  const flashData = req.flash('value')
  return flashData.length > 0 ? JSON.parse(flashData[0]) : undefined
}

// After a validation error, show the date and start time exactly as they were typed. The draft in the
// session stores them as numbers (so a blank hour comes back as 0, and an invalid date as blank).
const withSubmittedDateAndTime = (
  formData: ScheduledIcsFormData | undefined,
  submitted: Record<string, string> | undefined,
): ScheduledIcsFormData | undefined => {
  if (!submitted) {
    return formData
  }
  return {
    ...formData,
    sessionDate: submitted.sessionDate ?? '',
    'sessionTime-hour': submitted['sessionTime-hour'] ?? '',
    'sessionTime-minute': submitted['sessionTime-minute'] ?? '',
    'sessionTime-meridiem': submitted['sessionTime-meridiem']?.toLowerCase() ?? '',
  }
}

const buildSessionMethodRequest = (
  appointmentSessionData: AppointmentSessionData,
  probationOfficeLocations: Array<{ id: number; name: string }>,
): SessionMethodRequest => {
  const { method } = appointmentSessionData
  const locationId = appointmentSessionData.probationOfficeLocationId
  const locationName = probationOfficeLocations.find(office => String(office.id) === String(locationId))?.name
  let detailValue = locationName || locationId || ''
  if (method === 'IN_PERSON_OTHER_LOCATION') {
    detailValue = appointmentSessionData.addressLines?.join(', ') || ''
  } else if (method === 'IN_PERSON_PRISON') {
    detailValue = appointmentSessionData.prisonCode || ''
  } else if (method === 'PHONE' || method === 'VIDEO') {
    detailValue = appointmentSessionData.reasonSessionNotInPerson || ''
  }

  const request = buildAppointmentSessionMethodRequest(method, detailValue)
  return method === 'IN_PERSON_OTHER_LOCATION' ? { ...request, ...appointmentSessionData.address } : request
}

const buildCreateAppointmentRequest = (
  appointmentSessionData: AppointmentSessionData,
  probationOfficeLocations: Array<{ id: number; name: string }>,
): CreateAppointmentRequest => {
  const appointmentType = parseAppointmentType(appointmentSessionData.appointmentType)
  return {
    appointmentType,
    date: toIsoDate(appointmentSessionData.date) || '',
    time: parseTime12Hr(appointmentSessionData.startTime),
    sessionMethodRequest: buildSessionMethodRequest(appointmentSessionData, probationOfficeLocations),
    sessionCommunication:
      appointmentType && !appointmentTypeRules[appointmentType].informed
        ? []
        : toApiInformedBy(appointmentSessionData.informedBy),
    meetAtTheGate:
      appointmentType && !appointmentTypeRules[appointmentType].meetAtTheGate
        ? undefined
        : appointmentSessionData.meetAtTheGate,
  }
}

const generateSuccessMessage = (
  appointmentType: string,
  appointmentDate: string,
  appointmentTime: AppointmentTimeResponse,
): { title: string; message: string } => {
  const appointmentTypeLabel = getAppointmentTypeLabel(appointmentType)

  return {
    title: `${appointmentTypeLabel} booked`,
    message: `${appointmentTypeLabel} booked for ${formatDate(new Date(appointmentDate), 'dd MMMM yyyy')} at ${formatTime12Hr(
      appointmentTime.hour,
      appointmentTime.minute,
      appointmentTime.amPm,
    )}`,
  }
}

class AppointmentController {
  private readonly resolver: ScheduledIcsFormDataResolver

  constructor(
    private readonly referralService: ReferralService,
    private readonly appointmentService: AppointmentService,
    private readonly referenceDataService: ReferenceDataService,
  ) {
    this.resolver = new ScheduledIcsFormDataResolver(this.appointmentService, new AppointmentValidator())
  }

  async checkIcs(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { caseRefId } = req.params as { caseRefId: string }
    const createAppointmentRequest = req.session?.createAppointmentRequest
    if (!createAppointmentRequest) {
      return res.redirect(icsAppointmentDetailsHref(caseRefId))
    }
    const referralInformation = await this.referralService.getReferralInformation(caseRefId, username)
    const additionalDetails: AdditionalInformation = {
      firstName: referralInformation.firstName,
      lastName: referralInformation.lastName,
      submitHref: `/referral/${caseRefId}/appointment/submit-ics`,
      scheduleIcsHref: this.getScheduleHref(caseRefId, createAppointmentRequest.appointmentType),
    }
    const presenter = new ConfirmIcsPresenter(createAppointmentRequest, additionalDetails)
    return presenter.renderPage(res)
  }

  async showAppointmentType(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { caseReference } = req.params as { caseReference: string }
    const [referralInformation, referenceData] = await Promise.all([
      this.referralService.getReferralInformation(caseReference, username),
      this.appointmentService.getCreateAppointmentReferenceData(caseReference, username),
    ])

    const flashedFormValues = getFlashedFormValues(req)
    const selectedAppointmentType =
      flashedFormValues?.appointmentType ?? req.session.appointmentSessionData?.appointmentType

    const presenter = new AppointmentTypePresenter(
      caseReference,
      referralInformation,
      referenceData.appointmentTypes,
      res.locals.errors,
      selectedAppointmentType,
    )

    return presenter.renderPage(res)
  }

  async showAppointmentCheckYourAnswers(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { caseReference } = req.params as { caseReference: string }
    const { appointmentSessionData } = req.session

    if (!appointmentSessionData) {
      return res.redirect(`/referral/${caseReference}/create-an-appointment/appointment-type`)
    }

    const [referralInformation, referenceData] = await Promise.all([
      this.referralService.getReferralInformation(caseReference, username),
      this.appointmentService.getCreateAppointmentReferenceData(caseReference, username),
    ])

    const presenter = new AppointmentCheckYourAnswersPresenter(
      caseReference,
      referralInformation.firstName,
      appointmentSessionData,
      referenceData.probationOfficeLocations,
      referenceData.appointmentTypes,
    )

    return presenter.renderPage(res)
  }

  submitAppointmentType(req: Request, res: Response): Promise<void> {
    const { caseReference } = req.params as { caseReference: string }

    return validateRequestBodyAgainstSchema(AppointmentTypeSchema, req, res, form => {
      req.session.appointmentSessionData = {
        ...req.session.appointmentSessionData,
        appointmentType: form.appointmentType,
      }

      return res.redirect(`/referral/${caseReference}/create-an-appointment/appointment-details`)
    })
  }

  private getScheduleHref(caseRefId: string, appointmentType?: string | null): string {
    const sessionType = parseAppointmentType(appointmentType)
    return sessionType
      ? `/referral/${caseRefId}/create-an-appointment/appointment-details`
      : icsAppointmentDetailsHref(caseRefId)
  }

  async showCreateAppointmentDetails(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const caseRefId = req.params.caseRefId as string
    const appointmentType = this.getRequestedAppointmentType(req)
    if (!appointmentType) {
      return res.redirect(`/referral/${caseRefId}/create-an-appointment/appointment-type`)
    }
    const [probationOffices, prisons, referralInformation] = await Promise.all([
      this.referenceDataService.getProbationOffices(),
      this.referenceDataService.getPrisons(),
      this.referralService.getReferralInformation(caseRefId, username),
    ])
    const submitted = getFlashedFormValues(req)
    const formData = withSubmittedDateAndTime(
      req.session.createAppointmentRequest?.appointmentType === appointmentType
        ? this.resolver.resolveFromSession(req)
        : undefined,
      submitted,
    )
    if (submitted && formData) {
      formData.sessionTakePlace = submitted.sessionTakePlace ?? ''
    }

    const validationErrors: ErrorMiddlewareErrors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      referralInformation.firstName,
    )
    res.locals.errors = validationErrors
    const presenter = new ScheduleIcsPresenter(
      caseRefId,
      probationOffices,
      prisons,
      referralInformation,
      formData,
      validationErrors,
      appointmentType,
    )
    return presenter.renderPage(res)
  }

  async createAppointmentDetails(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { caseRefId } = req.params as { caseRefId: string }
    const appointmentType = this.getRequestedAppointmentType(req)
    if (!appointmentType) {
      return res.redirect(`/referral/${caseRefId}/create-an-appointment/appointment-type`)
    }
    const { schema, prisons } = await this.prepareAppointmentRequest(req, username, caseRefId, appointmentType)

    return validateRequestBodyAgainstSchema(schema, req, res, () => {
      const method = req.body.sessionTakePlace
      const normalisedMethod = normaliseAppointmentMethod(method)
      const prisonCode = typeof req.body.prisonList === 'string' ? req.body.prisonList.trim() : ''
      const prison =
        normalisedMethod === 'IN_PERSON_PRISON' ? prisons.find(item => item.agencyId === prisonCode) : undefined
      if (normalisedMethod === 'IN_PERSON_PRISON' && !prison) {
        logger.error('Validated prison was not present in the reference data')
        throw new Error('Validated prison was not present in the reference data')
      }
      const meetAtTheGateValue = appointmentTypeRules[appointmentType].meetAtTheGate
        ? req.body.meetAtTheGate
        : undefined
      let reasonSessionNotInPerson: string | undefined
      let meetAtTheGate: boolean | undefined

      if (normalisedMethod === 'PHONE') {
        reasonSessionNotInPerson = req.body.ByPhone
      } else if (normalisedMethod === 'VIDEO') {
        reasonSessionNotInPerson = req.body.ByVideo
      }

      if (meetAtTheGateValue === 'yes') {
        meetAtTheGate = true
      } else if (meetAtTheGateValue === 'no') {
        meetAtTheGate = false
      }

      req.session.appointmentSessionData = {
        ...req.session.appointmentSessionData,
        appointmentType,
        date: req.body.sessionDate,
        startTime: formatTime12Hr(
          Number(req.body['sessionTime-hour']),
          req.body['sessionTime-minute'],
          req.body['sessionTime-meridiem'],
        ),
        method: normalisedMethod,
        probationOfficeLocationId:
          normalisedMethod === 'IN_PERSON_PROBATION_OFFICE' ? req.body.probationOfficeList : undefined,
        prisonCode: prison?.agencyId,
        prisonName: prison?.description,
        addressLines:
          normalisedMethod === 'IN_PERSON_OTHER_LOCATION'
            ? [
                req.body.addressLine1,
                req.body.addressLine2,
                req.body.addressTown,
                req.body.addressCounty,
                req.body.addressPostcode,
              ].filter(Boolean)
            : undefined,
        address:
          normalisedMethod === 'IN_PERSON_OTHER_LOCATION'
            ? {
                addressLine1: req.body.addressLine1,
                addressLine2: req.body.addressLine2,
                townOrCity: req.body.addressTown,
                county: req.body.addressCounty,
                postcode: req.body.addressPostcode,
              }
            : undefined,
        reasonSessionNotInPerson,
        meetAtTheGate,
        informedBy: req.session.createAppointmentRequest?.sessionCommunication,
      }

      return res.redirect(`/referral/${caseRefId}/create-an-appointment/check-your-answers`)
    })
  }
  


  async recordHowSessionTookPlace(req: Request, res: Response): Promise<void> {
    logger.info(`recordHowSessionTookPlace Request body: `, req.body)
    const { username } = res.locals.user
    const { caseRefId } = req.params as { caseRefId: string }
     const appointmentType = this.getRequestedAppointmentType(req)
     logger.info(`Recording how session took place for caseRefId: ${caseRefId}`)
     logger.info(`Appointment type: ${appointmentType}`) // ICS
    // if (!appointmentType) {
    //   return res.redirect(`/referral/${caseRefId}/create-an-appointment/appointment-type`)
    // }
    const { schema, prisons } = await this.prepareSessionTookPlaceRequest(req, username, caseRefId, appointmentType)
    logger.info(`Schema prepared: ${JSON.stringify(schema)}`)
    logger.info(`Prisons prepared: ${JSON.stringify(prisons)}`)
    logger.info('Preparing to validate request body against schema')

    return validateRequestBodyAgainstSchema(schema, req, res, () => {
      logger.info(`Validating request body against schema`)
      
      const method = req.body.sessionTakePlace
      logger.info(`Method: ${method}`)
      const normalisedMethod = normaliseAppointmentMethod(method)
      logger.info(`Normalised method: ${normalisedMethod}`)
      const prisonCode = typeof req.body.prisonList === 'string' ? req.body.prisonList.trim() : ''
      const prison =
        normalisedMethod === 'IN_PERSON_PRISON' ? prisons.find(item => item.agencyId === prisonCode) : undefined
      if (normalisedMethod === 'IN_PERSON_PRISON' && !prison) {
        logger.error('Validated prison was not present in the reference data')
        throw new Error('Validated prison was not present in the reference data')
      }
      // const meetAtTheGateValue = appointmentTypeRules[appointmentType].meetAtTheGate
      //   ? req.body.meetAtTheGate
      //   : undefined
      let reasonSessionNotInPerson: string | undefined
      // let meetAtTheGate: boolean | undefined

      if (normalisedMethod === 'PHONE') {
        reasonSessionNotInPerson = req.body.ByPhone
      } else if (normalisedMethod === 'VIDEO') {
        reasonSessionNotInPerson = req.body.ByVideo
      }

      // if (meetAtTheGateValue === 'yes') {
      //   meetAtTheGate = true
      // } else if (meetAtTheGateValue === 'no') {
      //   meetAtTheGate = false
      // }

      req.session.appointmentSessionData = {
        ...req.session.appointmentSessionData,
        appointmentType,
        date: req.body.sessionDate,
        startTime: formatTime12Hr(
          Number(req.body['sessionTime-hour']),
          req.body['sessionTime-minute'],
          req.body['sessionTime-meridiem'],
        ),
        method: normalisedMethod,
        probationOfficeLocationId:
          normalisedMethod === 'IN_PERSON_PROBATION_OFFICE' ? req.body.probationOfficeList : undefined,
        prisonCode: prison?.agencyId,
        prisonName: prison?.description,
        addressLines:
          normalisedMethod === 'IN_PERSON_OTHER_LOCATION'
            ? [
                req.body.addressLine1,
                req.body.addressLine2,
                req.body.addressTown,
                req.body.addressCounty,
                req.body.addressPostcode,
              ].filter(Boolean)
            : undefined,
        address:
          normalisedMethod === 'IN_PERSON_OTHER_LOCATION'
            ? {
                addressLine1: req.body.addressLine1,
                addressLine2: req.body.addressLine2,
                townOrCity: req.body.addressTown,
                county: req.body.addressCounty,
                postcode: req.body.addressPostcode,
              }
            : undefined,
        reasonSessionNotInPerson,
       // meetAtTheGate,
       // informedBy: req.session.createAppointmentRequest?.sessionCommunication,
      }

      return res.redirect(`/referral/${caseRefId}/create-an-appointment/check-your-answers`)
    })
  }

  private getRequestedAppointmentType(req: Request): SessionAppointmentType | undefined {
    return (
      parseAppointmentType(req.query.session) ??
      parseAppointmentType(req.session?.appointmentSessionData?.appointmentType) ??
      parseAppointmentType(req.session?.createAppointmentRequest?.appointmentType)
    )
  }

  async submitAppointment(req: Request, res: Response): Promise<void> {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const { appointmentSessionData } = req.session

    if (!appointmentSessionData) {
      return res.redirect(`/referral/${caseReference}/create-an-appointment/appointment-type`)
    }

    const referenceData = await this.appointmentService.getCreateAppointmentReferenceData(caseReference, username)
    const createAppointmentRequest = buildCreateAppointmentRequest(
      appointmentSessionData,
      referenceData.probationOfficeLocations,
    )

    const response = await this.appointmentService.submitAppointment(caseReference, createAppointmentRequest, username)
    delete req.session.appointmentSessionData

    if (
      response.appointmentType === 'ICS' &&
      this.isRetrospectiveAppointment(response.appointmentDate, response.appointmentTime)
    ) {
      req.session.retrospectiveBooking = {
        caseReference,
        appointmentIcsId: response.appointmentIcsId,
      }
      delete req.session.createAppointmentRequest
      delete req.session.icsFeedbackSubmission
      delete req.session.pending
      return res.redirect(`/ics-feedback/${caseReference}/attendance`)
    }

    req.session.createdAppointmentMessage = generateSuccessMessage(
      response.appointmentType,
      response.appointmentDate,
      response.appointmentTime,
    )

    return res.redirect(`/referral/${caseReference}/appointments`)
  }

  showScheduleIcs(req: Request, res: Response): void {
    const caseRefId = req.params.caseRefId as string
    return res.redirect(icsAppointmentDetailsHref(caseRefId))
  }

  async showRescheduleIcs(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const caseRefId = req.params.caseRefId as string
    const [probationOffices, prisons, referralInformation, resolvedFormData] = await Promise.all([
      this.referenceDataService.getProbationOffices(),
      this.referenceDataService.getPrisons(),
      this.referralService.getReferralInformation(caseRefId, username),
      this.resolver.resolve(req, res),
    ])
    const formData = withSubmittedDateAndTime(resolvedFormData, getFlashedFormValues(req))

    const validationErrors: ErrorMiddlewareErrors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      referralInformation.firstName,
    )
    res.locals.errors = validationErrors

    const presenter = new ScheduleIcsPresenter(
      caseRefId,
      probationOffices,
      prisons,
      referralInformation,
      formData,
      validationErrors,
      undefined,
      'icsChangeDetails',
    )
    return presenter.renderPage(res)
  }

  async scheduleIcs(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { caseRefId } = req.params as { caseRefId: string }
    const { schema, referralInformation } = await this.prepareAppointmentRequest(req, username, caseRefId)

    req.body.referralCrn = referralInformation.personIdentifier

    return validateRequestBodyAgainstSchema(schema, req, res, () =>
      res.redirect(`/referral/${caseRefId}/appointment/confirm-ics`),
    )
  }

  async rescheduleIcs(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { caseRefId } = req.params as { caseRefId: string }
    const { schema } = await this.prepareAppointmentRequest(req, username, caseRefId)

    return validateRequestBodyAgainstSchema(schema, req, res, () =>
      res.redirect(`/referral/${caseRefId}/ics-change-details/reason`),
    )
  }

  private async prepareAppointmentRequest(
    req: Request,
    username: string,
    caseRefId: string,
    appointmentType?: SessionAppointmentType,
  ): Promise<{
    schema: ZodType
    referralInformation: ReferralInformation
    prisons: Prison[]
  }> {
    const referralInformation = await this.referralService.getReferralInformation(caseRefId, username)
    const referralDate = parseISO(referralInformation.referralDate)
    const prisons =
      appointmentType && appointmentTypeRules[appointmentType].prison && req.body.sessionTakePlace === 'InPrison'
        ? await this.referenceDataService.getPrisons()
        : []
    const schema = appointmentType
      ? buildCreateAppointmentFormData(referralDate, appointmentType, prisons)
      : buildScheduleIcsAppointmentFormData(referralDate)
    const informedMethodArr: string[] =
      typeof req.body.informedMethods === 'string' ? [req.body.informedMethods] : req.body.informedMethods

    req.session.createAppointmentRequest = saveFormToSession({
      sessionDate: req.body.sessionDate,
      'sessionTime-hour': req.body['sessionTime-hour'],
      'sessionTime-minute': req.body['sessionTime-minute'],
      'sessionTime-meridiem': req.body['sessionTime-meridiem']?.toLowerCase(),
      sessionTakePlace: req.body.sessionTakePlace,
      ByPhone: req.body.ByPhone,
      ByVideo: req.body.ByVideo,
      probationOffice: req.body.probationOfficeList,
      prison: typeof req.body.prisonList === 'string' ? req.body.prisonList.trim() : undefined,
      addressLine1: req.body.addressLine1,
      addressLine2: req.body.addressLine2,
      addressTown: req.body.addressTown,
      addressCounty: req.body.addressCounty,
      addressPostcode: req.body.addressPostcode,
      informedMethods:
        !appointmentType || appointmentTypeRules[appointmentType].informed ? informedMethodArr : undefined,
      otherMethodOfContact:
        !appointmentType || appointmentTypeRules[appointmentType].informed ? req.body.otherMethodOfContact : undefined,
      meetAtTheGate:
        !appointmentType || appointmentTypeRules[appointmentType].meetAtTheGate ? req.body.meetAtTheGate : undefined,
      appointmentType,
    })

    return {
      schema,
      referralInformation,
      prisons,
    }
  }

  private async prepareSessionTookPlaceRequest(
    req: Request,
    username: string,
    caseRefId: string,
    appointmentType?: SessionAppointmentType,
  ): Promise<{
    schema: ZodType
    referralInformation: ReferralInformation
    prisons: Prison[]
  }> {
    const referralInformation = await this.referralService.getReferralInformation(caseRefId, username)
    const referralDate = parseISO(referralInformation.referralDate)
    const prisons =
      appointmentType && appointmentTypeRules[appointmentType].prison && req.body.sessionTakePlace === 'InPrison'
        ? await this.referenceDataService.getPrisons()
        : []
    const schema =// appointmentType
     // ? buildCreateAppointmentFormData(referralDate, appointmentType, prisons) : 
      buildHowSessionTookPlaceFormData()
      logger.info('Building how session took place form data')
    const informedMethodArr: string[] =
      typeof req.body.informedMethods === 'string' ? [req.body.informedMethods] : req.body.informedMethods

    req.session.createAppointmentRequest = saveFormToSession({
      sessionDate: req.body.sessionDate,
      'sessionTime-hour': req.body['sessionTime-hour'],
      'sessionTime-minute': req.body['sessionTime-minute'],
      'sessionTime-meridiem': req.body['sessionTime-meridiem']?.toLowerCase(),
      sessionTakePlace: req.body.sessionTakePlace,
      ByPhone: req.body.ByPhone,
      ByVideo: req.body.ByVideo,
      probationOffice: req.body.probationOfficeList,
      prison: typeof req.body.prisonList === 'string' ? req.body.prisonList.trim() : undefined,
      addressLine1: req.body.addressLine1,
      addressLine2: req.body.addressLine2,
      addressTown: req.body.addressTown,
      addressCounty: req.body.addressCounty,
      addressPostcode: req.body.addressPostcode,
      informedMethods:
        !appointmentType || appointmentTypeRules[appointmentType].informed ? informedMethodArr : undefined,
      otherMethodOfContact:
        !appointmentType || appointmentTypeRules[appointmentType].informed ? req.body.otherMethodOfContact : undefined,
      meetAtTheGate:
        !appointmentType || appointmentTypeRules[appointmentType].meetAtTheGate ? req.body.meetAtTheGate : undefined,
      appointmentType,
    })

    return {
      schema,
      referralInformation,
      prisons,
    }
  }

  viewOrChangeIcs(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    return this.appointmentService
      .getIcsViewOrChange(caseRefId.toString(), username)
      .then(
        data =>
          new InitialContactSessionDetailsPresenter(
            data,
            caseRefId,
            getInitialContactSessionDetailsContent(false),
            false,
          ),
      )
      .then(presenter => presenter.renderPage(res))
  }

  viewIcsDetails(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const icsId = req.params.icsId as string
    const { username } = res.locals.user
    return this.appointmentService
      .getIcsById(caseRefId.toString(), icsId, username)
      .then(
        data =>
          new InitialContactSessionDetailsPresenter(
            data,
            caseRefId,
            getInitialContactSessionDetailsContent(true),
            true,
          ),
      )
      .then(presenter => presenter.renderPage(res))
  }

  async didSessionTakePlace(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { username } = res.locals.user
    const [probationOffices, icsAppointment] = await Promise.all([
      this.referenceDataService.getProbationOffices(),
      this.appointmentService.getIcsFeedbackDidSessionTakePlace(caseRefId, username),
    ])
    const { sessionMethod } = icsAppointment
    const formData = getPendingFormData(req)
    const validationErrors = res.locals.errors
    const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
      caseRefId,
      sessionMethod,
      probationOffices,
      formData,
      validationErrors,
    )
    return presenter.renderPage(res)
  }

  async howSessionTookPlace(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const caseRefId = req.params.caseRefId as string;
    const appointmentType = 'ICS'
    if (!appointmentType) {
      return res.redirect(`/referral/${caseRefId}/create-an-appointment/appointment-type`)
    }
    const [probationOffices, prisons, referralInformation] = await Promise.all([
      this.referenceDataService.getProbationOffices(),
      this.referenceDataService.getPrisons(),
      this.referralService.getReferralInformation(caseRefId, username),
    ])
    const submitted = getFlashedFormValues(req)
    const formData = withSubmittedDateAndTime(
      req.session.createAppointmentRequest?.appointmentType === appointmentType
        ? this.resolver.resolveFromSession(req)
        : undefined,
      submitted,
    )
    if (submitted && formData) {
      formData.sessionTakePlace = submitted.sessionTakePlace ?? ''
    }

    const validationErrors: ErrorMiddlewareErrors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      referralInformation.firstName,
    )
    res.locals.errors = validationErrors

    const presenter = new HowSessionTookPlacePresenter(
      caseRefId,
      probationOffices,
      prisons,
      referralInformation,
      formData,
      validationErrors,
      appointmentType,
    )
    return presenter.renderPage(res)
  }

  async recordDidSessionTakePlace(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackDidSessionTakePlace(caseRefId, username)
    const { sessionMethod } = icsAppointment

    storePending(req)

    req.body.sessionMethodType = sessionMethod.type
    return validateRequestBodyAgainstSchema(IcsFeedbackFormSchema, req, res, () => {
      let { icsFeedbackSubmission } = req.session
      if (!icsFeedbackSubmission?.record) {
        icsFeedbackSubmission = {
          ...icsFeedbackSubmission,
          record: { didSessionHappen: true },
        }
      }
      icsFeedbackSubmission.record = {
        ...icsFeedbackSubmission.record,
        howSessionTookPlace: buildHowSessionTookPlace(
          req.body as IcsFeedbackHowSessionTookPlaceFormData,
          sessionMethod,
        ) as SessionMethodRequest,
      }
      req.session.icsFeedbackSubmission = icsFeedbackSubmission // Debug log to check the updated session data
      return res.redirect(`/ics-feedback/${caseRefId}/session-details`)
    })
  }

  async viewChangeSessionDetails(req: Request, res: Response): Promise<void> {
    const { referralId, icsId } = req.params as { referralId: string; icsId: string }
    const { username } = res.locals.user
    const appointmentIcsResponse = await this.appointmentService.getIcsById(referralId, icsId, username)
    const presenter = new ViewChangeSessionDetailsPresenter(appointmentIcsResponse, referralId, icsId)
    return presenter.renderPage(res)
  }

  async submitIcs(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { username } = res.locals.user
    const createAppointmentRequest = req.session?.createAppointmentRequest

    if (!createAppointmentRequest) {
      return res.redirect(icsAppointmentDetailsHref(caseRefId))
    }

    const response = await this.appointmentService.submitICS(
      caseRefId,
      {
        ...createAppointmentRequest,
        sessionCommunication: toApiInformedBy(createAppointmentRequest.sessionCommunication),
      },
      username,
    )

    delete req.session.createAppointmentRequest

    if (response.appointmentType !== 'ICS') {
      delete req.session.appointmentSessionData
      return res.redirect(`/referral/${caseRefId}/appointments`)
    }

    if (this.isRetrospectiveAppointment(response.appointmentDate, response.appointmentTime)) {
      return res.redirect(`/ics-feedback/${caseRefId}/attendance`)
    }

    this.setIcsSuccessfullyScheduledBanner(req, response, caseRefId)

    return res.redirect(`/progress/${caseRefId}`)
  }

  private isRetrospectiveAppointment(appointmentDate: string, appointmentTime: AppointmentTimeResponse): boolean {
    const minutes = appointmentTime.minute.toString().padStart(2, '0')

    const appointmentDateTime = parse(
      `${appointmentDate} ${appointmentTime.hour}:${minutes} ${appointmentTime.amPm.toUpperCase()}`,
      'yyyy-MM-dd h:mm a',
      new Date(),
    )

    return isBefore(appointmentDateTime, new Date())
  }

  async submitFeedback(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const { icsFeedbackSubmission } = req.session

    const { appointmentIcsId } = await this.appointmentService.getIcsFeedbackCheckAnswers(caseRefId, username)

    if (icsFeedbackSubmission && appointmentIcsId) {
      await this.appointmentService.submitIcsFeedback(caseRefId, appointmentIcsId, icsFeedbackSubmission, username)
      delete req.session.icsFeedbackSubmission
      const { retrospectiveBooking } = req.session
      if (
        retrospectiveBooking?.caseReference === caseRefId &&
        retrospectiveBooking.appointmentIcsId === appointmentIcsId
      ) {
        delete req.session.retrospectiveBooking
        req.session.createdAppointmentMessage = {
          title: 'Session feedback submitted',
          message: 'The ICS is now complete.',
        }
        res.redirect(`/referral/${caseRefId}/appointments`)
        return
      }
      if (retrospectiveBooking) {
        res.redirect(`/progress/${caseRefId}`)
        return
      }
      req.session.appointmentFeedbackMessage = { caseReference: caseRefId }
      res.redirect(`/referral/${caseRefId}/appointments`)
    }
  }

  async icsAppointmentAttendance(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params
    const { username } = res.locals.user

    const attendanceResponse = await this.appointmentService.getIcsFeedbackAttendance(caseRefId.toString(), username)
    const { list } = res.locals.errors
    const attendedItem = list.find(({ href }) => href === '#attended')
    if (attendedItem) {
      attendedItem.text = attendedItem.text.replace('{{ firstname }}', attendanceResponse.referralFirstName)
    }
    const record = req.session.icsFeedbackSubmission?.record || {}
    const presenter = new RecordSessionAttendancePresenter(caseRefId.toString(), attendanceResponse, record)
    presenter.renderPage(res)
  }

  recordIcsAppointmentAttendance(req: Request, res: Response): Promise<void> {
    return validateRequestBodyAgainstSchema(RecordSessionAttendanceFormDataSchema, req, res, data => {
      if (data) {
        const { caseRefId } = req.params
        req.session.icsFeedbackSubmission = {
          caseReferenceId: caseRefId.toString(),
          record: {
            didSessionHappen: data.happened === 'Yes',
            ...(data.happened === 'Yes' && { didPersonAttend: true }),
          },
        }
        res.redirect(recordAttendanceRedirectUrl(data, caseRefId.toString()))
      }
    })
  }

  private hasSessionNotHappened(req: Request): boolean {
    const submission = req.session.icsFeedbackSubmission
    return submission?.caseReferenceId === req.params.caseRefId && submission?.record?.didSessionHappen === false
  }

  async getDidAttend(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user

    if (!this.hasSessionNotHappened(req)) {
      res.redirect(`/ics-feedback/${caseRefId}/attendance`)
      return
    }

    const record = req.session.icsFeedbackSubmission?.record || {}
    const attendanceResponse = await this.appointmentService.getIcsFeedbackAttendance(caseRefId.toString(), username)

    const presenter = new DidAttendPresenter(caseRefId, attendanceResponse, record)
    presenter.renderPage(res)
  }

  async recordDidAttend(req: Request, res: Response): Promise<void> {
    if (!this.hasSessionNotHappened(req)) {
      return res.redirect(`/ics-feedback/${req.params.caseRefId}/attendance`)
    }

    return validateRequestBodyAgainstSchema(DidAttendFormDataSchema, req, res, data => {
      if (data) {
        const { caseRefId } = req.params
        req.session.icsFeedbackSubmission = {
          caseReferenceId: caseRefId.toString(),
          record: {
            ...req.session.icsFeedbackSubmission?.record,
            didPersonAttend: data.didAttend === 'Yes',
          },
        }
        res.redirect(didAttendRedirectUrl(data, caseRefId.toString()))
      }
    })
  }

  async getSessionFeedback(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackSessionFeedback(caseRefId, username)

    if (!icsAppointment) {
      req.flash('error', 'Appointment not found.')
      res.redirect(`/ics-feedback/${caseRefId}/session-feedback`)
      return
    }

    const { icsFeedbackSubmission } = req.session
    res.locals.errors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      icsAppointment.referralFirstName,
    )

    const presenter = new SessionFeedbackPresenter(
      caseRefId.toString(),
      icsFeedbackSubmission,
      icsAppointment.referralFirstName,
    )
    presenter.renderPage(res)
  }

  async submitSessionFeedback(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackSessionFeedback(caseRefId, username)

    if (!icsAppointment) {
      req.flash('error', 'Appointment not found.')
      res.redirect(`/ics-feedback/${caseRefId}/session-feedback`)
      return
    }

    const { icsFeedbackSubmission } = req.session

    if (!icsFeedbackSubmission || !icsFeedbackSubmission.record) {
      res.redirect(`/progress/${caseRefId}`)
      return
    }

    const savedIcsFeedbackSubmission = {
      ...icsFeedbackSubmission,
      sessionFeedback: {
        whatHappened: req.body.whatDidYouDo || '',
        behaviour: req.body.behaviour || '',
        strengthsIdentified: req.body.strengthsIdentified || '',
      },
      caseReferenceId: caseRefId,
    }

    req.session.icsFeedbackSubmission = savedIcsFeedbackSubmission

    const { feedbackForm } = globalContent.icsFeedback.id.sessionFeedback
    validateRequestBodyAgainstSchema(SessionFeedbackFormDataSchemaBuilder(feedbackForm), req, res, () => {
      res.redirect(`/ics-feedback/${caseRefId}/issues-or-concerns`)
    })
  }

  async getIssuesOrConcerns(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackIssuesOrConcerns(caseRefId, username)

    if (!icsAppointment) {
      logger.info(`Appointment for Case '${caseRefId}' not found for user '${username}'`)
      req.flash('error', 'Appointment not found.')
      res.redirect(`/ics-feedback/${caseRefId}/issues-or-concerns`)
      return
    }

    const { icsFeedbackSubmission } = req.session
    res.locals.errors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      icsAppointment.referralFirstName,
    )

    const form = res.locals.errors.list.length ? getFlashedFormValues(req) : undefined
    const notificationChoice = form?.notifyProbationPractitioner
    const issuesAndConcerns = form
      ? {
          identified: typeof form.issuesOrConcerns === 'string' ? form.issuesOrConcerns : '',
          notifyProbationPractitioner:
            notificationChoice === 'Yes' || notificationChoice === 'No' ? notificationChoice === 'Yes' : undefined,
        }
      : icsFeedbackSubmission?.issuesAndConcerns

    const presenter = new IssuesOrConcernsPresenter(
      caseRefId,
      icsAppointment.referralFirstName,
      issuesAndConcerns,
      res.locals.errors,
    )
    presenter.renderPage(res)
  }

  submitIssuesOrConcerns(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    return validateRequestBody(IssuesOrConcernsFormDataSchema.safeParse, req, res, async form => {
      const { icsFeedbackSubmission } = req.session
      if (!icsFeedbackSubmission?.record) {
        logger.warn(`Appointment for Case '${caseRefId}' not found in session`)
        res.redirect(`/progress/${caseRefId}`)
        return
      }

      const icsAppointment = await this.appointmentService.getIcsFeedbackIssuesOrConcerns(caseRefId, username)
      if (!icsAppointment) {
        logger.info(`Appointment for Case '${caseRefId}' not found for user '${username}'`)
        req.flash('error', 'Appointment not found.')
        res.redirect(`/ics-feedback/${caseRefId}/issues-or-concerns`)
        return
      }

      req.session.icsFeedbackSubmission = {
        ...icsFeedbackSubmission,
        issuesAndConcerns: {
          identified: form.issuesOrConcerns,
          notifyProbationPractitioner: form.notifyProbationPractitioner === 'Yes',
        },
        caseReferenceId: caseRefId,
      }
      res.redirect(`/ics-feedback/${caseRefId}/identified-additional-needs`)
    })
  }

  async getIdentifiedAdditionalNeeds(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackIdentifiedAdditionalNeeds(caseRefId, username)

    if (!icsAppointment) {
      logger.info(`Appointment for Case '${caseRefId}' not found for user '${username}'`)
      req.flash('error', 'Appointment not found.')
      res.redirect(`/ics-feedback/${caseRefId}/identified-additional-supprt-needs`)
      return
    }
    res.locals.errors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      icsAppointment.referralFirstName,
    )

    const { icsFeedbackSubmission } = req.session
    res.locals.errors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstName }}',
      icsAppointment.referralFirstName,
    )
    let identifiedAdditionalNeeds

    if (icsFeedbackSubmission?.newlyIdentifiedAdditionalSupportNeeds !== undefined) {
      const newlySupportNeeds = icsFeedbackSubmission?.newlyIdentifiedAdditionalSupportNeeds
      identifiedAdditionalNeeds =
        newlySupportNeeds != null
          ? {
              didYouIdentify: true,
              identifyDetails: newlySupportNeeds,
            }
          : {
              didYouIdentify: false,
            }
    } else {
      identifiedAdditionalNeeds = null
    }

    const existingSupportNeeedsData = await this.appointmentService.getExistingSupportNeeds(
      caseRefId.toString(),
      username,
    )

    const validationErrors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      icsAppointment.referralFirstName,
    )
    res.locals.errors = validationErrors

    const presenter = new IdentifiedAdditionalNeedsPresenter(
      caseRefId,
      icsAppointment.referralFirstName,
      existingSupportNeeedsData,
      identifiedAdditionalNeeds,
      validationErrors,
    )
    presenter.renderPage(res)
  }

  async submitIdentifiedAdditionalNeeds(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackIdentifiedAdditionalNeeds(caseRefId, username)

    if (!icsAppointment) {
      logger.info(`Appointment for Case '${caseRefId}' not found for user '${username}'`)
      req.flash('error', 'Appointment not found.')
      res.redirect(`/ics-feedback/${caseRefId}/identified-additional-needs`)
      return
    }

    const { icsFeedbackSubmission } = req.session
    if (!icsFeedbackSubmission?.record) {
      logger.warn(`Appointment for Case '${caseRefId}' not found in session`)
      res.redirect(`/progress/${caseRefId}`)
      return
    }
    icsFeedbackSubmission.newlyIdentifiedAdditionalSupportNeeds =
      req.body.didYouIdentify === 'Yes' ? req.body.identifyDetails : null

    req.session.icsFeedbackSubmission = icsFeedbackSubmission

    validateRequestBodyAgainstSchema(IdentifiedAdditionalNeedsFormDataSchema, req, res, () => {
      res.redirect(`/ics-feedback/${caseRefId}/next-steps`)
    })
  }

  async getNextSteps(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackNextSteps(caseRefId, username)

    if (!icsAppointment) {
      logger.info(`Appointment for Case '${caseRefId}' not found for user '${username}'`)
      req.flash('error', 'Appointment not found.')
      res.redirect(`/ics-feedback/${caseRefId}/next-steps`)
      return
    }

    const { icsFeedbackSubmission } = req.session
    res.locals.errors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      icsAppointment.referralFirstName,
    )

    const presenter = new NextStepsPresenter(
      caseRefId.toString(),
      icsAppointment.referralFirstName,
      icsFeedbackSubmission?.nextSteps,
      res.locals.errors,
    )
    presenter.renderPage(res)
  }

  async submitNextSteps(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const icsAppointment = await this.appointmentService.getIcsFeedbackNextSteps(caseRefId, username)

    if (!icsAppointment) {
      logger.info(`Appointment for Case '${caseRefId}' not found for user '${username}'`)
      req.flash('error', 'Appointment not found.')
      res.redirect(`/ics-feedback/${caseRefId}/next-steps`)
      return
    }

    const { icsFeedbackSubmission } = req.session
    if (!icsFeedbackSubmission?.record) {
      logger.warn(`Appointment for Case '${caseRefId}' not found in session`)
      res.redirect(`/progress/${caseRefId}`)
      return
    }

    req.session.icsFeedbackSubmission = {
      ...icsFeedbackSubmission,
      nextSteps: {
        plannedForNextSession: req.body.plannedForNextSession,
        actionsBeforeNextSession: req.body.actionsBeforeNextSession,
      },
      caseReferenceId: caseRefId,
    } as IcsFeedbackSubmission & { caseReferenceId: string }

    validateRequestBodyAgainstSchema(NextStepsFormDataSchema, req, res, () => {
      res.redirect(`/ics-feedback/${caseRefId}/check-answers`)
    })
  }

  async checkIcsFeedback(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const { icsFeedbackSubmission } = req.session
    const appointmentData = await this.appointmentService.getIcsFeedbackCheckAnswers(caseRefId, username)

    if (icsFeedbackSubmission && caseRefId === icsFeedbackSubmission.caseReferenceId) {
      const presenter = new IcsFeedbackCheckYourAnswersPresenter(
        icsFeedbackSubmission,
        caseRefId,
        appointmentData.referralFirstName,
      )
      presenter.renderPage(res)
    } else {
      res.redirect(`/progress/${caseRefId}`)
    }
  }

  private setReferralProgressBanner(req: Request, id: string, heading: string, body?: string): void {
    req.session.referralProgressBanner = {
      caseReference: id,
      heading,
      ...(body && { body }),
    } as ReferralProgressBannerContent
  }

  private setIcsSuccessfullyScheduledBanner(req: Request, response: AppointmentIcsResponse, id: string): void {
    const date = format(response.appointmentDate, 'd MMMM yyyy')
    const time = timeFormat(response.appointmentTime)

    this.setReferralProgressBanner(req, id, 'ICS scheduled', `The ICS has been scheduled for ${date} at ${time}`)
  }

  async sessionDetails(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { username } = res.locals.user
    const { icsFeedbackSubmission } = req.session
    const sessionDetails = icsFeedbackSubmission ? icsFeedbackSubmission.sessionDetails : null
    const appointmentData = await this.appointmentService.getIcsFeedbackSessionDetails(caseRefId.toString(), username)

    const validationErrors = formatDynamicErrorMessages(
      res.locals.errors,
      '{{ firstname }}',
      appointmentData.referralFirstName,
    )
    res.locals.errors = validationErrors

    const presenter = new RecordSessionDetailsPresenter(
      caseRefId,
      {
        referralFirstName: appointmentData.referralFirstName,
        appointmentDate: appointmentData.date,
        appointmentTime: appointmentData.time,
      },
      sessionDetails,
      validationErrors,
    )
    return presenter.renderPage(res)
  }

  recordSessionDetails(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { icsFeedbackSubmission } = req.session
    if (!icsFeedbackSubmission) {
      res.redirect(`/progress/${caseRefId}`)
      return
    }
    icsFeedbackSubmission.sessionDetails = {
      wasPersonLate: req.body.wasPersonLate ? req.body.wasPersonLate === 'Yes' : null,
      lateReason: req.body.lateReason,
      duration: {
        hours: req.body['sessionDuration-hours'],
        minutes: req.body['sessionDuration-minutes'],
      },
    }
    req.session.icsFeedbackSubmission = icsFeedbackSubmission
    validateRequestBodyAgainstSchema(RecordSessionDetailsFormDataSchema, req, res, () => {
      res.redirect(`/ics-feedback/${caseRefId}/session-feedback`)
    })
  }

  async howTheyTriedToContactThePerson(req: Request, res: Response): Promise<void> {
    if (restartFeedback(req, res)) {
      return
    }
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    const { referralFirstName } = await this.appointmentService.getIcsFeedbackHowTheyTriedToContactThePerson(
      caseRefId.toString(),
      username,
    )
    const savedAnswers = req.session.icsFeedbackSubmission.record
    const formData = getFlashedFormValues(req) ?? {
      howTheyTriedToContactThePerson: savedAnswers.howTheyTriedToContactThePerson ?? '',
      reasonsTheyDidNotAttend: savedAnswers.reasonsTheyDidNotAttend ?? '',
    }
    const presenter = new HowTheyTriedToContactThePersonPresenter(caseRefId, referralFirstName, formData)
    presenter.renderPage(res)
  }

  async recordHowTheyTriedToContactThePerson(req: Request, res: Response): Promise<void> {
    const caseRefId = req.params.caseRefId as string
    const { username } = res.locals.user
    await this.appointmentService.getIcsFeedbackHowTheyTriedToContactThePerson(caseRefId.toString(), username)

    await validateRequestBodyAgainstSchema(
      icsFeedbackHowTheyTriedToContactThePersonFormDataSchema(),
      req,
      res,
      ({ howTheyTriedToContactThePerson, reasonsTheyDidNotAttend }) => {
        const { icsFeedbackSubmission } = req.session
        const { record } = icsFeedbackSubmission || {}
        const newRecord = {
          ...record,
          howTheyTriedToContactThePerson,
          reasonsTheyDidNotAttend,
        }
        const newFeedback = { ...icsFeedbackSubmission, record: newRecord }

        req.session.icsFeedbackSubmission = newFeedback

        res.redirect(`/ics-feedback/${caseRefId}/check-answers`)
      },
    )
  }

  async whyDidSessionNotHappen(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { username } = res.locals.user
    const validationErrors: ErrorMiddlewareErrors = res.locals.errors
    const icsFeedbackSubmission = req.session?.icsFeedbackSubmission
    const sessionDetails = icsFeedbackSubmission ? icsFeedbackSubmission.record?.sessionNotHappenReason : null
    const appointmentData = await this.appointmentService.getIcsFeedbackWhyDidSessionNotHappen(
      caseRefId.toString(),
      username,
    )
    const presenter = new WhyDidSessionNotHappenPresenter(
      caseRefId,
      appointmentData.referralFirstName,
      sessionDetails,
      validationErrors,
    )
    return presenter.renderPage(res)
  }

  recordWhySessionDidNotHappen(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const icsFeedbackSubmission = req.session?.icsFeedbackSubmission
    if (!icsFeedbackSubmission) {
      res.redirect(`/progress/${caseRefId}`)
      return
    }
    const details: string =
      (req.body.whyDidSessionNotHappen === 'SERVICE_PROVIDER_ISSUE' && req.body.serviceProviderIssueDetails) ||
      (req.body.whyDidSessionNotHappen === 'REFERRAL_COULD_NOT_TAKE_PART' &&
        req.body.referralCouldNotTakePartDetails) ||
      (req.body.whyDidSessionNotHappen === 'REFERRAL_DID_NOT_COMPLY' && req.body.referralDidNotComplyDetails) ||
      undefined
    icsFeedbackSubmission.record.sessionNotHappenReason = {
      reason: req.body.whyDidSessionNotHappen,
      details,
    }
    validateRequestBodyAgainstSchema(WhyDidSessionNotHappenFormDataSchema, req, res, () => {
      res.redirect(`/ics-feedback/${caseRefId}/check-answers`)
    })
  }

  async changeIcsDetailsReason(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { username } = res.locals.user
    const { ChangeAppointmentDetails } = req.session
    const validationErrors: ErrorMiddlewareErrors = res.locals.errors
    const appointmentData = await this.appointmentService.getIcsChangeReason(caseRefId.toString(), username)
    const presenter = new ChangeIcsDetailsReasonPresenter(
      caseRefId,
      appointmentData.fullName,
      ChangeAppointmentDetails,
      validationErrors,
    )
    presenter.renderPage(res)
  }

  recordChangeIcsDetailsReason(req: Request, res: Response): void {
    const { caseRefId } = req.params as { caseRefId: string }
    req.session.ChangeAppointmentDetails = {
      changeRequestedBy: getChangeRequesterType(req.body.requestedBy),
      reasonForChange: req.body.reasonForChange,
    }
    validateRequestBodyAgainstSchema(ChangeIcsDetailsReasonSchema, req, res, () => {
      return res.redirect(`/referral/${caseRefId}/ics-change-details/check-answers`)
    })
  }

  async changeIcsDetailsCYA(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { caseRefId } = req.params as { caseRefId: string }
    const createAppointmentRequest = req.session?.createAppointmentRequest
    const ChangeAppointmentDetails = req.session?.ChangeAppointmentDetails

    if (!createAppointmentRequest) {
      return res.redirect(`/referral/${caseRefId}/ics-change-details`)
    }
    if (!ChangeAppointmentDetails) {
      return res.redirect(`/referral/${caseRefId}/ics-change-details/reason`)
    }

    const referralInformation = await this.referralService.getReferralInformation(caseRefId, username)
    const additionalDetails: AdditionalInformation = {
      firstName: referralInformation.firstName,
      lastName: referralInformation.lastName,
      submitHref: `/referral/${caseRefId}/ics-change-details/submit-ics`,
      scheduleIcsHref: `/referral/${caseRefId}/ics-change-details`,
      changeReasonHref: `/referral/${caseRefId}/ics-change-details/reason`,
    }
    const presenter = new ConfirmIcsPresenter(createAppointmentRequest, additionalDetails, ChangeAppointmentDetails)
    return presenter.renderPage(res)
  }

  async submitChangeIcsDetails(req: Request, res: Response): Promise<void> {
    const { caseRefId } = req.params as { caseRefId: string }
    const { username } = res.locals.user
    const { createAppointmentRequest, ChangeAppointmentDetails } = req.session

    if (!createAppointmentRequest || !ChangeAppointmentDetails) {
      return res.redirect(`/referral/${caseRefId}/ics-change-details`)
    }

    const response = await this.appointmentService.submitRescheduleICS(
      caseRefId,
      {
        ...createAppointmentRequest,
        sessionCommunication: toApiInformedBy(createAppointmentRequest.sessionCommunication),
      },
      ChangeAppointmentDetails,
      username,
    )

    delete req.session.createAppointmentRequest
    delete req.session.ChangeAppointmentDetails

    if (this.isRetrospectiveAppointment(response.appointmentDate, response.appointmentTime)) {
      return res.redirect(`/ics-feedback/${caseRefId}/attendance`)
    }

    this.setReferralProgressBanner(req, caseRefId, 'The ICS details have been changed')

    return res.redirect(`/progress/${caseRefId}`)
  }
}

export default AppointmentController

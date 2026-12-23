import { Request, Response } from 'express'
import {
  AppointmentIcsResponse,
  ChangeAppointmentDetails,
  CreateAppointmentReferenceDataBffDto,
  CreateAppointmentRequest,
} from '@community-support-api'
import { randomUUID } from 'crypto'
import AppointmentController from './appointmentController'
import DidAttendPresenter from './did-attend/DidAttendPresenter'
import ConfirmIcsPresenter, { type AdditionalInformation } from './confirm-ics/confirmIcsPresenter'
import ScheduleIcsPresenter from './schedule-ics/scheduleIcsPresenter'
import { saveFormToSession } from './schedule-ics/ScheduledIcsFormDataResolver'
import IcsFeedbackHowSessionTookPlacePresenter from './ics-feedback/icsFeedbackHowSessionTookPlacePresenter'
import AppointmentTypePresenter from './create-an-appointment/appointment-type/AppointmentTypePresenter'
import AppointmentCheckYourAnswersPresenter from './create-an-appointment/check-your-answers/AppointmentCheckYourAnswersPresenter'
import ConfirmIcsContentFactory from '../testutils/factories/ConfirmIcsContent'
import AppointmentTypeContentFactory from '../testutils/factories/AppointmentTypeContent'
import AppointmentCheckYourAnswersContentFactory from '../testutils/factories/AppointmentCheckYourAnswersContent'
import ReferralService from '../services/referralService'
import AppointmentService from '../services/AppointmentService'
import CommunitySupportApiClient from '../data/communitySupportApiClient'
import ScheduleIcsContentFactory from '../testutils/factories/ScheduleIcsContent'
import IcsFeedbackContentFactory from '../testutils/factories/IcsFeedbackContent'
import IcsFeedbackCheckContentFactory from '../testutils/factories/IcsFeedbackCheckContent'
import ReferenceDataService from '../services/referenceDataService'
import { prisonsData, probationOfficesData } from '../../integration_tests/mockData/referenceData'
import { referralInformationInCommunity } from '../../integration_tests/mockData/referralInformationData'
import ViewChangeSessionDetailsPresenter from './view-change-session-details/ViewChangeSessionDetailsPresenter'
import IcsFeedbackCheckYourAnswersPresenter from './check-ics-feedback/icsFeedbackCheckYourAnswersPresenter'
import { ChangeRequesterType } from './change-ics-details-reason/ChangeAppointmentDetails'
import ChangeIcsDetailsReasonPresenter from './change-ics-details-reason/ChangeIcsDetailsReasonPresenter'
import { parseTime12Hr } from '../utils/timeFormat'
import HowTheyTriedToContactThePersonPresenter from './howTheyTriedToContactThePerson/howTheyTriedToContactThePersonPresenter'
import HowSessionTookPlacePresenter from './howSessionTookPlace/howSessionTookPlacePresenter'

jest.mock('./confirm-ics/confirmIcsPresenter')
jest.mock('../services/AppointmentService')
jest.mock('./schedule-ics/scheduleIcsPresenter')
jest.mock('./ics-feedback/icsFeedbackHowSessionTookPlacePresenter')
jest.mock('./create-an-appointment/appointment-type/AppointmentTypePresenter')
jest.mock('./create-an-appointment/check-your-answers/AppointmentCheckYourAnswersPresenter')
jest.mock('../services/referralService')
jest.mock('../services/referenceDataService')
jest.mock('./view-change-session-details/ViewChangeSessionDetailsPresenter')
jest.mock('./check-ics-feedback/icsFeedbackCheckYourAnswersPresenter')
jest.mock('./change-ics-details-reason/ChangeIcsDetailsReasonPresenter')
jest.mock('./howTheyTriedToContactThePerson/howTheyTriedToContactThePersonPresenter')
jest.mock('./howSessionTookPlace/howSessionTookPlacePresenter')

describe('AppointmentController', () => {
  let appointmentService: AppointmentService
  let appointmentController: AppointmentController
  let req: Request
  let res: Response
  let scheduleIcsCommunityReq: Request
  let scheduleIcsRes: Response
  let referralService: jest.Mocked<ReferralService>
  let referenceDataService: jest.Mocked<ReferenceDataService>

  const mockIcsId = randomUUID()
  const referralId = randomUUID()
  const caseRefId = 'AB1234CD'

  describe('changeIcsDetailsReason', () => {
    it('uses the reason BFF full name and preserves session values and validation errors', async () => {
      const errors = {
        list: [{ href: '#reasonForChange', text: 'Enter the reason for this change' }],
        messages: { reasonForChange: { text: 'Enter the reason for this change' } },
      }
      jest.mocked(appointmentService.getIcsChangeReason).mockResolvedValue({ fullName: 'John Smith' })
      req.session.ChangeAppointmentDetails = mockChangeAppointmentDetails
      res.locals.errors = errors

      await appointmentController.changeIcsDetailsReason(req, res)

      expect(appointmentService.getIcsChangeReason).toHaveBeenCalledWith(caseRefId, 'user1')
      expect(ChangeIcsDetailsReasonPresenter).toHaveBeenCalledWith(
        caseRefId,
        'John Smith',
        mockChangeAppointmentDetails,
        errors,
      )
      expect(ChangeIcsDetailsReasonPresenter.prototype.renderPage).toHaveBeenCalledWith(res)
    })
  })

  const mockCreateAppointmentRequest: CreateAppointmentRequest = {
    date: '2026-03-27',
    time: { hour: 1, minute: 0, amPm: 'pm' },
    sessionMethodRequest: { type: 'PHONE', additionalDetails: 'Lorem ipsum dolor sit amet.' },
    sessionCommunication: ['Phone call'],
  }

  const mockChangeAppointmentDetails: ChangeAppointmentDetails = {
    changeRequestedBy: ChangeRequesterType.DELIVERY_PARTNER,
    reasonForChange: 'There were technical issues',
  }

  const mockAdditionalDetails: AdditionalInformation = {
    firstName: 'John',
    lastName: 'Doe',
    submitHref: `/referral/${caseRefId}/appointment/submit-ics`,
    scheduleIcsHref: `/referral/${caseRefId}/create-an-appointment/appointment-details?session=ICS`,
  }

  const mockAppointmentIcsResponse: AppointmentIcsResponse = {
    appointmentIcsId: mockIcsId,
    appointmentId: randomUUID(),
    referralId,
    caseReference: caseRefId,
    appointmentType: 'ICS',
    appointmentDate: '2026-03-27',
    appointmentTime: { hour: 1, minute: 0, amPm: 'pm' },
    appointmentStatus: 'SCHEDULED',
    sessionMethod: {
      appointmentCategory: 'VIRTUAL',
      type: 'PHONE',
      whyNotInPersonReason: 'Lorem ipsum dolor sit amet.',
    },
    sessionCommunications: ['Phone'],
    referralFirstName: 'John',
    referralLastName: 'Doe',
    createdAt: '2026-03-01T10:00:00Z',
  }

  const mockReferralInformationInCommunity = referralInformationInCommunity
  const mockCreateAppointmentReferenceData: CreateAppointmentReferenceDataBffDto = {
    appointmentTypes: [
      { name: 'Contact session', value: 'CONTACT_SESSION' },
      { name: 'Pre-release session', value: 'PRE_RELEASE_SESSION' },
      { name: 'Post-release session', value: 'POST_RELEASE_SESSION' },
      { name: 'Handover session', value: 'HANDOVER_SESSION' },
    ],
    probationOfficeLocations: [],
  }

  beforeEach(() => {
    referralService = {
      getReferralInformation: jest.fn(),
    } as unknown as jest.Mocked<ReferralService>
    referenceDataService = {
      getProbationOffices: jest.fn().mockResolvedValue([]),
      getPrisons: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<ReferenceDataService>
    ;(ReferenceDataService as jest.MockedClass<typeof ReferenceDataService>).mockImplementation(
      () => referenceDataService,
    )

    referenceDataService.getProbationOffices.mockResolvedValue(probationOfficesData)
    referenceDataService.getPrisons.mockResolvedValue(prisonsData)
    const communitySupportApiClient = {} as unknown as CommunitySupportApiClient
    appointmentService = new AppointmentService(communitySupportApiClient)
    appointmentController = new AppointmentController(referralService, appointmentService, referenceDataService)

    ConfirmIcsPresenter.prototype.renderPage = jest.fn()
    ViewChangeSessionDetailsPresenter.prototype.renderPage = jest.fn()
    AppointmentCheckYourAnswersPresenter.prototype.renderPage = jest.fn()

    req = {
      params: { caseRefId },
      session: { createAppointmentRequest: null, icsFeedbackSubmission: null },
      flash: jest.fn().mockReturnValue([]),
    } as unknown as Request

    res = {
      locals: { user: { username: 'user1' }, content: ConfirmIcsContentFactory.build() },
      render: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response

    ScheduleIcsPresenter.prototype.renderPage = jest.fn()
    AppointmentTypePresenter.prototype.renderPage = jest.fn()

    scheduleIcsCommunityReq = {
      params: {
        caseRefId,
        probationOfficesData,
        prisonsData,
        mockReferralInformationInCommunity,
        formData: {},
      },
      session: { createAppointmentRequest: null },
      flash: jest.fn().mockReturnValue([]),
    } as unknown as Request

    scheduleIcsRes = {
      locals: { user: { username: 'user1' }, content: ScheduleIcsContentFactory.build() },
      render: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response
  })

  describe('checkIcs', () => {
    it('should redirect to the ICS appointment details page when createAppointmentRequest is not in session', async () => {
      referralService.getReferralInformation.mockResolvedValue(mockReferralInformationInCommunity)
      await appointmentController.checkIcs(req, res)
      expect(res.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/appointment-details?session=ICS`,
      )
    })

    it('should create presenter with createAppointmentRequest from session and render page', async () => {
      referralService.getReferralInformation.mockResolvedValue(mockReferralInformationInCommunity)
      req.session.createAppointmentRequest = mockCreateAppointmentRequest

      await appointmentController.checkIcs(req, res)

      expect(ConfirmIcsPresenter).toHaveBeenCalledWith(mockCreateAppointmentRequest, mockAdditionalDetails)
      expect(ConfirmIcsPresenter.prototype.renderPage).toHaveBeenCalledWith(res)
    })
  })

  describe('showAppointmentType', () => {
    it('should load appointment types from the BFF and render the presenter', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {},
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request
      res = {
        locals: { user: { username: 'user1' }, content: AppointmentTypeContentFactory.build(), errors: undefined },
        render: jest.fn(),
        redirect: jest.fn(),
      } as unknown as Response

      referralService.getReferralInformation.mockResolvedValue(mockReferralInformationInCommunity)
      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockCreateAppointmentReferenceData as never)

      await appointmentController.showAppointmentType(req, res)

      expect(appointmentService.getCreateAppointmentReferenceData).toHaveBeenCalledWith(caseRefId, 'user1')
      expect(AppointmentTypePresenter).toHaveBeenCalledWith(
        caseRefId,
        mockReferralInformationInCommunity,
        mockCreateAppointmentReferenceData.appointmentTypes,
        undefined,
        undefined,
      )
      expect(AppointmentTypePresenter.prototype.renderPage).toHaveBeenCalledWith(res)
    })

    it('should prioritise flashed values over session values when preselecting the appointment type', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: { appointmentSessionData: { appointmentType: 'ICS' } },
        flash: jest.fn().mockReturnValue([JSON.stringify({ appointmentType: 'POST_RELEASE_SESSION' })]),
      } as unknown as Request
      res = {
        locals: { user: { username: 'user1' }, content: AppointmentTypeContentFactory.build(), errors: undefined },
        render: jest.fn(),
        redirect: jest.fn(),
      } as unknown as Response

      referralService.getReferralInformation.mockResolvedValue(mockReferralInformationInCommunity)
      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockCreateAppointmentReferenceData as never)

      await appointmentController.showAppointmentType(req, res)

      expect(AppointmentTypePresenter).toHaveBeenCalledWith(
        caseRefId,
        mockReferralInformationInCommunity,
        mockCreateAppointmentReferenceData.appointmentTypes,
        undefined,
        'POST_RELEASE_SESSION',
      )
    })
  })

  describe('showAppointmentCheckYourAnswers', () => {
    const appointmentSessionData = {
      appointmentType: 'CONTACT_SESSION',
      date: '2026-03-27',
      startTime: '1:30pm',
      method: 'IN_PERSON_PROBATION_OFFICE',
      probationOfficeLocationId: '2',
      informedBy: ['informedByPhone', 'informedByEmail'],
    }

    const mockAppointmentReferenceData = {
      appointmentTypes: mockCreateAppointmentReferenceData.appointmentTypes,
      probationOfficeLocations: [{ id: 2, name: 'Derbyshire: Buxton Probation Office' }],
    }

    it('redirects to appointment type when the session is missing', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {},
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request

      await appointmentController.showAppointmentCheckYourAnswers(req, res)

      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/create-an-appointment/appointment-type`)
    })

    it('renders the check your answers page with presenter when appointment session data exists', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: { appointmentSessionData },
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request
      res = {
        locals: { user: { username: 'user1' }, content: AppointmentCheckYourAnswersContentFactory.build() },
        render: jest.fn(),
        redirect: jest.fn(),
      } as unknown as Response

      referralService.getReferralInformation.mockResolvedValue(mockReferralInformationInCommunity)
      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockAppointmentReferenceData as never)

      await appointmentController.showAppointmentCheckYourAnswers(req, res)

      expect(appointmentService.getCreateAppointmentReferenceData).toHaveBeenCalledWith(caseRefId, 'user1')
      expect(AppointmentCheckYourAnswersPresenter).toHaveBeenCalledWith(
        caseRefId,
        mockReferralInformationInCommunity.firstName,
        appointmentSessionData,
        mockAppointmentReferenceData.probationOfficeLocations,
        mockAppointmentReferenceData.appointmentTypes,
      )
      expect(AppointmentCheckYourAnswersPresenter.prototype.renderPage).toHaveBeenCalledWith(res)
    })
  })

  describe('submitAppointmentType', () => {
    it('should save the selected appointment type in session and redirect to appointment details', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: { appointmentSessionData: { date: '2026-10-15' } },
        body: { appointmentType: 'CONTACT_SESSION' },
        url: `/referral/${caseRefId}/create-an-appointment/appointment-type`,
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request

      await appointmentController.submitAppointmentType(req, res)

      expect(req.session.appointmentSessionData).toEqual({
        date: '2026-10-15',
        appointmentType: 'CONTACT_SESSION',
      })
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/create-an-appointment/appointment-details`)
    })

    it('should flash an error and redirect back to the appointment type page when nothing is selected', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {},
        body: {},
        url: `/referral/${caseRefId}/create-an-appointment/appointment-type`,
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request

      await appointmentController.submitAppointmentType(req, res)

      expect(req.flash).toHaveBeenCalledWith('appointmentTypeError', 'Select an appointment type')
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/create-an-appointment/appointment-type`)
    })
  })

  describe('submitAppointment', () => {
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date(2026, 10, 4, 13, 30))
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it.each([
      ['ICS', '2025-01-01', '1:00pm', true],
      ['ICS', '2026-11-04', '1:29pm', true],
      ['ICS', '2026-11-04', '1:30pm', false],
      ['ICS', '2026-11-04', '1:31pm', false],
      ['ICS', '2099-01-01', '1:00pm', false],
      ['CONTACT_SESSION', '2025-01-01', '1:00pm', false],
      ['PRE_RELEASE_SESSION', '2025-01-01', '1:00pm', false],
      ['POST_RELEASE_SESSION', '2025-01-01', '1:00pm', false],
      ['HANDOVER_SESSION', '2025-01-01', '1:00pm', false],
    ] as const)(
      'routes a %s on %s at %s to feedback: %s',
      async (appointmentType, date, startTime, shouldCollectFeedback) => {
        req.params = { caseReference: caseRefId }
        req.session.appointmentSessionData = { appointmentType, date, startTime, method: 'PHONE' }
        req.session.createAppointmentRequest = mockCreateAppointmentRequest
        req.session.icsFeedbackSubmission = {
          caseReferenceId: 'OTHER123',
          appointmentId: 'ics-1',
          record: { didSessionHappen: false },
        }
        req.session.pending = { didSessionTakePlaceAsPlanned: 'yes' }
        jest
          .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
          .mockResolvedValue(mockCreateAppointmentReferenceData)
        jest.spyOn(appointmentService, 'submitAppointment').mockResolvedValue({
          ...mockAppointmentIcsResponse,
          appointmentType,
          appointmentDate: date,
          appointmentTime: parseTime12Hr(startTime),
        })

        await appointmentController.submitAppointment(req, res)

        expect(appointmentService.submitAppointment).toHaveBeenCalledTimes(1)
        expect(req.session.appointmentSessionData).toBeUndefined()
        expect(res.redirect).toHaveBeenCalledWith(
          shouldCollectFeedback
            ? `/ics-feedback/${caseRefId}/${mockIcsId}/attendance`
            : `/referral/${caseRefId}/appointments`,
        )
        if (shouldCollectFeedback) {
          expect(req.session.retrospectiveBooking).toEqual({
            caseReference: caseRefId,
            appointmentIcsId: mockIcsId,
          })
          expect(req.session.createAppointmentRequest).toBeUndefined()
          expect(req.session.icsFeedbackSubmission).toBeUndefined()
          expect(req.session.pending).toBeUndefined()
          expect(req.session.createdAppointmentMessage).toBeUndefined()
        } else {
          expect(req.session.retrospectiveBooking).toBeUndefined()
          expect(req.session.createdAppointmentMessage).toBeDefined()
        }
      },
    )

    it('redirects to appointment type when the session data is missing', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {},
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request

      await appointmentController.submitAppointment(req, res)

      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/create-an-appointment/appointment-type`)
      expect(appointmentService.submitAppointment).not.toHaveBeenCalled()
    })

    it('uses ICS in the booking success message', async () => {
      req.params = { caseReference: caseRefId }
      req.session.appointmentSessionData = {
        appointmentType: 'ICS',
        date: '2026-11-05',
        startTime: '1:30pm',
        method: 'PHONE',
      }
      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockCreateAppointmentReferenceData)
      jest.spyOn(appointmentService, 'submitAppointment').mockResolvedValue({
        ...mockAppointmentIcsResponse,
        appointmentType: 'ICS',
        appointmentDate: '2026-11-05',
        appointmentTime: { hour: 1, minute: 30, amPm: 'pm' },
      })

      await appointmentController.submitAppointment(req, res)

      expect(req.session.createdAppointmentMessage).toEqual({
        title: 'ICS booked',
        message: 'ICS booked for 05 November 2026 at 1:30pm',
      })
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/appointments`)
    })

    it('submits the appointment using the session data and returns to the appointment tab', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {
          appointmentSessionData: {
            appointmentType: 'CONTACT_SESSION',
            date: '2026-03-27',
            startTime: '1:30pm',
            method: 'IN_PERSON_PROBATION_OFFICE',
            probationOfficeLocationId: '2',
            informedBy: ['informedByPhone', 'informedByEmail'],
          },
        },
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request

      jest.spyOn(appointmentService, 'getCreateAppointmentReferenceData').mockResolvedValue({
        appointmentTypes: mockCreateAppointmentReferenceData.appointmentTypes,
        probationOfficeLocations: [{ id: 2, name: 'Derbyshire: Buxton Probation Office' }],
      } as never)
      jest.spyOn(appointmentService, 'submitAppointment').mockResolvedValue({
        ...mockAppointmentIcsResponse,
        appointmentType: 'CONTACT_SESSION',
        appointmentDate: '2026-03-27',
        appointmentTime: { hour: 1, minute: 30, amPm: 'pm' },
      })

      await appointmentController.submitAppointment(req, res)

      expect(appointmentService.submitAppointment).toHaveBeenCalledWith(
        caseRefId,
        {
          appointmentType: 'CONTACT_SESSION',
          date: '2026-03-27',
          time: { hour: 1, minute: 30, amPm: 'pm' },
          sessionMethodRequest: {
            type: 'IN_PERSON_PROBATION_OFFICE',
            additionalDetails: 'Derbyshire: Buxton Probation Office',
          },
          sessionCommunication: ['Phone', 'Email'],
        },
        'user1',
      )

      expect(req.session.appointmentSessionData).toBeUndefined()
      expect(req.session.createdAppointmentMessage).toEqual({
        title: 'Contact session booked',
        message: 'Contact session booked for 27 March 2026 at 1:30pm',
      })
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/appointments`)
    })

    it('sends Email and the typed other-method text to the API', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {
          appointmentSessionData: {
            appointmentType: 'CONTACT_SESSION',
            date: '2026-03-27',
            startTime: '1:30pm',
            method: 'IN_PERSON_PROBATION_OFFICE',
            probationOfficeLocationId: '2',
            informedBy: ['informedByEmail', 'Carrier pigeon'],
          },
        },
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request

      jest.spyOn(appointmentService, 'getCreateAppointmentReferenceData').mockResolvedValue({
        appointmentTypes: mockCreateAppointmentReferenceData.appointmentTypes,
        probationOfficeLocations: [{ id: 2, name: 'Derbyshire: Buxton Probation Office' }],
      } as never)
      jest.spyOn(appointmentService, 'submitAppointment').mockResolvedValue(mockAppointmentIcsResponse)

      await appointmentController.submitAppointment(req, res)

      expect(appointmentService.submitAppointment).toHaveBeenCalledWith(
        caseRefId,
        expect.objectContaining({ sessionCommunication: ['Email', 'Carrier pigeon'] }),
        'user1',
      )
    })

    it('submits the complete other-location address from location lines', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {
          appointmentSessionData: {
            appointmentType: 'CONTACT_SESSION',
            date: '2026-03-27',
            startTime: '1:30pm',
            method: 'IN_PERSON_OTHER_LOCATION',
            addressLines: ['14 High Street', 'Flat 2', 'Bath', 'Somerset', 'BA1 1AA'],
            address: {
              addressLine1: '14 High Street',
              addressLine2: 'Flat 2',
              townOrCity: 'Bath',
              county: 'Somerset',
              postcode: 'BA1 1AA',
            },
            informedBy: ['informedByPhone'],
          },
        },
      } as unknown as Request

      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockCreateAppointmentReferenceData)
      jest.spyOn(appointmentService, 'submitAppointment').mockResolvedValue({
        ...mockAppointmentIcsResponse,
        appointmentType: 'CONTACT_SESSION',
      })

      await appointmentController.submitAppointment(req, res)

      expect(appointmentService.submitAppointment).toHaveBeenCalledWith(
        caseRefId,
        expect.objectContaining({
          sessionMethodRequest: {
            type: 'IN_PERSON_OTHER_LOCATION',
            additionalDetails: '14 High Street, Flat 2, Bath, Somerset, BA1 1AA',
            addressLine1: '14 High Street',
            addressLine2: 'Flat 2',
            townOrCity: 'Bath',
            county: 'Somerset',
            postcode: 'BA1 1AA',
          },
        }),
        'user1',
      )
      expect(req.session.appointmentSessionData).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/appointments`)
    })

    it('submits the prison code without stale notification or gate answers', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {
          appointmentSessionData: {
            appointmentType: 'PRE_RELEASE_SESSION',
            date: '2026-03-27',
            startTime: '1:30pm',
            method: 'IN_PERSON_PRISON',
            prisonCode: 'MDI',
            prisonName: 'Moorland (HMP & YOI)',
            informedBy: ['informedByPhone'],
            meetAtTheGate: true,
          },
        },
      } as unknown as Request
      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockCreateAppointmentReferenceData)
      jest.spyOn(appointmentService, 'submitAppointment').mockResolvedValue(mockAppointmentIcsResponse)

      await appointmentController.submitAppointment(req, res)

      expect(appointmentService.submitAppointment).toHaveBeenCalledWith(
        caseRefId,
        expect.objectContaining({
          appointmentType: 'PRE_RELEASE_SESSION',
          sessionMethodRequest: { type: 'IN_PERSON_PRISON', prisonCode: 'MDI' },
          sessionCommunication: [],
          meetAtTheGate: undefined,
        }),
        'user1',
      )
    })

    it('does not submit a prison booking with a missing prison code', async () => {
      req = {
        params: { caseReference: caseRefId },
        session: {
          appointmentSessionData: {
            appointmentType: 'PRE_RELEASE_SESSION',
            date: '2026-03-27',
            startTime: '1:30pm',
            method: 'IN_PERSON_PRISON',
          },
        },
      } as unknown as Request
      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockCreateAppointmentReferenceData)

      await expect(appointmentController.submitAppointment(req, res)).rejects.toThrow(
        'A prison code is required to book a prison session',
      )
      expect(appointmentService.submitAppointment).not.toHaveBeenCalled()
      expect(req.session.appointmentSessionData).toBeDefined()
    })

    it.each(['ICS', 'CONTACT_SESSION'])(
      'propagates %s creation errors without setting the success alert or clearing session data',
      async appointmentType => {
        const createError = new Error('Appointment creation failed')
        req = {
          params: { caseReference: caseRefId },
          session: {
            appointmentSessionData: {
              appointmentType,
              date: '2026-03-27',
              startTime: '1:30pm',
              method: 'IN_PERSON_PROBATION_OFFICE',
              probationOfficeLocationId: '2',
              informedBy: ['informedByPhone'],
            },
          },
          flash: jest.fn().mockReturnValue([]),
        } as unknown as Request

        jest.spyOn(appointmentService, 'getCreateAppointmentReferenceData').mockResolvedValue({
          appointmentTypes: mockCreateAppointmentReferenceData.appointmentTypes,
          probationOfficeLocations: [{ id: 2, name: 'Derbyshire: Buxton Probation Office' }],
        } as never)
        jest.spyOn(appointmentService, 'submitAppointment').mockRejectedValue(createError)

        await expect(appointmentController.submitAppointment(req, res)).rejects.toBe(createError)

        expect(req.session.createdAppointmentMessage).toBeUndefined()
        expect(req.session.retrospectiveBooking).toBeUndefined()
        expect(req.session.appointmentSessionData).toBeDefined()
        expect(res.redirect).not.toHaveBeenCalled()
      },
    )

    it.each([
      ['ICS', 'PHONE', 'The person cannot attend by phone'],
      ['ICS', 'VIDEO', 'The person cannot attend by video'],
      ['CONTACT_SESSION', 'PHONE', 'The person cannot attend by phone'],
      ['CONTACT_SESSION', 'VIDEO', 'The person cannot attend by video'],
      ['PRE_RELEASE_SESSION', 'PHONE', 'The person cannot attend by phone'],
      ['PRE_RELEASE_SESSION', 'VIDEO', 'The person cannot attend by video'],
    ])('submits an %s %s reason', async (appointmentType, method, reason) => {
      req = {
        params: { caseReference: caseRefId },
        session: {
          appointmentSessionData: {
            appointmentType,
            date: '2026-03-27',
            startTime: '1:30pm',
            method,
            reasonSessionNotInPerson: reason,
            informedBy: ['informedByPhone'],
          },
        },
      } as unknown as Request

      jest
        .spyOn(appointmentService, 'getCreateAppointmentReferenceData')
        .mockResolvedValue(mockCreateAppointmentReferenceData)
      jest.spyOn(appointmentService, 'submitAppointment').mockResolvedValue(mockAppointmentIcsResponse)

      await appointmentController.submitAppointment(req, res)

      expect(appointmentService.submitAppointment).toHaveBeenCalledWith(
        caseRefId,
        expect.objectContaining({
          sessionMethodRequest: { type: method, additionalDetails: reason },
          sessionCommunication: appointmentType === 'PRE_RELEASE_SESSION' ? [] : ['Phone'],
        }),
        'user1',
      )
    })
  })

  describe('submitIcs', () => {
    const mockRetrospectiveAppointmentIcsResponse = { ...mockAppointmentIcsResponse, appointmentDate: '2025-01-01' }
    const mockFutureAppointmentIcsResponse = { ...mockAppointmentIcsResponse, appointmentDate: '2099-01-01' }

    it('should redirect to the ICS appointment details page when createAppointmentRequest is not in session', async () => {
      await appointmentController.submitIcs(req, res)

      expect(appointmentService.submitICS).not.toHaveBeenCalled()
      expect(res.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/appointment-details?session=ICS`,
      )
    })

    it('should redirect to record session attendance when appointment is retrospective', async () => {
      jest.spyOn(appointmentService, 'submitICS').mockResolvedValue(mockRetrospectiveAppointmentIcsResponse)
      req.session.createAppointmentRequest = mockCreateAppointmentRequest

      await appointmentController.submitIcs(req, res)

      expect(req.session.createAppointmentRequest).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/${mockIcsId}/attendance`)
    })

    it('should redirect to referral progress when appointment is not retrospective', async () => {
      jest.spyOn(appointmentService, 'submitICS').mockResolvedValue(mockFutureAppointmentIcsResponse)

      req.session.createAppointmentRequest = mockCreateAppointmentRequest

      await appointmentController.submitIcs(req, res)

      expect(req.session.createAppointmentRequest).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(`/progress/${caseRefId}`)
    })

    it('redirects newly created appointment types to the appointments tab with a success alert', async () => {
      jest.spyOn(appointmentService, 'submitICS').mockResolvedValue({
        ...mockFutureAppointmentIcsResponse,
        appointmentType: 'CONTACT_SESSION',
      })
      req.session.createAppointmentRequest = mockCreateAppointmentRequest
      req.session.appointmentSessionData = { appointmentType: 'CONTACT_SESSION' }

      await appointmentController.submitIcs(req, res)

      expect(req.session.createAppointmentRequest).toBeUndefined()
      expect(req.session.appointmentSessionData).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/appointments`)
    })

    it('propagates appointment creation errors without setting the success alert', async () => {
      const createError = new Error('Appointment creation failed')
      jest.spyOn(appointmentService, 'submitICS').mockRejectedValue(createError)
      req.session.createAppointmentRequest = mockCreateAppointmentRequest

      await expect(appointmentController.submitIcs(req, res)).rejects.toBe(createError)

      expect(req.session.createdAppointmentMessage).toBeUndefined()
      expect(res.redirect).not.toHaveBeenCalled()
    })
  })

  describe('submitChangeIcsDetails', () => {
    const retrospectiveResponse = { ...mockAppointmentIcsResponse, appointmentDate: '2025-01-01' }
    const futureResponse = { ...mockAppointmentIcsResponse, appointmentDate: '2099-01-01' }

    it('should redirect to change details page when appointment details are missing from the session', async () => {
      await appointmentController.submitChangeIcsDetails(req, res)

      expect(appointmentService.submitRescheduleICS).not.toHaveBeenCalled()
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/ics-change-details`)
    })

    it('should redirect to change details page when change reason is missing from the session', async () => {
      req.session.createAppointmentRequest = mockCreateAppointmentRequest

      await appointmentController.submitChangeIcsDetails(req, res)

      expect(appointmentService.submitRescheduleICS).not.toHaveBeenCalled()
      expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/ics-change-details`)
    })

    it('should redirect to record session attendance page when the appointment is retrospective', async () => {
      jest.spyOn(appointmentService, 'submitRescheduleICS').mockResolvedValue(retrospectiveResponse)

      req.session.createAppointmentRequest = mockCreateAppointmentRequest
      req.session.ChangeAppointmentDetails = mockChangeAppointmentDetails

      await appointmentController.submitChangeIcsDetails(req, res)

      expect(appointmentService.submitRescheduleICS).toHaveBeenCalledWith(
        caseRefId,
        mockCreateAppointmentRequest,
        mockChangeAppointmentDetails,
        'user1',
      )
      expect(req.session.createAppointmentRequest).toBeUndefined()
      expect(req.session.ChangeAppointmentDetails).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/${mockIcsId}/attendance`)
    })

    it('should redirect to referral progress when the appointment is not retrospective', async () => {
      jest.spyOn(appointmentService, 'submitRescheduleICS').mockResolvedValue(futureResponse)

      req.session.createAppointmentRequest = mockCreateAppointmentRequest
      req.session.ChangeAppointmentDetails = mockChangeAppointmentDetails

      await appointmentController.submitChangeIcsDetails(req, res)

      expect(req.session.createAppointmentRequest).toBeUndefined()
      expect(req.session.ChangeAppointmentDetails).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(`/progress/${caseRefId}`)
    })
  })

  describe('showScheduleIcs', () => {
    it('should redirect to the ICS appointment details page', () => {
      appointmentController.showScheduleIcs(scheduleIcsCommunityReq, scheduleIcsRes)

      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/appointment-details?session=ICS`,
      )
      expect(ScheduleIcsPresenter).not.toHaveBeenCalled()
    })
  })

  describe('create appointment details', () => {
    let createReq: Request

    const validBody = {
      sessionDate: '20/6/2026',
      'sessionTime-hour': '11',
      'sessionTime-minute': '30',
      'sessionTime-meridiem': 'AM',
      sessionTakePlace: 'ByPhone',
      ByPhone: 'reason',
      informedMethods: 'informedByPhone',
      meetAtTheGate: 'yes',
    }

    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date('2026-06-18'))
      referralService.getReferralInformation.mockResolvedValue(mockReferralInformationInCommunity)
      createReq = {
        params: { caseRefId },
        query: { session: 'POST_RELEASE_SESSION' },
        body: { ...validBody },
        url: `/referral/${caseRefId}/create-an-appointment/appointment-details?session=POST_RELEASE_SESSION`,
        session: { createAppointmentRequest: null },
        flash: jest.fn().mockReturnValue([]),
      } as unknown as Request
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('redirects to the appointment type page when no type is available', async () => {
      createReq.query = {}
      await appointmentController.showCreateAppointmentDetails(createReq, scheduleIcsRes)
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/appointment-type`,
      )
      expect(ScheduleIcsPresenter.prototype.renderPage).not.toHaveBeenCalled()
    })

    it('redirects to the appointment type page when posting without a type', async () => {
      createReq.query = {}
      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/appointment-type`,
      )
    })

    it('reads the appointment type chosen on the previous page from the session', async () => {
      createReq.query = {}
      createReq.session.appointmentSessionData = { appointmentType: 'HANDOVER_SESSION' }
      await appointmentController.showCreateAppointmentDetails(createReq, scheduleIcsRes)
      expect(ScheduleIcsPresenter).toHaveBeenCalledWith(
        caseRefId,
        probationOfficesData,
        prisonsData,
        mockReferralInformationInCommunity,
        undefined,
        expect.any(Object),
        'HANDOVER_SESSION',
      )
    })

    it('renders the page with the appointment type', async () => {
      await appointmentController.showCreateAppointmentDetails(createReq, scheduleIcsRes)
      expect(ScheduleIcsPresenter).toHaveBeenCalledWith(
        caseRefId,
        probationOfficesData,
        prisonsData,
        mockReferralInformationInCommunity,
        undefined,
        expect.any(Object),
        'POST_RELEASE_SESSION',
      )
      expect(ScheduleIcsPresenter.prototype.renderPage).toHaveBeenCalledWith(scheduleIcsRes)
    })

    it('shows the date and start time as typed after a validation error instead of the saved numbers', async () => {
      createReq.session.createAppointmentRequest = saveFormToSession({
        sessionDate: '32/13/2026',
        'sessionTime-hour': '',
        'sessionTime-minute': '30',
        'sessionTime-meridiem': 'am',
        appointmentType: 'POST_RELEASE_SESSION',
      })
      createReq.flash = jest.fn().mockReturnValue([
        JSON.stringify({
          sessionDate: '32/13/2026',
          'sessionTime-hour': '',
          'sessionTime-minute': '30',
          'sessionTime-meridiem': 'AM',
        }),
      ])

      await appointmentController.showCreateAppointmentDetails(createReq, scheduleIcsRes)

      const formData = (ScheduleIcsPresenter as jest.Mock).mock.lastCall[4]
      expect(formData).toMatchObject({
        sessionDate: '32/13/2026',
        'sessionTime-hour': '',
        'sessionTime-minute': '30',
        'sessionTime-meridiem': 'am',
      })
    })

    it('does not reuse session data saved for a different appointment type', async () => {
      createReq.session.createAppointmentRequest = {
        ...mockCreateAppointmentRequest,
        appointmentType: 'CONTACT_SESSION',
      }
      await appointmentController.showCreateAppointmentDetails(createReq, scheduleIcsRes)
      expect(ScheduleIcsPresenter).toHaveBeenCalledWith(
        caseRefId,
        probationOfficesData,
        prisonsData,
        mockReferralInformationInCommunity,
        undefined,
        expect.any(Object),
        'POST_RELEASE_SESSION',
      )
    })

    it('saves the request to the session and redirects to the typed appointment check your answers page', async () => {
      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)
      expect(createReq.session.createAppointmentRequest).toMatchObject({
        appointmentType: 'POST_RELEASE_SESSION',
        meetAtTheGate: true,
        date: '2026-06-20',
        time: { hour: 11, minute: 30, amPm: 'AM' },
        sessionMethodRequest: { type: 'PHONE', additionalDetails: 'reason' },
        sessionCommunication: ['informedByPhone'],
      })
      expect(createReq.session.appointmentSessionData).toMatchObject({
        appointmentType: 'POST_RELEASE_SESSION',
        date: '20/6/2026',
        startTime: '11:30am',
        method: 'PHONE',
        reasonSessionNotInPerson: 'reason',
        probationOfficeLocationId: undefined,
        informedBy: ['informedByPhone'],
      })
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/check-your-answers`,
      )
    })

    it('saves the video call reason in the appointment session data', async () => {
      createReq.body = {
        ...validBody,
        sessionTakePlace: 'ByVideo',
        ByVideo: 'Reason for video session',
      }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      expect(createReq.session.appointmentSessionData).toMatchObject({
        method: 'VIDEO',
        reasonSessionNotInPerson: 'Reason for video session',
      })
    })

    it.each([
      ['ByPhone', 'The person cannot attend by phone'],
      ['ByVideo', 'The person cannot attend by video'],
    ])('saves a contact session by %s with its remote reason', async (sessionTakePlace, reason) => {
      createReq.query = { session: 'CONTACT_SESSION' }
      createReq.body = {
        ...validBody,
        sessionTakePlace,
        ByPhone: sessionTakePlace === 'ByPhone' ? reason : undefined,
        ByVideo: sessionTakePlace === 'ByVideo' ? reason : undefined,
      }
      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)
      expect(createReq.session.appointmentSessionData.reasonSessionNotInPerson).toBe(reason)
      expect(createReq.session.createAppointmentRequest.sessionMethodRequest).toEqual({
        type: sessionTakePlace === 'ByPhone' ? 'PHONE' : 'VIDEO',
        additionalDetails: reason,
      })
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/check-your-answers`,
      )
    })

    it.each(['ICS', 'CONTACT_SESSION', 'POST_RELEASE_SESSION'] as const)(
      'does not select a method after submitting an empty %s form',
      async appointmentType => {
        createReq.query = { session: appointmentType }
        createReq.session.createAppointmentRequest = saveFormToSession({ appointmentType })
        createReq.flash = jest.fn().mockReturnValue([JSON.stringify({ sessionDate: '' })])
        await appointmentController.showCreateAppointmentDetails(createReq, scheduleIcsRes)
        expect((ScheduleIcsPresenter as jest.Mock).mock.lastCall[4].sessionTakePlace).toBe('')
      },
    )

    it.each(['ICS', 'CONTACT_SESSION'] as const)(
      'does not save a meet-at-the-gate answer for %s',
      async appointmentType => {
        createReq.query = { session: appointmentType }
        await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)
        expect(createReq.session.createAppointmentRequest.meetAtTheGate).toBeUndefined()
        expect(createReq.session.appointmentSessionData.meetAtTheGate).toBeUndefined()
      },
    )

    it.each([
      ['ICS', '10/6/2026', true],
      ['CONTACT_SESSION', '10/6/2026', false],
      ['CONTACT_SESSION', '11/6/2026', true],
      ['PRE_RELEASE_SESSION', '10/6/2026', false],
      ['PRE_RELEASE_SESSION', '11/6/2026', true],
    ])('validates %s on %s against the referral date', async (appointmentType, date, isValid) => {
      referralService.getReferralInformation.mockResolvedValue({
        ...mockReferralInformationInCommunity,
        referralDate: '2026-06-10',
      })
      createReq.query = { session: appointmentType }
      createReq.body = { ...validBody, sessionDate: date }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      if (isValid) {
        expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
          `/referral/${caseRefId}/create-an-appointment/check-your-answers`,
        )
      } else {
        expect(createReq.flash).toHaveBeenCalledWith('sessionDateError', 'Session date must be after the referral date')
      }
    })

    it('saves a pre-release prison and clears stale answers from a previous appointment type', async () => {
      createReq.query = { session: 'PRE_RELEASE_SESSION' }
      createReq.session.appointmentSessionData = {
        appointmentType: 'POST_RELEASE_SESSION',
        method: 'PHONE',
        reasonSessionNotInPerson: 'Old reason',
        informedBy: ['informedByPhone'],
        meetAtTheGate: true,
      }
      createReq.body = { ...validBody, sessionTakePlace: 'InPrison', prisonList: prisonsData[0].agencyId }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      expect(createReq.session.createAppointmentRequest).toMatchObject({
        appointmentType: 'PRE_RELEASE_SESSION',
        sessionMethodRequest: { type: 'IN_PERSON_PRISON', prisonCode: prisonsData[0].agencyId },
        sessionCommunication: [],
      })
      expect(createReq.session.createAppointmentRequest.meetAtTheGate).toBeUndefined()
      expect(createReq.session.appointmentSessionData).toMatchObject({
        method: 'IN_PERSON_PRISON',
        prisonCode: prisonsData[0].agencyId,
        prisonName: prisonsData[0].description,
        reasonSessionNotInPerson: undefined,
        informedBy: [],
        meetAtTheGate: undefined,
      })
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/check-your-answers`,
      )
    })

    it.each(['', 'UNKNOWN'])('rejects a missing or unknown prison code %s', async prisonList => {
      createReq.query = { session: 'PRE_RELEASE_SESSION' }
      createReq.body = { ...validBody, sessionTakePlace: 'InPrison', prisonList }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      expect(createReq.flash).toHaveBeenCalledWith('prisonListError', 'Select a prison')
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(createReq.url)
      expect(createReq.session.appointmentSessionData).toBeUndefined()
    })

    it('saves an inline contact session address and continues to check your answers', async () => {
      createReq.query = { session: 'CONTACT_SESSION' }
      createReq.body = {
        ...validBody,
        sessionTakePlace: 'InSomewhereElse',
        addressLine1: '14 High Street',
        addressLine2: '',
        addressTown: 'Bath',
        addressCounty: '',
        addressPostcode: 'BA1 1AA',
      }
      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)
      expect(createReq.session.appointmentSessionData.addressLines).toEqual(['14 High Street', 'Bath', 'BA1 1AA'])
      expect(createReq.session.createAppointmentRequest.sessionMethodRequest).toMatchObject({
        type: 'IN_PERSON_OTHER_LOCATION',
        addressLine1: '14 High Street',
        townOrCity: 'Bath',
        postcode: 'BA1 1AA',
      })
      expect(scheduleIcsRes.redirect).toHaveBeenLastCalledWith(
        `/referral/${caseRefId}/create-an-appointment/check-your-answers`,
      )
    })

    it.each([
      ['Flat 2', 'Somerset', ['14 High Street', 'Flat 2', 'Bath', 'Somerset', 'BA1 1AA']],
      ['', '', ['14 High Street', 'Bath', 'BA1 1AA']],
    ])('saves address lines in form order with line 2 "%s" and county "%s"', async (line2, county, expectedLines) => {
      createReq.body = {
        ...validBody,
        sessionTakePlace: 'InSomewhereElse',
        addressLine1: '14 High Street',
        addressLine2: line2,
        addressTown: 'Bath',
        addressCounty: county,
        addressPostcode: 'BA1 1AA',
      }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      expect(createReq.session.appointmentSessionData).toMatchObject({
        method: 'IN_PERSON_OTHER_LOCATION',
        addressLines: expectedLines,
      })
    })

    it('clears address lines when the method changes to a phone call', async () => {
      createReq.session.appointmentSessionData = {
        method: 'IN_PERSON_OTHER_LOCATION',
        addressLines: ['14 High Street', 'Bath', 'BA1 1AA'],
      }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      expect(createReq.session.appointmentSessionData).toMatchObject({
        method: 'PHONE',
        addressLines: undefined,
      })
    })

    it('clears the probation office id when the method changes away from an in-person location method', async () => {
      createReq.body = {
        ...validBody,
        sessionTakePlace: 'InProbationOffice',
        probationOfficeList: '2',
      }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      expect(createReq.session.appointmentSessionData).toMatchObject({
        method: 'IN_PERSON_PROBATION_OFFICE',
        probationOfficeLocationId: '2',
      })

      createReq.body = {
        ...validBody,
        sessionTakePlace: 'ByPhone',
        probationOfficeList: '2',
      }

      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)

      expect(createReq.session.appointmentSessionData).toMatchObject({
        method: 'PHONE',
        probationOfficeLocationId: undefined,
      })
    })

    it('saves a handover in-person appointment without informed methods', async () => {
      createReq.query = { session: 'HANDOVER_SESSION' }
      createReq.body = {
        ...validBody,
        sessionTakePlace: 'InPerson',
        informedMethods: undefined,
        meetAtTheGate: undefined,
      }
      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)
      expect(createReq.session.createAppointmentRequest).toMatchObject({
        appointmentType: 'HANDOVER_SESSION',
        sessionMethodRequest: { type: 'IN_PERSON' },
        sessionCommunication: [],
      })
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(
        `/referral/${caseRefId}/create-an-appointment/check-your-answers`,
      )
    })

    it('redirects back with errors when meet at the gate is missing for post-release', async () => {
      createReq.body = { ...validBody, meetAtTheGate: undefined }
      await appointmentController.createAppointmentDetails(createReq, scheduleIcsRes)
      expect(createReq.flash).toHaveBeenCalledWith(
        'meetAtTheGateError',
        'Select yes if this is a meet at the gate session',
      )
      expect(scheduleIcsRes.redirect).toHaveBeenCalledWith(createReq.url)
    })

    it('checkIcs sends the change link back to the create-an-appointment page for typed appointments', async () => {
      referralService.getReferralInformation.mockResolvedValue(mockReferralInformationInCommunity)
      req.session.createAppointmentRequest = { ...mockCreateAppointmentRequest, appointmentType: 'CONTACT_SESSION' }
      await appointmentController.checkIcs(req, res)
      expect(ConfirmIcsPresenter).toHaveBeenCalledWith(
        req.session.createAppointmentRequest,
        expect.objectContaining({
          scheduleIcsHref: `/referral/${caseRefId}/create-an-appointment/appointment-details`,
        }),
      )
    })
  })

  describe('recordAttendance', () => {
    beforeEach(() => {
      res.locals.content = {
        pageHeader: 'Record session attendance',
        description:
          'The date and time of the session are a permanent record of where this person was. If the session started late, you must record this as part of the feedback.',
        appointmentDetails: {
          dateLabel: 'Date',
          startTimeLabel: 'Start time',
        },
        backLink: '/progress/id',
        attendanceForm: {
          radios: {
            id: 'happened',
            heading: 'Did the session happen?',
            hint: 'The session happened if something was delivered. ',
            error: 'Select yes if the session happened',
            options: [
              {
                label: 'Yes',
              },
              {
                label: 'No',
                radios: {
                  id: 'attended',
                  heading: 'Did firstname come to the appointment?',
                  error: 'Select yes if firstname came to the appointment',
                  options: [
                    {
                      label: 'Yes',
                    },
                    {
                      label: 'No',
                    },
                  ],
                },
              },
            ],
          },
          happenedRadios: {
            id: 'happened',
            heading: 'Did the session happen?',
            hint: 'The session happened if something was delivered. ',
            error: 'Select yes if the session happened',
            yesLabel: 'Yes',
            noLabel: 'No',
          },
          attendedRadios: {
            id: 'attended',
            heading: 'Did {{ firstname }} come to the appointment?',
            error: 'Select yes if {{ firstname }} came to the appointment',
            yesLabel: 'Yes',
            noLabel: 'No',
          },
          submitButtonText: 'Continue',
        },
      }
    })
    test('nothing selected', async () => {
      req = {
        ...req,
        params: { caseId: caseRefId, appointmentId: 'ics-1' },
        body: {},
        url: `/ics-feedback/${caseRefId}/attendance`,
      } as unknown as Request
      await appointmentController.recordIcsAppointmentAttendance(req, res)

      const { formKeys } = req.session
      expect(formKeys).toHaveLength(1)
      expect(formKeys).toContain('happened')

      expect(req.flash).toHaveBeenCalledWith('happenedError', 'Select yes if the session happened')
      expect(req.flash).not.toHaveBeenCalledWith('attendedError')
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/attendance`)
    })
    test('happened is not yes or no', async () => {
      req = {
        ...req,
        params: { caseId: caseRefId, appointmentId: 'ics-1' },
        body: { happened: 'Maybe' },
        url: `/ics-feedback/${caseRefId}/attendance`,
      } as unknown as Request
      await appointmentController.recordIcsAppointmentAttendance(req, res)

      expect(req.session.formKeys).toEqual(['happened'])
      expect(req.flash).toHaveBeenCalledWith('happenedError', 'Select yes if the session happened')
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/attendance`)
    })
    test('bad body data', async () => {
      req = {
        ...req,
        params: { caseId: caseRefId, appointmentId: 'ics-1' },
        body: { message: 'hello' },
        url: `/ics-feedback/${caseRefId}/attendance`,
      } as unknown as Request
      await appointmentController.recordIcsAppointmentAttendance(req, res)

      const { formKeys } = req.session
      expect(formKeys).toHaveLength(1)
      expect(formKeys).toContain('happened')

      expect(req.flash).toHaveBeenCalledWith('happenedError', 'Select yes if the session happened')
      expect(req.flash).not.toHaveBeenCalledWith('attendedError')
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/attendance`)
    })
    test('session happened', async () => {
      req = {
        ...req,
        params: { caseId: caseRefId, appointmentId: 'ics-1' },
        body: { happened: 'Yes' },
        url: `/ics-feedback/${caseRefId}/attendance`,
      } as unknown as Request
      await appointmentController.recordIcsAppointmentAttendance(req, res)
      expect(req.session.icsFeedbackSubmission).toStrictEqual({
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: true, didPersonAttend: true },
      })
      expect(req.flash).not.toHaveBeenCalledWith('happenedError')
      expect(req.flash).not.toHaveBeenCalledWith('attendedError')
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/did-session-take-place`)
    })
    test('session did not happen', async () => {
      req = {
        ...req,
        params: { caseId: caseRefId, appointmentId: 'ics-1' },
        body: { happened: 'No' },
        url: `/ics-feedback/${caseRefId}/attendance`,
      } as unknown as Request
      await appointmentController.recordIcsAppointmentAttendance(req, res)
      expect(req.session.icsFeedbackSubmission).toStrictEqual({
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false },
      })
      expect(req.flash).not.toHaveBeenCalledWith('happenedError')
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/did-attend`)
    })
  })

  describe('didAttend', () => {
    const attendance = {
      referralFirstName: 'Alex',
      date: '2026-10-09',
      time: { hour: 2, minute: 30, amPm: 'pm' },
    }

    beforeEach(() => {
      DidAttendPresenter.prototype.renderPage = jest.fn()
      appointmentService.getIcsFeedbackAttendance = jest.fn().mockResolvedValue(attendance)
    })

    test('renders the page with the saved session record', async () => {
      req.session.icsFeedbackSubmission = {
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false },
      }

      await appointmentController.getDidAttend(req, res)

      expect(appointmentService.getIcsFeedbackAttendance).toHaveBeenCalledWith(caseRefId, 'ics-1', 'user1')
      expect(DidAttendPresenter.prototype.renderPage).toHaveBeenCalledWith(res)
    })

    test.each([
      ['there is no saved session record', undefined],
      [
        'the saved record is for another case',
        { caseReferenceId: 'OTHER', appointmentId: 'ics-1', record: { didSessionHappen: false } },
      ],
      [
        'the session happened',
        { caseReferenceId: caseRefId, appointmentId: 'ics-1', record: { didSessionHappen: true } },
      ],
    ])('redirects to attendance when %s', async (_, submission) => {
      req.session.icsFeedbackSubmission = submission as typeof req.session.icsFeedbackSubmission

      await appointmentController.getDidAttend(req, res)

      expect(res.redirect).toHaveBeenCalledWith(`/progress/${caseRefId}`)
      expect(DidAttendPresenter.prototype.renderPage).not.toHaveBeenCalled()
    })

    test('does not save when there is no saved session record', async () => {
      req = { ...req, body: { didAttend: 'Yes' } } as unknown as Request

      await appointmentController.recordDidAttend(req, res)

      expect(req.session.icsFeedbackSubmission).toBeFalsy()
      expect(res.redirect).toHaveBeenCalledWith(`/progress/${caseRefId}`)
    })

    test('nothing selected', async () => {
      req.session.icsFeedbackSubmission = {
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false },
      }
      req = { ...req, body: {}, url: `/ics-feedback/${caseRefId}/did-attend` } as unknown as Request

      await appointmentController.recordDidAttend(req, res)

      expect(req.session.formKeys).toEqual(['didAttend'])
      expect(req.flash).toHaveBeenCalledWith('didAttendError', 'Select yes if they came to the appointment')
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/did-attend`)
    })

    test('invalid value', async () => {
      req.session.icsFeedbackSubmission = {
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false },
      }
      req = { ...req, body: { didAttend: 'Maybe' }, url: `/ics-feedback/${caseRefId}/did-attend` } as unknown as Request

      await appointmentController.recordDidAttend(req, res)

      expect(req.flash).toHaveBeenCalledWith('didAttendError', 'Select yes if they came to the appointment')
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/did-attend`)
    })

    test('person attended', async () => {
      req.session.icsFeedbackSubmission = {
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false },
      }
      req = { ...req, body: { didAttend: 'Yes' } } as unknown as Request

      await appointmentController.recordDidAttend(req, res)

      expect(req.session.icsFeedbackSubmission).toStrictEqual({
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false, didPersonAttend: true },
      })
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/why-did-the-session-not-happen`)
    })

    test('person did not attend', async () => {
      req.session.icsFeedbackSubmission = {
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false },
      }
      req = { ...req, body: { didAttend: 'No' } } as unknown as Request

      await appointmentController.recordDidAttend(req, res)

      expect(req.session.icsFeedbackSubmission).toStrictEqual({
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: false, didPersonAttend: false },
      })
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/how-they-tried-to-contact-the-person`)
    })
  })

  describe('didSessionTookPlace', () => {
    let icsFeedbackReq: Request
    let icsFeedbackRes: Response

    const mockIcsAppointment: AppointmentIcsResponse = {
      appointmentIcsId: 'ics-123',
      appointmentId: 'appointment-456',
      referralId: caseRefId,
      appointmentType: 'ICS',
      appointmentDate: '2026-04-21',
      appointmentTime: { hour: 10, minute: 0, amPm: 'AM' },
      appointmentStatus: 'NEEDS_FEEDBACK',
      sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL' },
      sessionCommunications: [],
      referralFirstName: 'John',
      referralLastName: 'Doe',
      createdAt: '2026-04-21T10:00:00Z',
    }

    beforeEach(() => {
      IcsFeedbackHowSessionTookPlacePresenter.prototype.renderPage = jest.fn()
      HowSessionTookPlacePresenter.prototype.renderPage = jest.fn()
      ;(appointmentService.getIcsFeedbackDidSessionTakePlace as jest.Mock).mockResolvedValue({
        sessionMethod: mockIcsAppointment.sessionMethod,
        appointmentType: mockIcsAppointment.appointmentType,
      })
      ;(appointmentService.getIcsFeedbackSessionDetails as jest.Mock).mockResolvedValue({
        date: mockIcsAppointment.appointmentDate,
        time: mockIcsAppointment.appointmentTime,
        referralFirstName: mockIcsAppointment.referralFirstName,
      })

      icsFeedbackReq = {
        params: { caseRefId: 'ics-123' },
        session: {
          icsFeedbackSubmission: {
            caseReferenceId: 'ics-123',
            appointmentId: 'ics-1',
            record: { didSessionHappen: true },
          },
        },
        method: 'GET',
        body: {},
        flash: jest.fn(),
      } as unknown as Request

      icsFeedbackRes = {
        locals: { user: { username: 'user1' }, content: IcsFeedbackContentFactory.build() },
        render: jest.fn(),
        redirect: jest.fn(),
      } as unknown as Response
    })

    it('loads the selected appointment method with no saved method answer', async () => {
      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(appointmentService.getIcsFeedbackDidSessionTakePlace).toHaveBeenCalledWith('ics-123', 'ics-1', 'user1')
      expect(IcsFeedbackHowSessionTookPlacePresenter).toHaveBeenCalledWith(
        'ics-123',
        mockIcsAppointment.sessionMethod,
        mockIcsAppointment.appointmentType,
        {},
        undefined,
        'ics-1',
      )
      expect(IcsFeedbackHowSessionTookPlacePresenter.prototype.renderPage).toHaveBeenCalledWith(icsFeedbackRes)
    })

    it('loads session details for the same selected appointment', async () => {
      icsFeedbackRes.locals.errors = { list: [], messages: {} }
      await appointmentController.sessionDetails(icsFeedbackReq, icsFeedbackRes)

      expect(appointmentService.getIcsFeedbackSessionDetails).toHaveBeenCalledWith('ics-123', 'ics-1', 'user1')
    })

    it('returns to progress without requesting context when no appointment is selected', async () => {
      delete icsFeedbackReq.session.icsFeedbackSubmission

      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(appointmentService.getIcsFeedbackDidSessionTakePlace).not.toHaveBeenCalled()
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/progress/ics-123')
    })

    it('renders the ics-feedback page on GET with form data loaded from session (PHONE)', async () => {
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true, howSessionTookPlace: { type: 'PHONE' } },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(IcsFeedbackHowSessionTookPlacePresenter).toHaveBeenCalledWith(
        'ics-123',
        mockIcsAppointment.sessionMethod,
        mockIcsAppointment.appointmentType,
        { phoneCall: 'yes' },
        undefined,
        'ics-1',
      )
      expect(IcsFeedbackHowSessionTookPlacePresenter.prototype.renderPage).toHaveBeenCalledWith(icsFeedbackRes)
    })

    it('renders the ics-feedback page on GET with form data loaded from session (PHONE with reason)', async () => {
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: {
          didSessionHappen: true,
          howSessionTookPlace: { type: 'PHONE', additionalDetails: 'Video not available' },
        },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(IcsFeedbackHowSessionTookPlacePresenter).toHaveBeenCalledWith(
        'ics-123',
        mockIcsAppointment.sessionMethod,
        mockIcsAppointment.appointmentType,
        {
          phoneCall: 'no',
          howSessionTookPlace: 'PHONE',
          phoneCallReason: 'Video not available',
        },
        undefined,
        'ics-1',
      )
      expect(IcsFeedbackHowSessionTookPlacePresenter.prototype.renderPage).toHaveBeenCalledWith(icsFeedbackRes)
    })

    it('renders the ics-feedback page on GET with form data loaded from session (VIDEO)', async () => {
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true, howSessionTookPlace: { type: 'VIDEO', additionalDetails: 'Remote only' } },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(IcsFeedbackHowSessionTookPlacePresenter).toHaveBeenCalledWith(
        'ics-123',
        mockIcsAppointment.sessionMethod,
        mockIcsAppointment.appointmentType,
        {
          phoneCall: 'no',
          howSessionTookPlace: 'VIDEO',
          videoCallReason: 'Remote only',
        },
        undefined,
        'ics-1',
      )
    })

    it('renders the ics-feedback page on GET with form data loaded from session (IN_PERSON_PROBATION_OFFICE)', async () => {
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: {
          didSessionHappen: true,
          howSessionTookPlace: { type: 'IN_PERSON_PROBATION_OFFICE', pdu: 'PDU-South-East' },
        },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(IcsFeedbackHowSessionTookPlacePresenter).toHaveBeenCalledWith(
        'ics-123',
        mockIcsAppointment.sessionMethod,
        mockIcsAppointment.appointmentType,
        {
          phoneCall: 'no',
          howSessionTookPlace: 'IN_PERSON_PROBATION_OFFICE',
          probationDeliveryUnit: 'PDU-South-East',
        },
        undefined,
        'ics-1',
      )
    })

    it('renders the ics-feedback page on GET with form data loaded from session (IN_PERSON_OTHER_LOCATION)', async () => {
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: {
          didSessionHappen: true,
          howSessionTookPlace: {
            type: 'IN_PERSON_OTHER_LOCATION',
            addressLine1: '123 Main St',
            townOrCity: 'London',
            postcode: 'SW1A 1AA',
          },
        },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(IcsFeedbackHowSessionTookPlacePresenter).toHaveBeenCalledWith(
        'ics-123',
        mockIcsAppointment.sessionMethod,
        mockIcsAppointment.appointmentType,
        expect.objectContaining({ phoneCall: 'no', howSessionTookPlace: 'IN_PERSON_OTHER_LOCATION' }),
        undefined,
        'ics-1',
      )
    })

    it('saves submitted form data to session, flashes errors and redirects on invalid POST', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.url = '/ics-feedback/ics-123/did-session-take-place'
      icsFeedbackReq.body = { phoneCall: 'no' } // missing howSessionTookPlace

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.flash).toHaveBeenCalled()
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/did-session-take-place')
      expect(icsFeedbackReq.session.pending).toEqual(expect.objectContaining({ phoneCall: 'no' }))
    })

    it('redirects back to this page when No is selected', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.url = '/ics-feedback/ics-123/did-session-take-place'
      icsFeedbackReq.body = { didSessionTakePlaceAsPlanned: 'no', howSessionTookPlace: 'PHONE', phoneCallReason: '' }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/how-session-took-place')
      expect(icsFeedbackReq.session.pending).toEqual(expect.objectContaining({ didSessionTakePlaceAsPlanned: 'no' }))
      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toBeUndefined()
    })

    it('restores form data from session on GET after failed POST', async () => {
      icsFeedbackReq.session.pending = {
        didSessionTakePlaceAsPlanned: 'no',
        howSessionTookPlace: 'PHONE',
        phoneCallReason: '',
      }

      await appointmentController.didSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(IcsFeedbackHowSessionTookPlacePresenter).toHaveBeenCalledWith(
        'ics-123',
        mockIcsAppointment.sessionMethod,
        mockIcsAppointment.appointmentType,
        { didSessionTakePlaceAsPlanned: 'no', howSessionTookPlace: 'PHONE', phoneCallReason: '' },
        undefined,
        'ics-1',
      )
      expect(icsFeedbackReq.session.pending).toBeUndefined()
    })

    describe('how session took place', () => {
      it.each([
        [
          'phone',
          { sessionTakePlace: 'ByPhone', ByPhone: 'Not able to travel' },
          {
            type: 'PHONE',
            additionalDetails: 'Not able to travel',
          },
        ],
        [
          'video',
          { sessionTakePlace: 'ByVideo', ByVideo: 'Not able to travel' },
          {
            type: 'VIDEO',
            additionalDetails: 'Not able to travel',
          },
        ],
        [
          'probation office',
          { sessionTakePlace: 'InProbationOffice', probationOffice: 'Derby' },
          {
            type: 'IN_PERSON_PROBATION_OFFICE',
            pdu: 'Derby',
          },
        ],
        [
          'another address',
          {
            sessionTakePlace: 'InSomewhereElse',
            addressLine1: '56 Carlisle Road',
            addressLine2: 'Flat 2',
            addressTown: 'London',
            addressCounty: 'Greater London',
            addressPostcode: 'N1 6XE',
          },
          {
            type: 'IN_PERSON_OTHER_LOCATION',
            addressLine1: '56 Carlisle Road',
            addressLine2: 'Flat 2',
            townOrCity: 'London',
            county: 'Greater London',
            postcode: 'N1 6XE',
          },
        ],
      ])('saves %s form fields in the feedback session', async (_method, body, expected) => {
        icsFeedbackReq.body = body
        icsFeedbackReq.session.icsFeedbackSubmission.record = { didSessionHappen: true, didPersonAttend: true }

        await appointmentController.recordHowSessionTookPlace(icsFeedbackReq, icsFeedbackRes)
        expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/session-details')
        expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toEqual(expected)
      })

      it('flashes the renamed field and preserves saved data when validation fails', async () => {
        icsFeedbackReq.url = '/ics-feedback/ics-123/how-session-took-place'
        icsFeedbackReq.body = { sessionTakePlace: 'ByPhone', ByPhone: '' }
        icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace = { type: 'VIDEO' }

        await appointmentController.recordHowSessionTookPlace(icsFeedbackReq, icsFeedbackRes)

        expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toEqual({ type: 'VIDEO' })
        expect(icsFeedbackReq.flash).toHaveBeenCalledWith('ByPhoneError', expect.any(String))
        expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/how-session-took-place')
      })

      it('redisplays the submitted fields after a validation error', async () => {
        const submitted = { sessionTakePlace: 'ByPhone', ByPhone: '' }
        icsFeedbackReq.flash = jest.fn().mockReturnValue([JSON.stringify(submitted)])
        referralService.getReferralInformation.mockResolvedValue(referralInformationInCommunity)
        ;(appointmentService.getIcsFeedbackHowSessionTookPlace as jest.Mock).mockResolvedValue({
          probationOffices: probationOfficesData,
        })

        await appointmentController.showHowSessionTookPlace(icsFeedbackReq, icsFeedbackRes)

        expect(HowSessionTookPlacePresenter).toHaveBeenCalledWith('ics-123', probationOfficesData, submitted, undefined)
      })

      it('redisplays the saved method when returning to the form', async () => {
        icsFeedbackReq.flash = jest.fn().mockReturnValue([])
        referralService.getReferralInformation.mockResolvedValue(referralInformationInCommunity)
        ;(appointmentService.getIcsFeedbackHowSessionTookPlace as jest.Mock).mockResolvedValue({
          probationOffices: probationOfficesData,
        })
        icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace = {
          type: 'IN_PERSON_PROBATION_OFFICE',
          pdu: 'Derby',
        }

        await appointmentController.showHowSessionTookPlace(icsFeedbackReq, icsFeedbackRes)

        expect(HowSessionTookPlacePresenter).toHaveBeenCalledWith(
          'ics-123',
          probationOfficesData,
          expect.objectContaining({ sessionTakePlace: 'InProbationOffice', probationOffice: 'Derby' }),
          undefined,
        )
      })
    })

    it('saves didSessionHappen to session and redirects on valid POST with yes (no prior session)', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = { didSessionTakePlaceAsPlanned: 'yes' }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: {
          didSessionHappen: true,
          howSessionTookPlace: null,
        },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(appointmentService.getIcsFeedbackDidSessionTakePlace).toHaveBeenCalledWith('ics-123', 'ics-1', 'user1')
      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toEqual({ type: 'PHONE' })
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith(`/ics-feedback/ics-123/session-details`)
    })

    it('saves didSessionHappen to session and redirects on valid POST with yes', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = {
        didSessionTakePlaceAsPlanned: 'yes',
        phoneCall: 'yes',
      }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toEqual({ type: 'PHONE' })
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith(`/ics-feedback/ics-123/session-details`)
    })

    it('does not save howSessionTookPlace when No is selected with PHONE details', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = {
        didSessionTakePlaceAsPlanned: 'no',
        howSessionTookPlace: 'PHONE',
        phoneCallReason: 'Video not available',
      }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toBeUndefined()
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/how-session-took-place')
    })

    it('keeps the attendance answer and records the as-planned answer separately when No is selected', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = { didSessionTakePlaceAsPlanned: 'no' }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true, didPersonAttend: true },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.didSessionHappen).toBe(true)
      expect(icsFeedbackReq.session.icsFeedbackSubmission.didSessionTakePlaceAsPlanned).toBe(false)
    })

    it('records the as-planned answer without changing attendance when Yes is selected', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = { didSessionTakePlaceAsPlanned: 'yes' }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.didSessionHappen).toBe(true)
      expect(icsFeedbackReq.session.icsFeedbackSubmission.didSessionTakePlaceAsPlanned).toBe(true)
    })

    it('does not save howSessionTookPlace when No is selected with VIDEO details', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = {
        didSessionTakePlaceAsPlanned: 'no',
        howSessionTookPlace: 'VIDEO',
        videoCallReason: 'Teams only',
      }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toBeUndefined()
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/how-session-took-place')
    })

    it('does not save howSessionTookPlace when No is selected with IN_PERSON_PROBATION_OFFICE details', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = {
        didSessionTakePlaceAsPlanned: 'no',
        howSessionTookPlace: 'IN_PERSON_PROBATION_OFFICE',
        probationDeliveryUnit: 'PDU-123',
      }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toBeUndefined()
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/how-session-took-place')
    })

    it('does not save howSessionTookPlace when No is selected with IN_PERSON_OTHER_LOCATION details', async () => {
      icsFeedbackReq.method = 'POST'
      icsFeedbackReq.body = {
        didSessionTakePlaceAsPlanned: 'no',
        howSessionTookPlace: 'IN_PERSON_OTHER_LOCATION',
        addressLine1: '56 Carlisle Road',
        addressLine2: '',
        townOrCity: 'London',
        county: '',
        postcode: 'N1 6XE',
      }
      icsFeedbackReq.session.icsFeedbackSubmission = {
        record: { didSessionHappen: true },
        caseReferenceId: 'ics-123',
        appointmentId: 'ics-1',
      }

      await appointmentController.recordDidSessionTakePlace(icsFeedbackReq, icsFeedbackRes)

      expect(icsFeedbackReq.session.icsFeedbackSubmission.record.howSessionTookPlace).toBeUndefined()
      expect(icsFeedbackRes.redirect).toHaveBeenCalledWith('/ics-feedback/ics-123/how-session-took-place')
    })
  })

  describe('viewChangeSessionDetails', () => {
    let viewChangeReq: Request
    let viewChangeRes: Response

    beforeEach(() => {
      viewChangeReq = {
        params: { referralId: caseRefId, icsId: mockIcsId },
        session: {},
        flash: jest.fn(),
      } as unknown as Request

      viewChangeRes = {
        locals: { user: { username: 'user1' }, content: {} },
        render: jest.fn(),
        redirect: jest.fn(),
      } as unknown as Response
    })

    it('should call getIcsById and render the view-change session details page', async () => {
      jest.spyOn(appointmentService, 'getIcsById').mockResolvedValue(mockAppointmentIcsResponse)

      await appointmentController.viewChangeSessionDetails(viewChangeReq, viewChangeRes)

      expect(appointmentService.getIcsById).toHaveBeenCalledWith(caseRefId, mockIcsId, 'user1')
      expect(ViewChangeSessionDetailsPresenter).toHaveBeenCalledWith(mockAppointmentIcsResponse, caseRefId, mockIcsId)
      expect(ViewChangeSessionDetailsPresenter.prototype.renderPage).toHaveBeenCalledWith(viewChangeRes)
    })
  })

  describe('How they tried to contact the person', () => {
    let caseReferenceId = ''
    const username = 'username'
    beforeEach(() => {
      caseReferenceId = randomUUID()
      req = {
        ...req,
        url: `/ics-feedback/${caseReferenceId}/how-they-tried-to-contact-the-person`,
        session: {
          icsFeedbackSubmission: {
            caseReferenceId,
            record: {
              didSessionHappen: false,
              didPersonAttend: false,
            },
          },
        },
        params: { caseRefId: caseReferenceId },
        locals: {
          user: username,
          content: {
            pageHeader:
              'How did you try to contact {{ firstname }} and what do you know about why they did not attend?',
            feedbackForm: {
              textarea: {
                id: 'howTheyTriedToContactThePerson',
                name: 'howTheyTriedToContactThePerson',
                label: 'How did you try to contact {{ firstname }} and what do you know about why they did not attend?',
                hint: 'Include when you tried to contact them and how many times.',
                error:
                  'Enter how you tried to contact {{ first name }} and what you know about why they did not attend ',
                rows: '5',
              },
              submitButtonText: 'Continue',
            },
            backLink: '/ics-feedback/{{ id }}/attendance',
          },
        },
      } as unknown as Request
      jest
        .spyOn(appointmentService, 'getIcsFeedbackHowTheyTriedToContactThePerson')
        .mockResolvedValue({ referralFirstName: mockAppointmentIcsResponse.referralFirstName })
    })
    test.each([
      {
        description: 'saved answers when returning from CYA',
        flashedValues: [],
        expectedAnswers: {
          howTheyTriedToContactThePerson: 'Called twice',
          reasonsTheyDidNotAttend: 'They were unwell',
        },
      },
      {
        description: 'submitted answers, including cleared fields, after failed validation',
        flashedValues: [
          JSON.stringify({
            howTheyTriedToContactThePerson: 'Sent a text message',
            reasonsTheyDidNotAttend: '',
          }),
        ],
        expectedAnswers: {
          howTheyTriedToContactThePerson: 'Sent a text message',
          reasonsTheyDidNotAttend: '',
        },
      },
    ])('renders $description', async ({ flashedValues, expectedAnswers }) => {
      req.session.icsFeedbackSubmission.record.howTheyTriedToContactThePerson = 'Called twice'
      req.session.icsFeedbackSubmission.record.reasonsTheyDidNotAttend = 'They were unwell'
      req.flash = jest.fn().mockReturnValue(flashedValues)

      await appointmentController.howTheyTriedToContactThePerson(req, res)

      expect(HowTheyTriedToContactThePersonPresenter).toHaveBeenCalledWith(
        caseReferenceId,
        mockAppointmentIcsResponse.referralFirstName,
        expectedAnswers,
      )
    })
    test('empty form data', async () => {
      req.body = {}
      await appointmentController.recordHowTheyTriedToContactThePerson(req, res)
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseReferenceId}/how-they-tried-to-contact-the-person`)
      expect(req.flash).toHaveBeenCalledWith(
        'howTheyTriedToContactThePersonError',
        'Enter how you tried to contact them',
      )
      expect(req.flash).toHaveBeenCalledWith('reasonsTheyDidNotAttendError', 'Enter a reason they did not attend')
    })
    test('empty text', async () => {
      req.body = { howTheyTriedToContactThePerson: '', reasonsTheyDidNotAttend: 'Reason provided' }
      await appointmentController.recordHowTheyTriedToContactThePerson(req, res)
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseReferenceId}/how-they-tried-to-contact-the-person`)
      expect(req.flash).toHaveBeenCalledWith(
        'howTheyTriedToContactThePersonError',
        'Enter how you tried to contact them',
      )
    })
    test('missing reason why they did not attend', async () => {
      req.body = { howTheyTriedToContactThePerson: 'Called twice', reasonsTheyDidNotAttend: '' }
      await appointmentController.recordHowTheyTriedToContactThePerson(req, res)
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseReferenceId}/how-they-tried-to-contact-the-person`)
      expect(req.flash).toHaveBeenCalledWith('reasonsTheyDidNotAttendError', 'Enter a reason they did not attend')
    })
    test('too much text', async () => {
      req.body = {
        howTheyTriedToContactThePerson: new Array(401).fill('a').join(''),
        reasonsTheyDidNotAttend: 'Reason provided',
      }
      await appointmentController.recordHowTheyTriedToContactThePerson(req, res)
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseReferenceId}/how-they-tried-to-contact-the-person`)
      expect(req.flash).toHaveBeenCalledWith(
        'howTheyTriedToContactThePersonError',
        'How you tried to contact them must be 400 characters or less',
      )
    })
    test('happy path', async () => {
      req.body = {
        howTheyTriedToContactThePerson: new Array(400).fill('a').join(''),
        reasonsTheyDidNotAttend: 'Reason provided',
      }
      await appointmentController.recordHowTheyTriedToContactThePerson(req, res)
      expect(req.flash).not.toHaveBeenCalled()
      expect(req.session.icsFeedbackSubmission.record).toMatchObject({
        howTheyTriedToContactThePerson: new Array(400).fill('a').join(''),
        reasonsTheyDidNotAttend: 'Reason provided',
      })
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseReferenceId}/check-answers`)
    })
    test('redirect when case reference id is different from the session', async () => {
      req.params.caseRefId = caseRefId
      await appointmentController.howTheyTriedToContactThePerson(req, res)
      expect(req.session.icsFeedbackSubmission).toBeUndefined()
      expect(res.redirect).toHaveBeenCalledWith(`/progress/${caseRefId}`)
      expect(req.flash).not.toHaveBeenCalled()
    })
    test('redirect when session data is missing', async () => {
      delete req.session.icsFeedbackSubmission
      await appointmentController.howTheyTriedToContactThePerson(req, res)
      expect(res.redirect).toHaveBeenCalledWith(`/progress/${caseReferenceId}`)
      expect(req.flash).not.toHaveBeenCalled()
    })
  })

  describe('submitIdentifiedAdditionalNeeds', () => {
    beforeEach(() => {
      appointmentService.getIcsFeedbackIdentifiedAdditionalNeeds = jest
        .fn()
        .mockResolvedValue({ referralFirstName: 'Alex' })
      req.params = { caseRefId }
      req.session.icsFeedbackSubmission = {
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
        record: { didSessionHappen: true },
      }
    })

    test.each([
      [{ didYouIdentify: 'Yes', identifyDetails: 'Help with reading' }, 'Help with reading'],
      [{ didYouIdentify: 'No', identifyDetails: '' }, null],
    ])('saves the answer for %j', async (body, expected) => {
      req.body = body
      await appointmentController.submitIdentifiedAdditionalNeeds(req, res)
      expect(req.session.icsFeedbackSubmission.newlyIdentifiedAdditionalSupportNeeds).toBe(expected)
      expect(res.redirect).toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/next-steps`)
    })

    test('does not save an answer when no radio is selected', async () => {
      req.body = { identifyDetails: '' }
      await appointmentController.submitIdentifiedAdditionalNeeds(req, res)
      expect(req.session.icsFeedbackSubmission).not.toHaveProperty('newlyIdentifiedAdditionalSupportNeeds')
      expect(res.redirect).not.toHaveBeenCalledWith(`/ics-feedback/${caseRefId}/next-steps`)
    })
  })

  describe('checkIcsFeedback', () => {
    let icsFeedbackCheckReq: Request
    let icsFeedbackCheckRes: Response

    beforeEach(() => {
      IcsFeedbackCheckYourAnswersPresenter.prototype.renderPage = jest.fn()

      icsFeedbackCheckReq = {
        params: { caseRefId: 'AB1234CD' },
        session: { icsFeedbackSubmission: null },
        method: 'GET',
        body: {},
        flash: jest.fn(),
      } as unknown as Request

      icsFeedbackCheckRes = {
        locals: { user: { username: 'user1' }, content: IcsFeedbackCheckContentFactory.build() },
        render: jest.fn(),
        redirect: jest.fn(),
      } as unknown as Response
    })

    it('redirects to progress page if no feedback submission in session', async () => {
      await appointmentController.checkIcsFeedback(icsFeedbackCheckReq, icsFeedbackCheckRes)

      expect(icsFeedbackCheckReq.session.icsFeedbackSubmission).toBeNull()
      expect(icsFeedbackCheckRes.redirect).toHaveBeenCalledWith('/progress/AB1234CD')
    })

    it('renders the check your answers page with presenter if feedback submission exists in session', async () => {
      jest.spyOn(appointmentService, 'getIcsFeedbackCheckAnswers').mockResolvedValue({
        referralFirstName: mockAppointmentIcsResponse.referralFirstName,
        appointmentIcsId: mockAppointmentIcsResponse.appointmentIcsId,
      })
      ;(appointmentService.getIcsFeedbackDidSessionTakePlace as jest.Mock).mockResolvedValue({
        appointmentType: 'INITIAL_CONTACT_SESSION',
      })
      const mockSubmission = {
        record: {
          didSessionHappen: true,
          howSessionTookPlace: { type: 'PHONE' as const, additionalDetails: 'Video not available' },
        },
        caseReferenceId: 'AB1234CD',
        appointmentId: 'ics-1',
      }

      icsFeedbackCheckReq.session.icsFeedbackSubmission = mockSubmission

      await appointmentController.checkIcsFeedback(icsFeedbackCheckReq, icsFeedbackCheckRes)

      expect(IcsFeedbackCheckYourAnswersPresenter).toHaveBeenCalledWith(
        mockSubmission,
        'AB1234CD',
        mockAppointmentIcsResponse.referralFirstName,
        'INITIAL_CONTACT_SESSION',
      )
      expect(appointmentService.getIcsFeedbackDidSessionTakePlace).toHaveBeenCalledWith(
        'AB1234CD',
        'ics-1',
        expect.anything(),
      )
      expect(IcsFeedbackCheckYourAnswersPresenter.prototype.renderPage).toHaveBeenCalledWith(icsFeedbackCheckRes)
    })

    it('submits feedback for the selected ICS appointment and redirects to appointments', async () => {
      jest.spyOn(appointmentService, 'submitIcsFeedback').mockResolvedValue(undefined)
      const username = 'user1'
      const mockSubmission = {
        record: {
          didSessionHappen: true,
          howSessionTookPlace: { type: 'PHONE' as const, additionalDetails: 'Video not available' },
        },
        caseReferenceId: caseRefId,
        appointmentId: 'ics-1',
      }
      icsFeedbackCheckReq.method = 'POST'
      icsFeedbackCheckReq.params.caseRefId = caseRefId
      icsFeedbackCheckReq.session.icsFeedbackSubmission = mockSubmission

      await appointmentController.submitFeedback(icsFeedbackCheckReq, icsFeedbackCheckRes)

      expect(appointmentService.submitIcsFeedback).toHaveBeenCalledWith(
        caseRefId,
        mockSubmission.appointmentId,
        mockSubmission,
        username,
      )
      expect(icsFeedbackCheckReq.session.icsFeedbackSubmission).toBeFalsy()
      expect(icsFeedbackCheckReq.session.appointmentFeedbackMessage).toEqual({
        caseReference: caseRefId,
      })
      expect(icsFeedbackCheckRes.redirect).toHaveBeenCalledWith(`/referral/${caseRefId}/appointments`)
    })

    it.each([
      [caseRefId, mockIcsId, true],
      ['OTHER123', mockIcsId, false],
      [caseRefId, randomUUID(), false],
    ])(
      'returns to appointments only for the matching retrospective booking (%s, %s)',
      async (caseReference, appointmentIcsId, matchesBooking) => {
        icsFeedbackCheckReq.session.icsFeedbackSubmission = {
          caseReferenceId: caseRefId,
          appointmentId: mockIcsId,
          record: { didSessionHappen: true },
        }
        icsFeedbackCheckReq.session.retrospectiveBooking = { caseReference, appointmentIcsId }

        await appointmentController.submitFeedback(icsFeedbackCheckReq, icsFeedbackCheckRes)

        expect(appointmentService.submitIcsFeedback).toHaveBeenCalledWith(
          caseRefId,
          mockIcsId,
          expect.objectContaining({ caseReferenceId: caseRefId }),
          'user1',
        )
        expect(icsFeedbackCheckReq.session.icsFeedbackSubmission).toBeUndefined()
        expect(icsFeedbackCheckRes.redirect).toHaveBeenCalledWith(
          matchesBooking ? `/referral/${caseRefId}/appointments` : `/progress/${caseRefId}`,
        )
        if (matchesBooking) {
          expect(icsFeedbackCheckReq.session.retrospectiveBooking).toBeUndefined()
          expect(icsFeedbackCheckReq.session.referralProgressBanner).toBeUndefined()
          expect(icsFeedbackCheckReq.session.createdAppointmentMessage).toEqual({
            title: 'Session feedback submitted',
            message: 'The ICS is now complete.',
          })
        } else {
          expect(icsFeedbackCheckReq.session.createdAppointmentMessage).toBeUndefined()
          expect(icsFeedbackCheckReq.session.appointmentFeedbackMessage).toBeUndefined()
        }
      },
    )

    it('retains the retrospective booking and feedback for retry when submission fails', async () => {
      const feedbackError = new Error('Feedback submission failed')
      jest.spyOn(appointmentService, 'submitIcsFeedback').mockRejectedValue(feedbackError)
      const booking = { caseReference: caseRefId, appointmentIcsId: mockIcsId }
      const feedback = { caseReferenceId: caseRefId, appointmentId: 'ics-1', record: { didSessionHappen: true } }
      icsFeedbackCheckReq.session.retrospectiveBooking = booking
      icsFeedbackCheckReq.session.icsFeedbackSubmission = feedback

      await expect(appointmentController.submitFeedback(icsFeedbackCheckReq, icsFeedbackCheckRes)).rejects.toBe(
        feedbackError,
      )

      expect(icsFeedbackCheckReq.session.retrospectiveBooking).toEqual(booking)
      expect(icsFeedbackCheckReq.session.icsFeedbackSubmission).toEqual(feedback)
      expect(icsFeedbackCheckReq.session.createdAppointmentMessage).toBeUndefined()
      expect(icsFeedbackCheckRes.redirect).not.toHaveBeenCalled()
      expect(appointmentService.submitAppointment).not.toHaveBeenCalled()
    })

    it('returns to progress without submitting when the session has no selected appointment', async () => {
      await appointmentController.submitFeedback(icsFeedbackCheckReq, icsFeedbackCheckRes)

      expect(appointmentService.getIcsFeedbackCheckAnswers).not.toHaveBeenCalled()
      expect(appointmentService.submitIcsFeedback).not.toHaveBeenCalled()
      expect(icsFeedbackCheckRes.redirect).toHaveBeenCalledWith(`/progress/${caseRefId}`)
    })
  })
})

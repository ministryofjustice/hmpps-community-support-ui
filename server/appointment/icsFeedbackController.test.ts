import { IcsAppointmentDetailsBffDto, IcsFeedbackSubmissionResponse } from '@community-support-api'
import { Request, Response } from 'express'
import IcsFeedbackController from './icsFeedbackController'
import AppointmentService from '../services/AppointmentService'
import ViewSessionFeedbackPresenter from './view-session-feedback/ViewSessionFeedbackPresenter'
import ViewSessionDetailsPresenter from './view-session-feedback/ViewSessionDetailsPresenter'

jest.mock('../services/AppointmentService')
jest.mock('./view-session-feedback/ViewSessionFeedbackPresenter')
jest.mock('./view-session-feedback/ViewSessionDetailsPresenter')

describe('IcsFeedbackController', () => {
  let req: Partial<Request>
  let res: Partial<Response>
  let controller: IcsFeedbackController
  let appointmentService: jest.Mocked<AppointmentService>

  const renderPage = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()

    appointmentService = {
      getIcsSessionFeedback: jest.fn(),
      getIcsSessionDetails: jest.fn(),
    } as unknown as jest.Mocked<AppointmentService>

    controller = new IcsFeedbackController(appointmentService)

    req = { params: {}, query: {}, session: {} } as unknown as Request
    res = { locals: { user: { username: 'username' } } } as unknown as Response
    ;(ViewSessionFeedbackPresenter as jest.Mock).mockImplementation(() => ({
      renderPage,
    }))
    ;(ViewSessionDetailsPresenter as jest.Mock).mockImplementation(() => ({
      renderPage,
    }))
  })

  describe('viewFeedback', () => {
    const caseRefId = 'AB1234CD'
    const icsFeedbackId = 'feedback-123'

    const mockFeedback: IcsFeedbackSubmissionResponse = {
      id: '',
      appointmentIcsId: '',
      recordSessionDidSessionHappen: true,
      recordSessionDidPersonAttend: true,
      recordSessionNotHappenReason: undefined,
      recordSessionHowTheyTriedToContactThePerson: undefined,
      recordSessionReasonsTheyDidNotAttend: undefined,
      createdAt: '',
    }

    it('renders feedback page when a valid icsFeedbackId is provided', async () => {
      req.params = { caseRefId, icsFeedbackId }

      appointmentService.getIcsSessionFeedback.mockResolvedValue(mockFeedback)

      await controller.viewFeedback(req as Request, res as Response)

      expect(appointmentService.getIcsSessionFeedback).toHaveBeenCalledWith(icsFeedbackId, 'username')
      expect(ViewSessionFeedbackPresenter).toHaveBeenCalledWith(mockFeedback, caseRefId, undefined)
      expect(renderPage).toHaveBeenCalledWith(res)
    })

    it.each([
      ['appointments', 'appointments'],
      ['https://evil.example', undefined],
    ])('maps from=%s to return target %s', async (from, expected) => {
      req.params = { caseRefId, icsFeedbackId }
      req.query = { from }
      appointmentService.getIcsSessionFeedback.mockResolvedValue(mockFeedback)

      await controller.viewFeedback(req as Request, res as Response)

      expect(ViewSessionFeedbackPresenter).toHaveBeenCalledWith(mockFeedback, caseRefId, expected)
    })

    it('throws when no icsFeedbackId is provided', async () => {
      req.params = { caseRefId, icsFeedbackId: '' }

      await expect(controller.viewFeedback(req as Request, res as Response)).rejects.toThrow(
        'No feedback exists for this appointment',
      )

      expect(appointmentService.getIcsSessionFeedback).not.toHaveBeenCalled()
    })
  })

  describe('viewSessionDetails', () => {
    const caseRefId = 'AB1234CD'
    const icsId = 'ics-123'

    it('renders the session details page with appointment details', async () => {
      const details = { icsFeedbackId: 'feedback-123' } as IcsAppointmentDetailsBffDto
      req.params = { caseRefId, icsId }
      appointmentService.getIcsSessionDetails.mockResolvedValue(details)

      await controller.viewSessionDetails(req as Request, res as Response)

      expect(appointmentService.getIcsSessionDetails).toHaveBeenCalledWith(caseRefId, icsId, 'username')
      expect(ViewSessionDetailsPresenter).toHaveBeenCalledWith(details, caseRefId, icsId, undefined)
      expect(renderPage).toHaveBeenCalledWith(res)
    })

    it('throws when no icsId is provided', async () => {
      req.params = { caseRefId, icsId: '' }

      await expect(controller.viewSessionDetails(req as Request, res as Response)).rejects.toThrow(
        'No details exists for this appointment',
      )

      expect(appointmentService.getIcsSessionDetails).not.toHaveBeenCalled()
    })
  })
})

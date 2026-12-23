import { Request, Response } from 'express'
import ViewSessionFeedbackPresenter from './view-session-feedback/ViewSessionFeedbackPresenter'
import AppointmentService from '../services/AppointmentService'
import ViewSessionDetailsPresenter from './view-session-feedback/ViewSessionDetailsPresenter'
import { parseViewSessionReturnTo, RETURN_TO_QUERY_PARAM } from './view-session-feedback/ViewSessionLayoutPresenter'

class IcsFeedbackController {
  constructor(private readonly appointmentService: AppointmentService) {}

  async viewFeedback(req: Request, res: Response): Promise<void> {
    const { caseRefId, icsFeedbackId } = req.params as { caseRefId: string; icsFeedbackId: string }
    const { username } = res.locals.user

    if (!icsFeedbackId) {
      throw new Error('No feedback exists for this appointment')
    }

    const icsFeedbackSubmissionResponse = await this.appointmentService.getIcsSessionFeedback(icsFeedbackId, username)
    const presenter = new ViewSessionFeedbackPresenter(
      icsFeedbackSubmissionResponse,
      caseRefId,
      parseViewSessionReturnTo(req.query[RETURN_TO_QUERY_PARAM]),
    )

    return presenter.renderPage(res)
  }

  async viewSessionDetails(req: Request, res: Response): Promise<void> {
    const { caseRefId, icsId } = req.params as { caseRefId: string; icsId: string }
    const { username } = res.locals.user

    if (!icsId) {
      throw new Error('No details exists for this appointment')
    }

    const icsDetailSubmissionResponse = await this.appointmentService.getIcsSessionDetails(caseRefId, icsId, username)

    const presenter = new ViewSessionDetailsPresenter(
      icsDetailSubmissionResponse,
      caseRefId,
      icsId,
      parseViewSessionReturnTo(req.query[RETURN_TO_QUERY_PARAM]),
    )

    return presenter.renderPage(res)
  }
}

export default IcsFeedbackController

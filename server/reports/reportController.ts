import { Request, Response } from 'express'
import ReportsPresenter from './reportsPresenter'
import ReportService, { ReportBffResponse } from '../services/ReportService'

export default class ReportController {
  constructor(private readonly reportService: ReportService) {}

  async showLanding(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const reportResponse: ReportBffResponse = await this.reportService.getReports(caseReference, username)
    const presenter = new ReportsPresenter(caseReference, reportResponse)
    return presenter.renderPage(res)
  }
}

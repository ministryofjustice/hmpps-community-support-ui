import { Request, Response } from 'express'
import ReportsPresenter from './reportsPresenter'
import ReportService, { ReportBffResponse } from '../services/ReportService'
import StartCJSPresenter from './startCJSPresenter'

export default class ReportController {
  constructor(private readonly reportService: ReportService) {}

  async showLanding(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const reportResponse: ReportBffResponse = await this.reportService.getReports(caseReference, username)
    const presenter = new ReportsPresenter(caseReference, reportResponse)
    return presenter.renderPage(res)
  }

  async startCJSReport(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const { firstName } = await this.reportService.getStartJusticeCapitalSurvey(caseReference, username)
    const presenter = new StartCJSPresenter(caseReference, firstName)
    return presenter.renderPage(res)
  }
}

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

  startCJSReport(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    // const { username } = res.locals.user
    const { firstName } = { firstName: 'Alex' }
    const presenter = new StartCJSPresenter(caseReference, firstName)
    try {
      return presenter.renderPage(res)
    } catch (e) {
      console.log(JSON.stringify(e, null, 2))
      if (e instanceof Error) {
        res.send(e.message)
      } else {
        res.send('error')
      }
      return ((): void => {})()
    }
  }
}

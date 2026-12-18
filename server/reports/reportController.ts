import { Request, Response } from 'express'
import ReportsPresenter from './reportsPresenter'
import ReportService, { ReportBffResponse } from '../services/ReportService'
import StartJCSPresenter from './startJCSPresenter'
import SurveyQuestionsPresenter from './surveyQuestionsPresenter'

export default class ReportController {
  constructor(private readonly reportService: ReportService) {}

  async showLanding(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const reportResponse: ReportBffResponse = await this.reportService.getReports(caseReference, username)
    const presenter = new ReportsPresenter(caseReference, reportResponse)
    return presenter.renderPage(res)
  }

  async startJCSReport(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const { firstName } = await this.reportService.getStartJusticeCapitalSurvey(caseReference, username)
    const presenter = new StartJCSPresenter(caseReference, firstName)
    return presenter.renderPage(res)
  }

  async runSurvey(req: Request, res: Response) {
    const { caseReference, survey, group } = req.params as { caseReference: string; survey: string; group: string }
    const { username } = res.locals.user
    const groupId = parseInt(group, 10)
    const questions = await this.reportService.getSurveyQuestions(caseReference, survey, groupId, username)
    const presenter = new SurveyQuestionsPresenter(caseReference, questions)
    return presenter.renderPage(res)
  }
}

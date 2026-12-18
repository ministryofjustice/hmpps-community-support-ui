import { Request, Response } from 'express'
import ReportsPresenter from './reportsPresenter'
import ReportService, { ReportBffResponse } from '../services/ReportService'
import StartJCSPresenter from './startJCSPresenter'
import SurveyQuestionsPresenter from './surveyQuestionsPresenter'
import { validateRequestBodyAgainstSchema } from '../validation/validationUtils'
import { EmptyValueError, surveyAnwsersFormDataSchema } from '../validation/SurveyAnwersFormData'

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
    const questionsGroup = await this.reportService.getSurveyQuestions(caseReference, survey, groupId, username)

    const questionIdsInGroup = questionsGroup.questions.map(({ id }) => id)

    const getSessionResponse = (questionId: string): string | undefined => {
      if (!req.session.reportData) {
        return undefined
      }
      const found = req.session.reportData.find(item => item.questionId === questionId)
      if (!found) {
        return undefined
      }
      return found.response
    }

    const existingSessionAnswers: Record<string, string> = Object.fromEntries(
      questionIdsInGroup
        .map(id => [id, getSessionResponse(id)] as [string, string])
        .filter(([_, value]) => value !== undefined),
    )

    const existingAnswers: Record<string, string> = {
      ...existingSessionAnswers,
      ...JSON.parse(req.flash('value').at(0) || '{}'),
    }

    // The validation schema uses 'Empty' as a placeholder; swap in the question's own error text
    const questionErrors: Record<string, string> = Object.fromEntries(
      questionsGroup.questions.map(question => [question.id, question.errorMessage]),
    )

    req.flash('questions') // clear flash
    req.flash('questions', JSON.stringify(questionIdsInGroup)) // populate the flash

    const resolveError = (questionId: string, text: string) =>
      text === EmptyValueError ? questionErrors[questionId] : text

    const errorMessages: Record<string, string> = Object.fromEntries(
      Object.entries(res.locals.errors.messages).map(([key, { text }]) => [key, resolveError(key, text)]),
    )
    res.locals.errors.list = res.locals.errors.list.map(item => ({
      ...item,
      text: resolveError(item.href.slice(1), item.text),
    }))

    const presenter = new SurveyQuestionsPresenter(caseReference, questionsGroup, existingAnswers, errorMessages)
    return presenter.renderPage(res)
  }

  async submitSurveyAnswers(req: Request, res: Response) {
    const { caseReference, survey } = req.params as { caseReference: string; survey: string }
    const questionIds: string[] = JSON.parse(req.flash('questions').at(0) || '[]')
    validateRequestBodyAgainstSchema(surveyAnwsersFormDataSchema(questionIds), req, res, data => {
      const submittedAnswers = Object.entries(data)
        .filter(([key]) => key !== 'next')
        .map(([questionId, value]) => ({
          questionId,
          response: value,
        }))
      req.session.reportData = (req.session.reportData || []).concat(submittedAnswers)
      if (!data.next) {
        // CYA page link here -- Francis
        return res.redirect(`/`)
      }
      return res.redirect(`/referral/${caseReference}/report/${survey}/${data.next}`)
    })
  }
}

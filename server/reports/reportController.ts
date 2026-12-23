import { Request, Response } from 'express'
import createError from 'http-errors'
import ReportsPresenter from './reportsPresenter'
import ReportService, { ReportBffResponse } from '../services/ReportService'
import StartJCSPresenter from './startJCSPresenter'
import SurveyQuestionsPresenter from './surveyQuestionsPresenter'
import { validateRequestBodyAgainstSchema } from '../validation/validationUtils'
import { EmptyValueError, surveyAnwsersFormDataSchema } from '../validation/SurveyAnwersFormData'
import DttCheckYourAnswersPresenter from './dttCheckYourAnswersPresenter'
import DttSubmissionPresenter from './dttSubmissionPresenter'
import { buildDttSubmission, firstIncompleteGroup } from './dttReview'
import pageRoutes from '../routes/pageRoutes'
import { globalContent } from '../../assets/content/GlobalContent'

export default class ReportController {
  constructor(private readonly reportService: ReportService) {}

  async showSubmission(req: Request, res: Response) {
    const { caseReference, submissionId } = req.params as { caseReference: string; submissionId: string }
    try {
      const submission = await this.reportService.getDttSubmission(
        caseReference,
        submissionId,
        res.locals.user.username,
      )
      return new DttSubmissionPresenter(caseReference, submission).renderPage(res)
    } catch (error) {
      if (error.responseStatus === 404) throw createError(404, 'Survey submission not found')
      throw error
    }
  }

  async showLanding(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const reportResponse: ReportBffResponse = await this.reportService.getReports(caseReference, username)
    const submitted = req.session.reportSubmitted?.caseReference === caseReference
    const submissionId = submitted ? req.session.reportSubmitted.submissionId : undefined
    if (submitted) delete req.session.reportSubmitted
    const presenter = new ReportsPresenter(caseReference, reportResponse, submitted, submissionId)
    return presenter.renderPage(res)
  }

  async startJCSReport(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const { firstName } = await this.reportService.getStartJusticeCapitalSurvey(caseReference, username)
    const presenter = new StartJCSPresenter(caseReference, firstName, this.takeNotice(req, caseReference))
    return presenter.renderPage(res)
  }

  async runSurvey(req: Request, res: Response) {
    const { caseReference, survey, group } = req.params as { caseReference: string; survey: string; group: string }
    const { username } = res.locals.user
    if (survey !== 'jcs' || !/^[1-9]\d*$/.test(group) || !Number.isSafeInteger(Number(group))) {
      return this.restart(req, res, caseReference)
    }
    const checkAnswers = await this.reportService.getDttCheckAnswers(caseReference, username)
    const draft = req.session.reportData
    if (
      draft?.caseReference === caseReference &&
      draft.survey === survey &&
      draft.versionId !== checkAnswers.versionId
    ) {
      delete req.session.reportData
      return this.restart(req, res, caseReference, 'versionChanged')
    }
    if (draft?.caseReference !== caseReference || draft.survey !== survey) {
      req.flash('value')
      req.session.reportData = { caseReference, survey, versionId: checkAnswers.versionId, answers: [] }
    }
    const editing = req.query.change === 'true'
    if (editing && !(await this.loadReview(req, res, caseReference))) return undefined
    const groupId = parseInt(group, 10)
    const questionsGroup = await this.reportService.getSurveyQuestions(caseReference, survey, groupId, username)

    const questionIdsInGroup = questionsGroup.questions.map(({ id }) => id)

    const getSessionResponse = (questionId: string): string | undefined => {
      if (!req.session.reportData) {
        return undefined
      }
      const found = req.session.reportData.answers.find(item => item.questionId === questionId)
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

    const resolveError = (questionId: string, text: string) =>
      text === EmptyValueError ? questionErrors[questionId] : text

    const errorMessages: Record<string, string> = Object.fromEntries(
      Object.entries(res.locals.errors.messages).map(([key, { text }]) => [key, resolveError(key, text)]),
    )
    res.locals.errors.list = res.locals.errors.list.map(item => ({
      ...item,
      text: resolveError(item.href.slice(1), item.text),
    }))

    const presenter = new SurveyQuestionsPresenter(
      caseReference,
      questionsGroup,
      existingAnswers,
      errorMessages,
      editing,
      this.takeNotice(req, caseReference),
    )
    return presenter.renderPage(res)
  }

  async submitSurveyAnswers(req: Request, res: Response) {
    const { caseReference, survey, group } = req.params as { caseReference: string; survey: string; group: string }
    const { username } = res.locals.user
    const draft = req.session.reportData
    if (
      survey !== 'jcs' ||
      !/^[1-9]\d*$/.test(group) ||
      !Number.isSafeInteger(Number(group)) ||
      draft?.caseReference !== caseReference ||
      draft.survey !== survey
    ) {
      return this.restart(req, res, caseReference)
    }
    const checkAnswers = await this.reportService.getDttCheckAnswers(caseReference, username)
    if (draft.versionId !== checkAnswers.versionId) {
      delete req.session.reportData
      return this.restart(req, res, caseReference, 'versionChanged')
    }
    const editing = req.query.change === 'true'
    if (editing && !(await this.loadReview(req, res, caseReference))) return undefined
    const questionsGroup = await this.reportService.getSurveyQuestions(caseReference, survey, Number(group), username)
    const questionIds = questionsGroup.questions.map(question => question.id)
    return validateRequestBodyAgainstSchema(
      surveyAnwsersFormDataSchema(questionIds, questionsGroup.questions),
      req,
      res,
      data => {
        const submittedAnswers = questionIds.map(questionId => ({ questionId, response: data[questionId] }))
        draft.answers = draft.answers
          .filter(answer => !questionIds.includes(answer.questionId))
          .concat(submittedAnswers)
        if (editing || questionsGroup.next === null || questionsGroup.next === undefined) {
          return res.redirect(pageRoutes.reports.checkYourAnswers.url({ caseReference }))
        }
        return res.redirect(
          pageRoutes.reports.justiceCapitalSurvey.url({ caseReference, survey, group: questionsGroup.next }),
        )
      },
    )
  }

  async showCheckYourAnswers(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const review = await this.loadReview(req, res, caseReference)
    if (!review) return undefined
    return new DttCheckYourAnswersPresenter(caseReference, review, req.session.reportData.answers).renderPage(res)
  }

  async submitCheckYourAnswers(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const review = await this.loadReview(req, res, caseReference)
    if (!review) return undefined
    const submission = await this.reportService.submitDtt(
      caseReference,
      buildDttSubmission(review, req.session.reportData.answers),
      res.locals.user.username,
    )
    delete req.session.reportData
    req.session.reportSubmitted = { caseReference, submissionId: submission.id }
    return res.redirect(pageRoutes.reports.landing.url({ caseReference }))
  }

  private async loadReview(req: Request, res: Response, caseReference: string) {
    const draft = req.session.reportData
    if (!draft || draft.caseReference !== caseReference || draft.survey !== 'jcs') {
      this.restart(req, res, caseReference)
      return undefined
    }
    const review = await this.reportService.getDttReview(caseReference, res.locals.user.username)
    if (draft.versionId !== review.versionId) {
      delete req.session.reportData
      this.restart(req, res, caseReference, 'versionChanged')
      return undefined
    }
    const incompleteGroup = firstIncompleteGroup(review, draft.answers)
    if (incompleteGroup !== undefined) {
      req.flash(`reportNotice:${caseReference}`, globalContent.referral.id.report.checkYourAnswers.incomplete)
      res.redirect(
        pageRoutes.reports.justiceCapitalSurvey.url({ caseReference, survey: 'jcs', group: incompleteGroup }),
      )
      return undefined
    }
    return review
  }

  private restart(
    req: Request,
    res: Response,
    caseReference: string,
    reason: 'expired' | 'versionChanged' = 'expired',
  ) {
    req.flash(`reportNotice:${caseReference}`, globalContent.referral.id.report.checkYourAnswers[reason])
    return res.redirect(pageRoutes.reports.justiceCapitalSurveyStart.url({ caseReference }))
  }

  private takeNotice(req: Request, caseReference: string) {
    return req.flash(`reportNotice:${caseReference}`).at(0)
  }
}

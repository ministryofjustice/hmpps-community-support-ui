import { Request, Response } from 'express'
import ReportController from './reportController'
import ReportService from '../services/ReportService'
import { buildDttReview, buildDttSubmission } from './dttReview'
import submission from '../testutils/dttSubmissionData'
import {
  caseReference,
  choiceQuestionId,
  dttCheckAnswers,
  dttDraft,
  dttGroups,
  highAnswerId,
  lowAnswerId,
  textQuestionId,
} from '../testutils/dttData'

describe('ReportController DTT journey', () => {
  let req: Request
  let res: Response
  let service: jest.Mocked<ReportService>
  let controller: ReportController
  const review = buildDttReview(dttCheckAnswers, dttGroups)
  const reviewUrl = `/referral/${caseReference}/report/jcs/check-your-answers`
  const startUrl = `/referral/${caseReference}/report/add/justice-capital-survey`

  beforeEach(() => {
    req = {
      params: { caseReference, survey: 'jcs', group: '1' },
      query: {},
      body: {},
      url: `/referral/${caseReference}/report/jcs/1`,
      session: { reportData: structuredClone(dttDraft) },
      flash: jest.fn().mockReturnValue([]),
    } as unknown as Request
    res = {
      locals: { user: { username: 'user' }, errors: { list: [], messages: {} } },
      redirect: jest.fn(),
      render: jest.fn(),
    } as unknown as Response
    service = {
      getDttCheckAnswers: jest.fn().mockResolvedValue(dttCheckAnswers),
      getDttReview: jest.fn().mockResolvedValue(review),
      getSurveyQuestions: jest.fn().mockResolvedValue(dttGroups[0]),
      submitDtt: jest.fn().mockResolvedValue({ id: 'submission' }),
      getReports: jest.fn().mockResolvedValue({ reports: [] }),
    } as unknown as jest.Mocked<ReportService>
    controller = new ReportController(service)
  })

  it('fetches and renders persisted results with no draft session', async () => {
    delete req.session.reportData
    req.params.submissionId = submission.submissionId
    service.getDttSubmission = jest.fn().mockResolvedValue(submission)
    await controller.showSubmission(req, res)
    expect(service.getDttSubmission).toHaveBeenCalledWith(caseReference, submission.submissionId, 'user')
    expect(res.render).toHaveBeenCalledWith(
      'referral/reports/dttSubmission',
      expect.objectContaining({
        content: expect.objectContaining({ heading: submission.heading, title: submission.title }),
      }),
    )
  })

  it('propagates unavailable results without rendering a success page', async () => {
    service.getDttSubmission = jest.fn().mockRejectedValue(new Error('Not found'))
    await expect(controller.showSubmission(req, res)).rejects.toThrow('Not found')
    expect(res.render).not.toHaveBeenCalled()
  })

  it('maps a missing submission to an HTTP 404', async () => {
    service.getDttSubmission = jest.fn().mockRejectedValue({ responseStatus: 404 })
    await expect(controller.showSubmission(req, res)).rejects.toMatchObject({ status: 404 })
    expect(res.render).not.toHaveBeenCalled()
  })

  it('links to the new submission only on the matching referral success page', async () => {
    req.session.reportSubmitted = { caseReference, submissionId: submission.submissionId }
    await controller.showLanding(req, res)
    expect(res.render).toHaveBeenCalledWith(
      'referral/reports/page',
      expect.objectContaining({
        content: expect.objectContaining({
          viewSubmissionLink: {
            text: 'View survey results',
            href: `/referral/${caseReference}/report/jcs/submissions/${submission.submissionId}`,
          },
        }),
      }),
    )
    expect(req.session.reportSubmitted).toBeUndefined()
  })

  it('renders review with the matching draft', async () => {
    await controller.showCheckYourAnswers(req, res)
    expect(res.render).toHaveBeenCalledWith(
      'referral/reports/dttCheckYourAnswers',
      expect.objectContaining({ content: expect.objectContaining({ title: 'Check your answers' }) }),
    )
  })

  it.each(['missing', 'other referral', 'other survey'])('never submits a %s draft', async state => {
    if (state === 'missing') delete req.session.reportData
    if (state === 'other referral') req.session.reportData.caseReference = 'OTHER'
    if (state === 'other survey') Object.assign(req.session.reportData, { survey: 'other' })
    await controller.submitCheckYourAnswers(req, res)
    expect(service.submitDtt).not.toHaveBeenCalled()
    expect(service.getDttReview).not.toHaveBeenCalled()
    expect(res.redirect).toHaveBeenCalledWith(startUrl)
  })

  it('invalidates an old survey version rather than submitting it with the latest version', async () => {
    req.session.reportData.versionId = 'old-version'
    await controller.submitCheckYourAnswers(req, res)
    expect(service.submitDtt).not.toHaveBeenCalled()
    expect(req.session.reportData).toBeUndefined()
    expect(res.redirect).toHaveBeenCalledWith(startUrl)
    expect(req.flash).toHaveBeenCalledWith(
      `reportNotice:${caseReference}`,
      expect.stringContaining('questions have changed'),
    )
  })

  it('redirects incomplete or invalid answers to the earliest affected group', async () => {
    req.session.reportData.answers = [{ questionId: choiceQuestionId, response: highAnswerId }]
    await controller.submitCheckYourAnswers(req, res)
    expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseReference}/report/jcs/7`)
    expect(service.submitDtt).not.toHaveBeenCalled()
  })

  it('submits the server-built payload and clears the draft only after success', async () => {
    await controller.submitCheckYourAnswers(req, res)
    expect(service.submitDtt).toHaveBeenCalledWith(caseReference, buildDttSubmission(review, dttDraft.answers), 'user')
    expect(req.session.reportData).toBeUndefined()
    expect(req.session.reportSubmitted).toEqual({ caseReference, submissionId: 'submission' })
    expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseReference}/reports`)
    await controller.submitCheckYourAnswers(req, res)
    expect(service.submitDtt).toHaveBeenCalledTimes(1)
  })

  it('retains the draft on API failure without setting a success notification', async () => {
    service.submitDtt.mockRejectedValue(new Error('Unavailable'))
    await expect(controller.submitCheckYourAnswers(req, res)).rejects.toThrow('Unavailable')
    expect(req.session.reportData).toEqual(dttDraft)
    expect(req.session.reportSubmitted).toBeUndefined()
    expect(res.redirect).not.toHaveBeenCalled()
  })

  it('replaces edited answers, keeps other groups and returns directly to review', async () => {
    req.query.change = 'true'
    req.body = { [choiceQuestionId]: lowAnswerId, next: 'https://untrusted.example', change: 'bad' }
    await controller.submitSurveyAnswers(req, res)
    expect(req.session.reportData.answers).toEqual([
      { questionId: textQuestionId, response: 'Some details' },
      { questionId: choiceQuestionId, response: lowAnswerId },
    ])
    expect(res.redirect).toHaveBeenCalledWith(reviewUrl)
  })

  it('uses the server next pointer, ignoring submitted navigation and unknown answer IDs', async () => {
    req.body = { [choiceQuestionId]: lowAnswerId, next: '99', unknown: 'data' }
    await controller.submitSurveyAnswers(req, res)
    expect(res.redirect).toHaveBeenCalledWith(`/referral/${caseReference}/report/jcs/7`)
    expect(req.session.reportData.answers.filter(answer => answer.questionId === choiceQuestionId)).toHaveLength(1)
    expect(req.session.reportData.answers.some(answer => answer.questionId === 'unknown')).toBe(false)
  })

  it('redirects the final group to review', async () => {
    req.params.group = '7'
    service.getSurveyQuestions.mockResolvedValue(dttGroups[1])
    req.body = { [textQuestionId]: 'New details' }
    await controller.submitSurveyAnswers(req, res)
    expect(res.redirect).toHaveBeenCalledWith(reviewUrl)
  })

  it('keeps edit mode and the original draft when answer validation fails', async () => {
    req.query.change = 'true'
    req.url += '?change=true'
    req.body = { [choiceQuestionId]: 'invalid-option' }
    await controller.submitSurveyAnswers(req, res)
    expect(req.session.reportData).toEqual(dttDraft)
    expect(res.redirect).toHaveBeenCalledWith(req.url)
    expect(req.flash).toHaveBeenCalledWith('value', expect.stringContaining('invalid-option'))
  })

  it('starts a new scoped draft without leaking another referral answers', async () => {
    req.session.reportData.caseReference = 'OTHER'
    await controller.runSurvey(req, res)
    expect(req.session.reportData).toEqual({ ...dttDraft, answers: [] })
    expect(res.render).toHaveBeenCalledWith(
      'referral/reports/surveyQuestions',
      expect.objectContaining({
        content: expect.objectContaining({
          questions: [
            expect.objectContaining({
              items: [expect.objectContaining({ checked: false }), expect.objectContaining({ checked: false })],
            }),
          ],
        }),
      }),
    )
  })

  it('shows a success banner only once and only on the matching referral', async () => {
    req.session.reportSubmitted = { caseReference: 'OTHER' }
    await controller.showLanding(req, res)
    expect(req.session.reportSubmitted).toBeDefined()
    req.session.reportSubmitted = { caseReference }
    await controller.showLanding(req, res)
    expect(req.session.reportSubmitted).toBeUndefined()
    expect(res.render).toHaveBeenLastCalledWith(
      'referral/reports/page',
      expect.objectContaining({
        content: expect.objectContaining({
          notification: expect.objectContaining({ variant: 'success', dismissible: true }),
        }),
      }),
    )
    await controller.showLanding(req, res)
    expect(res.render).toHaveBeenLastCalledWith(
      'referral/reports/page',
      expect.objectContaining({ content: expect.objectContaining({ notification: undefined }) }),
    )
  })
})

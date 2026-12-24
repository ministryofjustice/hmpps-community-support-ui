import ReportService from './ReportService'
import CommunitySupportApiClient from '../data/communitySupportApiClient'
import { caseReference, dttCheckAnswers, dttGroups } from '../testutils/dttData'
import submission from '../testutils/dttSubmissionData'

describe('ReportService DTT', () => {
  const client = {
    getReports: jest.fn(),
    getDttCheckAnswers: jest.fn(),
    getSurveyQuestions: jest.fn(),
    submitDtt: jest.fn(),
    getDttSubmission: jest.fn(),
  } as unknown as jest.Mocked<CommunitySupportApiClient>
  const service = new ReportService(client)

  beforeEach(() => {
    jest.resetAllMocks()
    client.getDttCheckAnswers.mockResolvedValue(dttCheckAnswers)
    client.getSurveyQuestions.mockImplementation(async (_case, _survey, ordinal) =>
      dttGroups.find(group => group.ordinal === ordinal),
    )
  })

  it.each(['AB1234CD', 'EX1234CD'])(
    'fetches real reports for %s without referral-prefix placeholders',
    async reference => {
      const response = {
        reports: [{ id: submission.submissionId, type: 'Justice capital survey', createdAt: '2026-12-24T10:00:00Z' }],
      }
      client.getReports.mockResolvedValue(response)
      await expect(service.getReports(reference, 'user')).resolves.toEqual(response)
      expect(client.getReports).toHaveBeenCalledWith(reference, 'user')
    },
  )

  it('propagates reports API failures instead of returning an empty list', async () => {
    client.getReports.mockRejectedValue(new Error('Unavailable'))
    await expect(service.getReports(caseReference, 'user')).rejects.toThrow('Unavailable')
  })

  it('delegates persisted results retrieval with both identifiers and the current username', async () => {
    client.getDttSubmission.mockResolvedValue(submission)
    await expect(service.getDttSubmission(caseReference, submission.submissionId, 'user')).resolves.toEqual(submission)
    expect(client.getDttSubmission).toHaveBeenCalledWith(caseReference, submission.submissionId, 'user')
  })

  it('traverses next pointers instead of incrementing ordinals', async () => {
    const review = await service.getDttReview(caseReference, 'user')
    expect(client.getDttCheckAnswers).toHaveBeenCalledWith(caseReference, 'user')
    expect(client.getSurveyQuestions.mock.calls).toEqual([
      [caseReference, 'jcs', 1, 'user'],
      [caseReference, 'jcs', 7, 'user'],
    ])
    expect(review.sections.map(section => section.ordinal)).toEqual([1, 7])
  })

  it.each([1, -1, 1.5, 0])('rejects cyclic or invalid next pointer %s', async next => {
    client.getSurveyQuestions.mockResolvedValue({ ...dttGroups[0], next })
    await expect(service.getDttReview(caseReference, 'user')).rejects.toThrow('Invalid DTT group navigation')
  })

  it('propagates backend errors', async () => {
    client.getSurveyQuestions.mockRejectedValue(new Error('Unavailable'))
    await expect(service.getDttReview(caseReference, 'user')).rejects.toThrow('Unavailable')
  })
})

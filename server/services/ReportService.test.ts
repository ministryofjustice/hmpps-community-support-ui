import ReportService from './ReportService'
import CommunitySupportApiClient from '../data/communitySupportApiClient'
import { caseReference, dttCheckAnswers, dttGroups } from '../testutils/dttData'
import submission from '../testutils/dttSubmissionData'

describe('ReportService DTT', () => {
  const client = {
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

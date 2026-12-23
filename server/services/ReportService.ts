import { DttSubmissionRequest, JcsStartBffDto, QuestionGroupBffDto } from '@community-support-api'
import CommunitySupportApiClient from '../data/communitySupportApiClient'
import { buildDttReview, DttGroup } from '../reports/dttReview'

// TODO remove this -- Hannah
export interface ReportContent {
  id: string
  type: string
  createdAt: Date
}
// TODO remove this -- Hannah
export interface ReportBffResponse {
  reports: ReportContent[]
}

export default class ReportService {
  constructor(private communitySupportApiClient: CommunitySupportApiClient) {}

  getReports(caseReference: string, _username: string): Promise<ReportBffResponse> {
    if (caseReference.startsWith('E')) {
      return Promise.resolve({
        reports: [
          {
            id: '3',
            type: 'example',
            createdAt: new Date('2026-12-09T14:57:00Z'),
          },
          {
            id: '1',
            type: 'example',
            createdAt: new Date('2026-12-05T14:57:00Z'),
          },
          {
            id: '2',
            type: 'example2',
            createdAt: new Date('2026-12-08T14:57:00Z'),
          },
        ],
      })
    }
    return Promise.resolve({ reports: [] })
  }

  getStartJusticeCapitalSurvey(caseReference: string, username: string): Promise<JcsStartBffDto> {
    return this.communitySupportApiClient.getStartJusticeCapitalSurvey(caseReference, username)
  }

  getDttCheckAnswers(caseReference: string, username: string) {
    return this.communitySupportApiClient.getDttCheckAnswers(caseReference, username)
  }

  getDttSubmission(caseReference: string, submissionId: string, username: string) {
    return this.communitySupportApiClient.getDttSubmission(caseReference, submissionId, username)
  }

  submitDtt(caseReference: string, data: DttSubmissionRequest, username: string) {
    return this.communitySupportApiClient.submitDtt(caseReference, data, username)
  }

  async getDttReview(caseReference: string, username: string) {
    const checkAnswers = await this.getDttCheckAnswers(caseReference, username)
    const groups: DttGroup[] = []
    const visited = new Set<number>()
    let ordinal: number | null | undefined = 1
    while (ordinal !== null && ordinal !== undefined) {
      if (!Number.isSafeInteger(ordinal) || ordinal < 1 || visited.has(ordinal) || visited.size >= 100) {
        throw new Error('Invalid DTT group navigation')
      }
      visited.add(ordinal)
      // Each request depends on the next ordinal returned by the previous group.
      // eslint-disable-next-line no-await-in-loop
      const group = await this.getSurveyQuestions(caseReference, 'jcs', ordinal, username)
      groups.push({ ordinal, ...group })
      ordinal = group.next
    }
    return buildDttReview(checkAnswers, groups)
  }

  getSurveyQuestions(
    caseReference: string,
    survey: string,
    group: number,
    username: string,
  ): Promise<QuestionGroupBffDto> {
    return this.communitySupportApiClient.getSurveyQuestions(caseReference, survey, group, username)
  }
}

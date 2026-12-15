import { JcsStartBffDto, QuestionGroupBffDto } from '@community-support-api'
import CommunitySupportApiClient from '../data/communitySupportApiClient'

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

  getSurveyQuestions(
    caseReference: string,
    survey: string,
    group: string,
    username: string,
  ): Promise<QuestionGroupBffDto> {
    return this.communitySupportApiClient.getSurveyQuestions(caseReference, survey, group, username)
  }
}

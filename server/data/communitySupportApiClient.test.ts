import type {
  CommunitySupportServicesProvider,
  CreateReferralRequest,
  Referral,
  ReferralUserAssignmentsRequest,
  ReferralUserAssignmentsResponse,
  CaseWorkerDto,
  ReferralProgress,
  ReferralAppointmentsBffResponseDto,
  ReferralInformation,
  ProbationOffice,
  IcsFeedbackSubmissionResponse,
  CommunitySupportRiskInformationDto,
  CommunitySupportRiskDto,
  ActionPlanSummaryDto,
  ActionPlanSelectANeedResponse,
  ActionPlanActionRequest,
  ActionPlanActionResponse,
  ActionPlanSessionDeliveryDetailsResponse,
  ActionPlanSessionDeliveryDetailsRequest,
  WithdrawalReasonsGroupedBffResponseDto,
  AreaConfirmationBffResponseDto,
  CommunityServiceProviderRequest,
  CommunityServiceProviderBffResponseDto,
  OffenceSentenceInfoBffResponseDto,
  OffenceSentenceRequest,
  WithdrawReferralRequest,
  SubmitCaseNoteRequest,
  SubmitNonContactSessionRequest,
  SuccessMessageResponse,
  CaseNoteBffResponseDto,
  NonContactSessionBffResponseDto,
} from '@community-support-api'
import { AuthenticationClient } from '@ministryofjustice/hmpps-auth-clients'
import { AgentConfig, ApiConfig } from '@ministryofjustice/hmpps-rest-client'
import nock from 'nock'
import { randomUUID } from 'node:crypto'
import CommunitySupportApiClient from './communitySupportApiClient'
import ReferralProgressFactory from '../testutils/factories/ReferralProgress'
import ReferralInformationFactory from '../testutils/factories/ReferralInformation'
import IcsFeedbackResponseFactory from '../testutils/factories/IcsFeedbackSubmissionResponse'
import { dttCheckAnswers, dttDraft, dttGroups } from '../testutils/dttData'
import { buildDttReview, buildDttSubmission } from '../reports/dttReview'
import dttSubmission from '../testutils/dttSubmissionData'

const referralId = '11111111-1111-1111-1111-111111111111'

describe('CommunitySupportApiClient tests', () => {
  let communitySupportApiClient: CommunitySupportApiClient
  const mockApiConfig = {
    url: 'http://localhost:8080',
    healthPath: '/health',
    timeout: {
      response: 10000,
      deadline: 10000,
    },
    agent: new AgentConfig(),
  } as ApiConfig
  const mockAuthClient = { getToken: async () => 'dummy-token' } as AuthenticationClient

  afterAll(() => {
    nock.restore()
  })

  beforeEach(() => {
    communitySupportApiClient = new CommunitySupportApiClient(mockAuthClient, mockApiConfig)
  })
  describe('DTT', () => {
    const { caseReference } = dttDraft

    it('fetches referral reports using system authentication', async () => {
      const reports = {
        reports: [
          { id: dttSubmission.submissionId, type: 'Justice capital survey', createdAt: '2026-12-24T10:00:00Z' },
        ],
      }
      const scope = nock('http://localhost:8080', { reqheaders: { authorization: 'Bearer dummy-token' } })
        .get(`/bff/referral/${caseReference}/reports`)
        .reply(200, reports)
      await expect(communitySupportApiClient.getReports(caseReference, 'user')).resolves.toEqual(reports)
      expect(scope.isDone()).toBe(true)
    })

    it('encodes the reports referral identifier and preserves empty responses', async () => {
      const scope = nock('http://localhost:8080').get('/bff/referral/CASE%2F1/reports').reply(200, { reports: [] })
      await expect(communitySupportApiClient.getReports('CASE/1', 'user')).resolves.toEqual({ reports: [] })
      expect(scope.isDone()).toBe(true)
    })

    it('propagates reports endpoint errors', async () => {
      nock('http://localhost:8080').get(`/bff/referral/${caseReference}/reports`).reply(404, {})
      await expect(communitySupportApiClient.getReports(caseReference, 'user')).rejects.toMatchObject({
        responseStatus: 404,
      })
    })

    it('fetches results for the specified referral and submission using system authentication', async () => {
      const scope = nock('http://localhost:8080', { reqheaders: { authorization: 'Bearer dummy-token' } })
        .get(`/bff/referral/${caseReference}/report/jcs/submissions/${dttSubmission.submissionId}`)
        .reply(200, dttSubmission)
      await expect(
        communitySupportApiClient.getDttSubmission(caseReference, dttSubmission.submissionId, 'user'),
      ).resolves.toEqual(dttSubmission)
      expect(scope.isDone()).toBe(true)
    })

    it('encodes both results path parameters as segments', async () => {
      const scope = nock('http://localhost:8080')
        .get('/bff/referral/CASE%2F1/report/jcs/submissions/id%3F1')
        .reply(200, dttSubmission)
      await communitySupportApiClient.getDttSubmission('CASE/1', 'id?1', 'user')
      expect(scope.isDone()).toBe(true)
    })

    it('propagates a missing or cross-referral submission', async () => {
      nock('http://localhost:8080')
        .get(`/bff/referral/OTHER/report/jcs/submissions/${dttSubmission.submissionId}`)
        .reply(404, {})
      await expect(
        communitySupportApiClient.getDttSubmission('OTHER', dttSubmission.submissionId, 'user'),
      ).rejects.toMatchObject({ responseStatus: 404 })
    })

    it('fetches the check answers BFF using system authentication', async () => {
      const scope = nock('http://localhost:8080', { reqheaders: { authorization: 'Bearer dummy-token' } })
        .get(`/bff/referral/${caseReference}/report/jcs/check-answers`)
        .reply(200, dttCheckAnswers)
      await expect(communitySupportApiClient.getDttCheckAnswers(caseReference, 'user')).resolves.toEqual(
        dttCheckAnswers,
      )
      expect(scope.isDone()).toBe(true)
    })

    it('submits the exact DTT payload and accepts a 201 response', async () => {
      const data = buildDttSubmission(buildDttReview(dttCheckAnswers, dttGroups), dttDraft.answers)
      const response = { id: referralId, versionId: data.versionId }
      const scope = nock('http://localhost:8080', { reqheaders: { authorization: 'Bearer dummy-token' } })
        .post(`/referral/${caseReference}/dtt/submissions`, data)
        .reply(201, response)
      await expect(communitySupportApiClient.submitDtt(caseReference, data, 'user')).resolves.toEqual(response)
      expect(scope.isDone()).toBe(true)
    })

    it('propagates submission failures', async () => {
      const data = buildDttSubmission(buildDttReview(dttCheckAnswers, dttGroups), dttDraft.answers)
      nock('http://localhost:8080').post(`/referral/${caseReference}/dtt/submissions`, data).reply(400, {})
      await expect(communitySupportApiClient.submitDtt(caseReference, data, 'user')).rejects.toMatchObject({
        responseStatus: 400,
      })
    })
  })

  describe('getCaseNote', () => {
    const caseReference = 'AB1234CD'
    const caseNoteId = '11111111-1111-4111-8111-111111111111'

    it('fetches the note summary for the referral using system authentication', async () => {
      const note: CaseNoteBffResponseDto = {
        pageTitle: 'View case note',
        heading: 'Case note details',
        backLink: { href: `/referral/${caseReference}/notes`, text: 'Back' },
        summaryList: { rows: [{ key: { text: 'Details' }, value: { text: 'Full note' } }] },
      }
      const scope = nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/referral/${caseReference}/case-note/${caseNoteId}`)
        .reply(200, note)

      await expect(communitySupportApiClient.getCaseNote(caseReference, caseNoteId, 'user1')).resolves.toEqual(note)
      expect(scope.isDone()).toBe(true)
    })

    it('propagates a missing note response', async () => {
      nock('http://localhost:8080')
        .get(`/bff/referral/${caseReference}/case-note/${caseNoteId}`)
        .reply(404, { message: 'Note not found' })

      await expect(communitySupportApiClient.getCaseNote(caseReference, caseNoteId, 'user1')).rejects.toMatchObject({
        responseStatus: 404,
      })
    })

    it('encodes both referral and note identifiers as path segments', async () => {
      const scope = nock('http://localhost:8080').get('/bff/referral/AB%2F12/case-note/note%3F1').reply(200, {})

      await communitySupportApiClient.getCaseNote('AB/12', 'note?1', 'user1')
      expect(scope.isDone()).toBe(true)
    })
  })

  describe('getNonContactSession', () => {
    const caseReference = 'AB1234CD'
    const sessionId = '22222222-2222-4222-8222-222222222222'

    it('fetches the activity summary using system authentication', async () => {
      const session: NonContactSessionBffResponseDto = {
        pageTitle: 'View activity',
        heading: 'Activity details',
        backLink: { href: `/referral/${caseReference}/notes`, text: 'Back' },
        summaryList: { rows: [{ key: { text: 'Duration' }, value: { text: '30 minutes' } }] },
      }
      const scope = nock('http://localhost:8080', { reqheaders: { authorization: 'Bearer dummy-token' } })
        .get(`/bff/referral/${caseReference}/non-contact-session/${sessionId}`)
        .reply(200, session)

      await expect(communitySupportApiClient.getNonContactSession(caseReference, sessionId, 'user1')).resolves.toEqual(
        session,
      )
      expect(scope.isDone()).toBe(true)
    })

    it('propagates a missing activity response', async () => {
      nock('http://localhost:8080')
        .get(`/bff/referral/${caseReference}/non-contact-session/${sessionId}`)
        .reply(404, { message: 'Activity not found' })

      await expect(
        communitySupportApiClient.getNonContactSession(caseReference, sessionId, 'user1'),
      ).rejects.toMatchObject({ responseStatus: 404 })
    })
  })

  describe('getReferralById tests', () => {
    it('should return a referral on a 200 response', () => {
      const mockReferral = { id: 'referral123' } as Referral
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/referral-details/referral123')
        .reply(200, mockReferral)

      const result = communitySupportApiClient.getReferralById('referral123', 'user1')

      return expect(result).resolves.toEqual(mockReferral)
    })
  })
  describe('getCommunitySupportServiceProviders tests', () => {
    it('should return a community support service providers on a 200 response', () => {
      const mockCommunityServiceProviderData: CommunitySupportServicesProvider = {
        communitySupportServices: {
          region1: [
            {
              id: 'service1',
              region: 'Region 1',
              area: 'Area 1',
              name: 'Service 1',
              providerName: 'Provider 1',
              description: 'Description 1',
              pdus: ['PDU1'],
            },
          ],
          region2: [
            {
              id: 'service2',
              region: 'Region 2',
              area: 'Area 2',
              name: 'Service 2',
              providerName: 'Provider 2',
              description: 'Description 2',
              pdus: ['PDU2'],
            },
          ],
        },
      }
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/referral-select-a-service')
        .reply(200, mockCommunityServiceProviderData)

      const result = communitySupportApiClient.getCommunitySupportServiceProviders('user1')

      return expect(result).resolves.toEqual(mockCommunityServiceProviderData)
    })
  })

  describe('createReferral tests', () => {
    it('should create a referral on a 200 response', () => {
      const referralInformationDto = {
        crn: 'CRN123',
        firstName: 'John',
        lastName: 'Doe',
        sex: 'Male',
        personId: 'person-id-123',
        communityServiceProviderId: '',
        communityServiceProviderName: '',
        region: '',
        deliveryPartner: '',
      }
      const referralRequestData: CreateReferralRequest = {
        personIdentifier: 'CRN123',
      } as CreateReferralRequest
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .post('/referral', referralRequestData)
        .reply(200, referralInformationDto)

      const result = communitySupportApiClient.createReferral(referralRequestData, 'user1')

      return expect(result).resolves.toEqual(referralInformationDto)
    })
  })
  describe('submitReferralById tests', () => {
    it('should submit a referral on a 200 response', () => {
      const submitReferralResponseDto = {
        referralId: 'referral-id-123',
        personId: 'person-id-123',
        referenceNumber: 'REF123456',
      }
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .post('/referral-id-123/submit-a-referral')
        .reply(200, submitReferralResponseDto)

      const result = communitySupportApiClient.submitReferralById('referral-id-123', 'user1')

      return expect(result).resolves.toEqual(submitReferralResponseDto)
    })
  })
  describe('getCaseList tests', () => {
    it('should return an unassigned case list on a 200 response', () => {
      const caseListDto = {
        cases: [
          {
            referralId: 'referral-id-123',
            referenceNumber: 'REF123456',
            personName: 'John Doe',
            status: 'Open',
          },
        ],
      }
      const page = { page: 0, size: 10 }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/case-list/unassigned?page=${page.page}&size=${page.size}`)
        .reply(200, caseListDto)

      const result = communitySupportApiClient.getCaseList('user1', page, false)

      return expect(result).resolves.toEqual(caseListDto)
    })
    it('should return an in progress case list on a 200 response', () => {
      const caseListDto = {
        cases: [
          {
            referralId: 'referral-id-123',
            referenceNumber: 'REF123456',
            personName: 'John Doe',
            status: 'Open',
          },
        ],
      }
      const page = { page: 0, size: 10 }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/case-list/in-progress?page=${page.page}&size=${page.size}`)
        .reply(200, caseListDto)

      const result = communitySupportApiClient.getCaseList('user1', page, true)

      return expect(result).resolves.toEqual(caseListDto)
    })
  })
  describe('getReferralUserAssignments tests', () => {
    it('should return a referral user assignments on a 200 response', () => {
      const mockCaseWorkers = [
        {
          userType: 'EXTERNAL',
          userId: 'test-user-id-1',
          fullName: 'Test user 1 full name',
          emailAddress: 'testuser1@email.com',
        },
      ] as CaseWorkerDto[]
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/referral-assignments/referral-id-1')
        .reply(200, mockCaseWorkers)

      const result = communitySupportApiClient.getReferralUserAssignments('referral-id-1', 'user1')

      return expect(result).resolves.toEqual(mockCaseWorkers)
    })
  })
  describe('postReferralUserAssignments tests', () => {
    it('should submit referral user assignments on a 200 response', () => {
      const mockReferralUserAssignmentRequestData = {
        emails: ['testuser1@email.com'],
      } as ReferralUserAssignmentsRequest
      const mockReferralUserAssignmentsResponseData = {
        success: true,
        message: '',
        succeededList: [
          {
            userType: 'EXTERNAL',
            userId: 'test-user-id-1',
            fullName: 'Test user 1 full name',
            emailAddress: 'testuser1@email.com',
          },
        ],
        failureList: [],
      } as ReferralUserAssignmentsResponse
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .post('/referral/referral-id-1/assign', mockReferralUserAssignmentRequestData)
        .reply(200, mockReferralUserAssignmentsResponseData)

      const result = communitySupportApiClient.submitReferralUserAssignments(
        'referral-id-1',
        mockReferralUserAssignmentRequestData,
        'user1',
      )

      return expect(result).resolves.toEqual(mockReferralUserAssignmentsResponseData)
    })
  })
  describe('getProbationOffices tests', () => {
    it('should return a list of probation offices on a 200 response', () => {
      const mockProbationOffices = [
        {
          probationOfficeId: 1,
          name: 'Derby: Derwent Centre',
          address: 'Derwent Centre, 1 Stuart Street, Derby, DE1 2EQ',
          probationRegionId: 'F',
          govUkUrl: 'https://www.gov.uk/guidance/derby-derwent-centre',
        },
        {
          probationOfficeId: 5,
          name: 'Leicestershire: Coalville Probation Office',
          address: 'Probation Office, 27 London Road, Coalville, Leicestershire, LE67 3JB"',
          probationRegionId: 'F',
          govUkUrl: 'https://www.gov.uk/guidance/leicestershire-coalville-probation-office',
          deliusCRSLocationId: 'CRS0086',
        },
        {
          probationOfficeId: 128,
          name: 'Warrington: Warrington Probation Office',
          address: 'Units 3 & 4 Bankside, Crosfield Street, Warrington, WA1 1UP',
          probationRegionId: 'B',
          deliusCRSLocationId: 'CRS0328',
        },
      ] as ProbationOffice[]
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/reference-data/probation-offices')
        .reply(200, mockProbationOffices)

      const result = communitySupportApiClient.getProbationOffices('user1')

      return expect(result).resolves.toEqual(mockProbationOffices)
    })
  })

  describe('getWithdrawalReasons tests', () => {
    it('should return withdrawal reasons on a 200 response', () => {
      const response = {
        withdrawalReasons: {
          'Problem with referral': ['Ineligible referral', 'Mistaken or duplicate referral'],
          'User related': ['Not engaged', 'Needs met through another route', 'Died'],
        },
      }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/referral/withdrawal-reasons')
        .reply(200, response)

      const result = communitySupportApiClient.getWithdrawalReasons('user1')

      return expect(result).resolves.toEqual(response)
    })
  })
  describe('getReferralProgress tests', () => {
    it('should return the progress of a referral with a 200 response', () => {
      const caseReference = 'AB1234CD'
      const mockReferralProgress: ReferralProgress = ReferralProgressFactory.build()

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/referral-details/${caseReference}/progress`)
        .reply(200, mockReferralProgress)

      const result = communitySupportApiClient.getReferralProgress(caseReference, 'user1')

      return expect(result).resolves.toEqual(mockReferralProgress)
    })
  })
  describe('getReferralAppointments tests', () => {
    it('should return appointments for a referral with a 200 response', () => {
      const caseReference = 'AB1234CD'
      const appointments: ReferralAppointmentsBffResponseDto = {
        personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
        upcomingAppointments: [
          {
            id: randomUUID(),
            label: 'Contact session',
            appointmentDate: '2026-10-09',
            appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
            appointmentStatus: 'SCHEDULED',
          },
        ],
        pastAppointments: [],
      }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/referral/${caseReference}/appointments`)
        .reply(200, appointments)

      const result = communitySupportApiClient.getReferralAppointments(caseReference, 'user1')

      expect(result).resolves.toEqual(appointments)
    })
  })
  describe('getReferralInformation tests', () => {
    it('should return the referral information with a 200 response', () => {
      const caseReference = 'AB1234CD'
      const mockReferralInformation: ReferralInformation = ReferralInformationFactory.build()

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/referral-information/${caseReference}`)
        .reply(200, mockReferralInformation)

      const result = communitySupportApiClient.getReferralInformation(caseReference, 'user1')

      return expect(result).resolves.toEqual(mockReferralInformation)
    })
  })
  describe('getActionPlanSummary tests', () => {
    it('should return action plan summary with a 200 response', () => {
      const caseReference = 'AB1234CD'
      const mockActionPlanSummary: ActionPlanSummaryDto = {
        personDetails: {
          firstName: 'Alex',
          lastName: 'River',
        },
        needs: [],
        lastUpdatedAt: '',
        isSubmitted: false,
      }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/referral/${caseReference}/action-plan`)
        .reply(200, mockActionPlanSummary)

      const result = communitySupportApiClient.getActionPlanSummary(caseReference, 'user1')

      return expect(result).resolves.toEqual(mockActionPlanSummary)
    })
  })
  describe('getActionPlanNeedsAndOutcomes tests', () => {
    it('includes the referral reference required by the BFF endpoint', () => {
      const referralReference = 'AB1234CD'
      const response: ActionPlanSelectANeedResponse = { needs: [], selectedNeeds: [] }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/referral/action-plan/select-a-need?referralReference=${referralReference}`)
        .reply(200, response)

      const result = communitySupportApiClient.getActionPlanNeedsAndOutcomes(referralReference, 'user1')

      return expect(result).resolves.toEqual(response)
    })
  })
  describe('submitAction tests', () => {
    it('should submit the action plan action and return the API response', () => {
      const caseReference = 'AB1234CD'
      const request: ActionPlanActionRequest = {
        needId: 'need-id',
        outcomeId: 'outcome-id',
        activities: [{ who: 'Local group', activityDetails: 'Weekly sessions', status: 'Active' }],
      }
      const response: ActionPlanActionResponse = { success: true, message: 'Action submitted successfully' }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .post(`/referral/${caseReference}/action-plan/action`, request)
        .reply(200, response)

      const result = communitySupportApiClient.submitAction(caseReference, request, 'user1')

      return expect(result).resolves.toEqual(response)
    })
  })
  describe('submitCaseNote tests', () => {
    it('should POST the case note to the referral case-note endpoint', () => {
      const caseReference = 'AB1234CD'
      const request: SubmitCaseNoteRequest = {
        title: 'Case note title',
        details: 'Case note details',
        shouldNotify: false,
        pathways: ['pathway-id-1'],
      }
      const response = { success: true, message: 'Case note submitted successfully' }

      nock('http://localhost:8080').post(`/referral/${caseReference}/case-note`).reply(200, response)

      const result = communitySupportApiClient.submitCaseNote(caseReference, request, 'user1')

      return expect(result).resolves.toEqual(response)
    })
  })
  describe('submitNonContactSession tests', () => {
    it('should POST the non-contact session to the referral non-contact-session endpoint', () => {
      const caseReference = 'AB1234CD'
      const request: SubmitNonContactSessionRequest = {
        title: 'Activity title',
        details: 'Activity details',
        startDate: '2025-07-10T00:00:00.000Z',
        durationHours: 1,
        durationMinutes: 30,
        pathways: ['pathway-id-1'],
      }
      const response: SuccessMessageResponse = { success: true, message: 'Non-contact session submitted successfully' }

      nock('http://localhost:8080').post(`/referral/${caseReference}/non-contact-session`, request).reply(200, response)

      const result = communitySupportApiClient.submitNonContactSession(caseReference, request, 'user1')

      return expect(result).resolves.toEqual(response)
    })
  })
  describe('getPersonInvolvement tests', () => {
    it('should return person involvement questions and answers', async () => {
      const caseReference = 'AB1234CD'
      const response: ActionPlanSessionDeliveryDetailsResponse = { questions: [] }

      nock('http://localhost:8080')
        .get(`/bff/referral/${caseReference}/action-plan/service-delivery-details/person-involvement`)
        .reply(200, response)

      const result = communitySupportApiClient.getPersonInvolvement(caseReference, 'user1')

      await expect(result).resolves.toEqual(response)
    })
  })
  describe('getSessionDeliveryCheckYourAnswers tests', () => {
    it('sends whether the service end date has changed and returns the combined questions', async () => {
      const caseReference = 'AB1234CD'
      const response: ActionPlanSessionDeliveryDetailsResponse = { questions: [] }

      nock('http://localhost:8080')
        .get(`/bff/referral/${caseReference}/action-plan/session-delivery-details/check-your-answers`)
        .query({ isServiceEndDateChanged: 'true' })
        .reply(200, response)

      const result = communitySupportApiClient.getSessionDeliveryCheckYourAnswers(caseReference, 'user1', true)

      await expect(result).resolves.toEqual(response)
    })
  })
  describe('submitServiceDeliveryDetails tests', () => {
    it('submits the action plan using the dedicated endpoint', async () => {
      const response = { success: true, message: 'Submitted' }
      nock('http://localhost:8080').post('/referral/AB1234CD/action-plan').reply(200, response)

      await expect(communitySupportApiClient.submitActionPlan('AB1234CD', 'user1')).resolves.toEqual(response)
    })

    it('patches the answers and returns the saved response', async () => {
      const request: ActionPlanSessionDeliveryDetailsRequest = {
        answers: [
          {
            questionId: 'question-id',
            incomingAnswerDetails: [{ value: 'VIDEO_CALL', additionalDetails: 'Travel restrictions' }],
          },
        ],
      }
      const response: ActionPlanSessionDeliveryDetailsResponse = { questions: [] }

      nock('http://localhost:8080')
        .patch('/referral/AB1234CD/action-plan/session-delivery-details', request)
        .reply(200, response)

      await expect(
        communitySupportApiClient.submitServiceDeliveryDetails('AB1234CD', request, 'user1'),
      ).resolves.toEqual(response)
    })

    it('propagates API validation failures', async () => {
      nock('http://localhost:8080')
        .patch('/referral/AB1234CD/action-plan/session-delivery-details', { answers: [] })
        .reply(400, { message: 'Invalid answers' })

      await expect(
        communitySupportApiClient.submitServiceDeliveryDetails('AB1234CD', { answers: [] }, 'user1'),
      ).rejects.toThrow()
    })
  })
  describe('deleteAction tests', () => {
    it('deletes the action-plan action and returns the API response', () => {
      const caseReference = 'AB1234CD'
      const actionId = 'outcome-answer-id'
      const response: ActionPlanActionResponse = { success: true, message: 'Action deleted successfully' }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .delete(`/referral/${caseReference}/action-plan/action/${actionId}`)
        .reply(200, response)

      const result = communitySupportApiClient.deleteAction(caseReference, actionId, 'user1')

      return expect(result).resolves.toEqual(response)
    })
  })
  describe('getWithdrawalReasons tests', () => {
    it('should return withdrawal reasons grouped by heading with a 200 response', () => {
      const mockWithdrawalReasons: WithdrawalReasonsGroupedBffResponseDto = {
        withdrawalReasons: { 'Problem with referral': ['INELIGIBLE_REFERRAL', 'MISTAKEN_OR_DUPLICATE_REFERRAL'] },
      }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/referral/withdrawal-reasons')
        .reply(200, mockWithdrawalReasons)

      const result = communitySupportApiClient.getWithdrawalReasons('user1')

      return expect(result).resolves.toEqual(mockWithdrawalReasons)
    })
  })
  describe('getIcsFeedbackSubmissionResponse tests', () => {
    it('should return the progress of a referral with a 200 response', () => {
      const icsFeedbackId = randomUUID()
      const mockIcsFeedbackResponse: IcsFeedbackSubmissionResponse = IcsFeedbackResponseFactory.build()

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/ics-feedback/${icsFeedbackId}`)
        .reply(200, mockIcsFeedbackResponse)

      const result = communitySupportApiClient.getIcsSessionFeedback(icsFeedbackId, 'user1')

      return expect(result).resolves.toEqual(mockIcsFeedbackResponse)
    })
  })
  describe('ICS feedback BFF tests', () => {
    const caseRefId = 'AB1234CD'
    const username = 'user1'
    const bffPages: Array<[string, string, (client: CommunitySupportApiClient) => Promise<unknown>]> = [
      [
        'why-did-the-session-not-happen',
        'WhyDidSessionNotHappen',
        c => c.getIcsFeedbackWhyDidSessionNotHappen(caseRefId, username),
      ],
      ['session-feedback', 'SessionFeedback', c => c.getIcsFeedbackSessionFeedback(caseRefId, username)],
      ['next-steps', 'NextSteps', c => c.getIcsFeedbackNextSteps(caseRefId, username)],
      ['issues-or-concerns', 'IssuesOrConcerns', c => c.getIcsFeedbackIssuesOrConcerns(caseRefId, username)],
      [
        'identified-additional-needs',
        'IdentifiedAdditionalNeeds',
        c => c.getIcsFeedbackIdentifiedAdditionalNeeds(caseRefId, username),
      ],
      [
        'how-they-tried-to-contact-the-person',
        'HowTheyTriedToContactThePerson',
        c => c.getIcsFeedbackHowTheyTriedToContactThePerson(caseRefId, username),
      ],
      ['check-answers', 'CheckAnswers', c => c.getIcsFeedbackCheckAnswers(caseRefId, username)],
    ]

    it.each(bffPages)('calls /bff/ics-feedback/{caseRefId}/%s for %s', async (page, _name, call) => {
      const mockResponse = { page }

      nock('http://localhost:8080').get(`/bff/ics-feedback/${caseRefId}/${page}`).reply(200, mockResponse)

      await expect(call(communitySupportApiClient)).resolves.toEqual(mockResponse)
    })

    it('calls /bff/ics-feedback/{caseRefId}/ics/{icsId}/attendance', async () => {
      const mockResponse = { page: 'attendance' }

      nock('http://localhost:8080').get(`/bff/ics-feedback/${caseRefId}/ics/ics-1/attendance`).reply(200, mockResponse)

      await expect(communitySupportApiClient.getIcsFeedbackAttendance(caseRefId, 'ics-1', username)).resolves.toEqual(
        mockResponse,
      )
    })

    it('encodes the attendance ICS identifier only once', async () => {
      const scope = nock('http://localhost:8080')
        .get(`/bff/ics-feedback/${caseRefId}/ics/ics%2F1%3F/attendance`)
        .reply(200, {})

      await communitySupportApiClient.getIcsFeedbackAttendance(caseRefId, 'ics/1?', username)
      expect(scope.isDone()).toBe(true)
    })

    it('loads the appointment method using the selected ICS ID in the request body', async () => {
      const icsId = randomUUID()
      const response = {
        appointmentType: 'ICS',
        sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL' },
      }
      nock('http://localhost:8080')
        .post(`/bff/ics-feedback/${caseRefId}/did-session-take-place`, { icsId })
        .reply(200, response)

      await expect(
        communitySupportApiClient.getIcsFeedbackDidSessionTakePlace(caseRefId, icsId, username),
      ).resolves.toEqual(response)
    })

    it('loads session details using the selected ICS ID in the request body', async () => {
      const icsId = randomUUID()
      const response = {
        date: '2026-04-09',
        time: { hour: 10, minute: 0, amPm: 'am' },
        referralFirstName: 'Alex',
      }
      nock('http://localhost:8080')
        .post(`/bff/ics-feedback/${caseRefId}/session-details`, { icsId })
        .reply(200, response)

      await expect(communitySupportApiClient.getIcsFeedbackSessionDetails(caseRefId, icsId, username)).resolves.toEqual(
        response,
      )
    })

    it('calls /bff/referral-details/{caseRefId}/ics-view-or-change', async () => {
      const mockResponse = { page: 'ics-view-or-change' }

      nock('http://localhost:8080')
        .get(`/bff/referral-details/${caseRefId}/ics-view-or-change`)
        .reply(200, mockResponse)

      await expect(communitySupportApiClient.getIcsViewOrChange(caseRefId, username)).resolves.toEqual(mockResponse)
    })

    it('calls /bff/referral/{caseRefId}/ics-change-details', async () => {
      const mockResponse = { page: 'ics-change-details' }

      nock('http://localhost:8080').get(`/bff/referral/${caseRefId}/ics-change-details`).reply(200, mockResponse)

      await expect(communitySupportApiClient.getIcsChangeDetails(caseRefId, username)).resolves.toEqual(mockResponse)
    })

    it('calls /bff/referral/{caseRefId}/ics-change-details/reason', async () => {
      const mockResponse = { fullName: 'John Smith' }

      nock('http://localhost:8080').get(`/bff/referral/${caseRefId}/ics-change-details/reason`).reply(200, mockResponse)

      await expect(communitySupportApiClient.getIcsChangeReason(caseRefId, username)).resolves.toEqual(mockResponse)
    })
  })
  describe('saveRiskInformation tests', () => {
    it('should save risk information on a 200 response', () => {
      const riskInformation: CommunitySupportRiskInformationDto = {
        riskSummaryWhoIsAtRisk: 'Public',
        riskSummaryNatureOfRisk: 'Violence',
        riskSummaryRiskImminence: 'Immediate',
        riskToSelfSuicide: null,
        riskToSelfSelfHarm: null,
        riskToSelfHostelSetting: null,
        riskToSelfVulnerability: null,
        additionalInformation: null,
      }
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .put('/draft-referral/risk-information/referral-id-123', riskInformation)
        .reply(200, riskInformation)

      const result = communitySupportApiClient.saveRiskInformation('referral-id-123', riskInformation, 'user1')

      return expect(result).resolves.toEqual(riskInformation)
    })
  })
  describe('getRoshRisksByReferralId tests', () => {
    it('should return ROSH risks on a 200 response', () => {
      const riskDto: CommunitySupportRiskDto = {
        firstName: 'Alex',
        lastName: 'River',
        crn: 'X123456',
        dateOfBirth: '1975-02-20',
        assessmentWithin12Months: true,
        assessedOn: '2026-02-28T09:00:00',
      }
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/draft-referral/risk-information/referral-id-123')
        .reply(200, riskDto)

      const result = communitySupportApiClient.getRoshRisksByReferralId('referral-id-123', 'user1')

      return expect(result).resolves.toEqual(riskDto)
    })
  })

  describe('getCommunityServiceProviderDetails tests', () => {
    it('should return community service provider details on a 200 response', () => {
      const providerDetails: AreaConfirmationBffResponseDto = {
        deliveryPartner: 'Ingeus UK Limited',
        contractArea: 'Avon and Somerset, Gloucestershire, Wiltshire.',
        associatedPdus: ['Bath and North Somerset', 'Bristol and South Gloucestershire', 'Gloucestershire'],
        crn: 'X123456',
        dateOfBirth: '1975-02-20',
      }
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get('/bff/draft-referral/referral-id-123/community-service-provider/provider-id-123')
        .reply(200, providerDetails)

      const result = communitySupportApiClient.getCommunityServiceProviderDetails(
        'referral-id-123',
        'provider-id-123',
        'user1',
      )

      return expect(result).resolves.toEqual(providerDetails)
    })
  })

  describe('saveCommunityServiceProvider tests', () => {
    it('should save the selected community service provider on a 200 response', async () => {
      const request: CommunityServiceProviderRequest = { communityServiceProviderId: 'provider-id-123' }
      const response: CommunityServiceProviderBffResponseDto = {
        referralId: 'referral-id-123',
        communityServiceProviderId: 'provider-id-123',
        communityServiceProviderName: 'Ingeus UK Limited',
      }
      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .patch('/draft-referral/community-service-provider/referral-id-123', request)
        .reply(200, response)

      const result = await communitySupportApiClient.saveCommunityServiceProvider('referral-id-123', request, 'user1')

      expect(result).toEqual(response)
    })
  })

  describe('getOffenceSentencePage tests', () => {
    it('should return offence sentence page data on a 200 response', () => {
      const response: OffenceSentenceInfoBffResponseDto = {
        firstName: 'Alex',
        lastName: 'Smith',
        crn: 'X123456',
        dateOfBirth: '20 April 1984 (42 years old)',
        offenceSentenceInfo: {
          offence: 'Robbery',
          sentenceEndDate: '2026-06-01',
          hasLicenceConditionsOrZones: true,
          licenceConditionsOrZonesDetails: 'No contact with victim',
        },
      }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .get(`/bff/draft-referral/${referralId}/offence-sentence`)
        .reply(200, response)

      const result = communitySupportApiClient.getOffenceSentencePage(referralId, 'user1')

      return expect(result).resolves.toEqual(response)
    })

    it('encodes an optional sentence identifier as a query value', async () => {
      const scope = nock('http://localhost:8080')
        .get(`/bff/draft-referral/${referralId}/offence-sentence`)
        .query({ sentenceId: 'sentence & 1' })
        .reply(200, {})

      await communitySupportApiClient.getOffenceSentencePage(referralId, 'user1', 'sentence & 1')
      expect(scope.isDone()).toBe(true)
    })

    it('omits an empty sentence identifier', async () => {
      const scope = nock('http://localhost:8080')
        .get(`/bff/draft-referral/${referralId}/offence-sentence`)
        .reply(200, {})

      await communitySupportApiClient.getOffenceSentencePage(referralId, 'user1', '')
      expect(scope.isDone()).toBe(true)
    })
  })

  describe('updateOffenceSentencePage tests', () => {
    it('should update offence sentence data on a 200 response', () => {
      const request: OffenceSentenceRequest = {
        hasLicenceConditionsOrZones: true,
        licenceConditionsOrZonesDetails: 'No contact with victim',
      }
      const response: OffenceSentenceInfoBffResponseDto = {
        firstName: 'Alex',
        lastName: 'Smith',
        crn: 'X123456',
        dateOfBirth: '20 April 1984 (42 years old)',
        offenceSentenceInfo: {
          offence: 'Robbery',
          hasLicenceConditionsOrZones: true,
          licenceConditionsOrZonesDetails: 'No contact with victim',
        },
      }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .patch(`/draft-referral/${referralId}/offence-sentence`, request)
        .reply(200, response)

      const result = communitySupportApiClient.updateOffenceSentencePage(referralId, request, 'user1')

      return expect(result).resolves.toEqual(response)
    })
  })

  describe('withdrawReferral tests', () => {
    it('should submit referral withdrawal on a 200 response', () => {
      const referralReference = 'QD0878DE'
      const request: WithdrawReferralRequest = {
        reasonCode: 'NOT_ENGAGED',
        additionalDetails: 'No longer engaging',
      }

      nock('http://localhost:8080', {
        reqheaders: { authorization: 'Bearer dummy-token' },
      })
        .post(`/referral/${referralReference}/withdraw`, request)
        .reply(200)

      const result = communitySupportApiClient.withdrawReferral(referralReference, request, 'user1')

      return expect(result).resolves.toEqual({})
    })
  })
})

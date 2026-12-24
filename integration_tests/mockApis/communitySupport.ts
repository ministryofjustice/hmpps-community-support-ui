import type { SuperAgentRequest } from 'superagent'
import {
  AdditionalSupportNeedsDto,
  CaseNoteBffResponseDto,
  NonContactSessionBffResponseDto,
  AppointmentIcsResponse,
  ConfirmPersonDetailsBffDto,
  CommunitySupportRiskDto,
  CommunitySupportRiskInformationDto,
  IcsFeedbackAttendanceBffDto,
  IcsFeedbackSessionDetailsBffDto,
  IcsFeedbackDidSessionTakePlaceBffDto,
  IcsFeedbackSubmission,
  IcsFeedbackSubmissionResponse,
  IcsAppointmentDetailsBffDto,
  ActionPlanSummaryDto,
  ActionPlanActionResponse,
  ActionPlanSessionDeliveryDetailsResponse,
  ActionPlanSelectANeedResponse,
  WithdrawalReasonsGroupedBffResponseDto,
  PDU,
  ProbationOffice,
  ProbationPractitionerDetails,
  ReferralInformation,
  ReferralAppointmentsBffResponseDto,
  SubmitReferralResponse,
  TaskListStatusDto,
  CaseWorkerDto,
  AreaConfirmationBffResponseDto,
  CommunityServiceProviderBffResponseDto,
  CommunitySupportServicesProvider,
  NeedsInterpreterBffResponseDto,
  ServiceDaysPageDto,
  CheckDraftReferralDetailsDto,
  AdditionalInformationForTheDeliveryPartner,
  OffenceSentenceInfoBffResponseDto,
  SentenceCandidates,
  WithdrawReferralRequest,
  IcsViewOrChangeBffDto,
  IcsChangeDetailsBffDto,
  IcsChangeReasonBffDto,
  DttCheckAnswersBffDto,
  DttSubmissionRequest,
  DttSubmissionBffDto,
  ReportBffResponse,
  QuestionGroupBffDto,
} from '@community-support-api'
import { stubFor } from './wiremock'
import { duplicateData } from '../testUtils'
import referralDetailsPageData from '../mockData/referralDetailsPageData'
import { referralInformationInCommunity } from '../mockData/referralInformationData'
import { components } from '../../server/@types/communitySupportApi/imported'

export interface AssignmentFailureDto {
  emailAddress: string
  reason: string
}
export interface ReferralUserAssignmentsResponse {
  success: boolean
  message: string
  succeededList?: CaseWorkerDto[]
  failureList?: AssignmentFailureDto[]
}
export interface ReferralProgress {
  /** Format: uuid */
  referralId: string
  fullName: string
  appointments: components['schemas']['ReferralAppointmentHistoryDto'][]
  actionPlanStatus: components['schemas']['ActionPlanStatusDto']
}

type TaskListStatusStub = Pick<TaskListStatusDto, 'refereeName'> &
  Partial<{
    [K in keyof Omit<TaskListStatusDto, 'refereeName'>]: Omit<TaskListStatusDto, 'refereeName'>[K] | null
  }>

const incompleteTaskStatus = {
  completed: false,
  statusText: 'Incomplete',
  tag: 'govuk-tag--blue',
} as const

const cannotStartTaskStatus = { completed: false, statusText: 'Cannot Start Yet', tag: null } as const

const completeTaskStatus = { completed: true, statusText: 'Completed', tag: 'govuk-tag--blue' } as const

const buildTaskListStatus = (taskListStatus: TaskListStatusStub): TaskListStatusDto => ({
  refereeName: taskListStatus.refereeName,
  confirmPersonalDetailsStatus: taskListStatus.confirmPersonalDetailsStatus || completeTaskStatus,
  checkRiskInformationStatus: taskListStatus.checkRiskInformationStatus || incompleteTaskStatus,
  selectThePersonsNeedsStatus: taskListStatus.selectThePersonsNeedsStatus || incompleteTaskStatus,
  addAdditionalSupportNeedsStatus: taskListStatus.addAdditionalSupportNeedsStatus || incompleteTaskStatus,
  addAdditionalInformationStatus: taskListStatus.addAdditionalInformationStatus || incompleteTaskStatus,
  selectAnAreaForReferralStatus: taskListStatus.selectAnAreaForReferralStatus || incompleteTaskStatus,
  contactDetailsStatus: taskListStatus.contactDetailsStatus || {
    isProbationPractitioner: true,
    status: incompleteTaskStatus,
  },
  checkYourAnswersStatus: taskListStatus.checkYourAnswersStatus || cannotStartTaskStatus,
})

const stubGetIcsFeedbackPage = (
  caseRefId: string,
  page: string,
  jsonBody: object,
  httpStatus = 200,
): SuperAgentRequest =>
  stubFor({
    request: {
      method: 'GET',
      urlPathPattern: `/community-support/bff/ics-feedback/${caseRefId}/${page}`,
    },
    response: {
      status: httpStatus,
      headers: { 'Content-Type': 'application/json;charset=UTF-8' },
      jsonBody,
      transformers: ['response-template'],
    },
  })

const stubPostIcsFeedbackPage = <T>(caseRefId: string, page: string, icsId: string, jsonBody: T) =>
  stubFor({
    request: {
      method: 'POST',
      urlPath: `/community-support/bff/ics-feedback/${caseRefId}/${page}`,
      bodyPatterns: [{ equalToJson: JSON.stringify({ icsId }) }],
    },
    response: { status: 200, headers: { 'Content-Type': 'application/json' }, jsonBody },
  })

const stubGetIcsFeedbackDidSessionTakePlace = (caseRefId: string, appointment: AppointmentIcsResponse) =>
  stubPostIcsFeedbackPage<IcsFeedbackDidSessionTakePlaceBffDto>(
    caseRefId,
    'did-session-take-place',
    appointment.appointmentIcsId,
    { appointmentType: appointment.appointmentType, sessionMethod: appointment.sessionMethod },
  )

const stubGetIcsFeedbackAttendance = (caseRefId: string, appointment: AppointmentIcsResponse) => {
  const body: IcsFeedbackAttendanceBffDto = {
    referralFirstName: appointment.referralFirstName,
    date: appointment.appointmentDate,
    time: appointment.appointmentTime,
  }
  return stubGetIcsFeedbackPage(caseRefId, `ics/${appointment.appointmentIcsId}/attendance`, body)
}

const stubGetIcsFeedbackExistingSupportNeeds = (caseRefId: string, referralSupportNeeds: Record<string, string> = {}) =>
  stubGetIcsFeedbackPage(caseRefId, 'identified-additional-support-needs', {
    referralFirstName: 'John',
    referralSupportNeeds,
  })

const stubGetIcsFeedbackHowSessionTookPlace = (
  caseRefId: string,
  icsId: string,
  probationOffices: ProbationOffice[],
): SuperAgentRequest =>
  stubFor({
    request: {
      method: 'GET',
      urlPath: `/community-support/bff/ics-feedback/${caseRefId}/ics/${icsId}/how-session-took-place`,
    },
    response: {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      jsonBody: { probationOffices },
    },
  })

const stubGetIcsFeedbackSessionDetails = (caseRefId: string, appointment: AppointmentIcsResponse) =>
  stubPostIcsFeedbackPage<IcsFeedbackSessionDetailsBffDto>(caseRefId, 'session-details', appointment.appointmentIcsId, {
    referralFirstName: appointment.referralFirstName,
    date: appointment.appointmentDate,
    time: appointment.appointmentTime,
  })

const stubGetIcsViewOrChange = (caseRefId: string, appointment: AppointmentIcsResponse) => {
  const body: IcsViewOrChangeBffDto = {
    referralFirstName: appointment.referralFirstName,
    referralLastName: appointment.referralLastName,
    appointmentDate: appointment.appointmentDate,
    appointmentTime: appointment.appointmentTime,
    sessionMethod: appointment.sessionMethod,
    sessionCommunications: appointment.sessionCommunications,
    changeAppointmentDetails: appointment.changeAppointmentDetails,
  }
  return stubFor({
    request: {
      method: 'GET',
      urlPathPattern: `/community-support/bff/referral-details/${caseRefId}/ics-view-or-change`,
    },
    response: {
      status: 200,
      headers: { 'Content-Type': 'application/json;charset=UTF-8' },
      jsonBody: body,
      transformers: ['response-template'],
    },
  })
}

const stubGetIcsChangeDetails = (caseRefId: string, appointment: AppointmentIcsResponse) => {
  const body: IcsChangeDetailsBffDto = {
    firstName: appointment.referralFirstName,
    personIdentifier: referralInformationInCommunity.personIdentifier,
    referralDate: referralInformationInCommunity.referralDate,
    appointmentDate: appointment.appointmentDate,
    appointmentTime: appointment.appointmentTime,
    sessionMethod: appointment.sessionMethod,
    sessionCommunications: appointment.sessionCommunications,
  }
  return stubFor({
    request: {
      method: 'GET',
      urlPathPattern: `/community-support/bff/referral/${caseRefId}/ics-change-details`,
    },
    response: {
      status: 200,
      headers: { 'Content-Type': 'application/json;charset=UTF-8' },
      jsonBody: body,
      transformers: ['response-template'],
    },
  })
}

const stubGetIcsChangeReason = (caseRefId: string, body: IcsChangeReasonBffDto): SuperAgentRequest =>
  stubFor({
    request: {
      method: 'GET',
      urlPathPattern: `/community-support/bff/referral/${caseRefId}/ics-change-details/reason`,
    },
    response: {
      status: 200,
      headers: { 'Content-Type': 'application/json;charset=UTF-8' },
      jsonBody: body,
      transformers: ['response-template'],
    },
  })

export default {
  stubGetIcsFeedbackPage,
  stubGetIcsFeedbackDidSessionTakePlace,
  stubGetIcsFeedbackAttendance,
  stubGetIcsFeedbackExistingSupportNeeds,
  stubGetIcsFeedbackSessionDetails,
  stubGetIcsFeedbackHowSessionTookPlace,
  stubGetIcsViewOrChange,
  stubGetIcsChangeDetails,
  stubGetIcsChangeReason,
  stubPing: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: '/community-support/health',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { status: httpStatus === 200 ? 'UP' : 'DOWN' },
      },
    }),
  stubGetPerson: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/person/.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          personIdentifier: '{{request.pathSegments.[3]}}',
          crn: 'X320741',
          prisonNumbers: ['A1234BC', 'B1234CD', 'C1234DE'],
          id: '11ea5182-09a2-4f3a-b07c-76ad5e6b765a',
          firstName: 'Alex',
          lastName: 'River',
          dateOfBirth: '20 Feb 1975 (51 years old)',
          sex: 'Male',
          additionalDetails: {
            ethnicity: 'White: British/English/Welsh/Scottish/Northern Irish',
            preferredLanguage: 'English',
            neurodiverseConditions: 'N/A',
            religionOrBelief: 'No religion',
            nationalities: ['Argentine', 'Brazilian'],
            interestToImmigration: false,
            address: 'Derwent Centre, 1 Stuart Street, Derby, DE1 2EQ',
            addressType: 'Main residence',
            addressTypeVerified: true,
            addressStartDate: '1 Jan 2026',
            addressNotes: 'No notes',
            noFixedAbode: false,
            phoneNumber: '01234567890',
            mobileNumber: '09876543210',
            emailAddress: 'alex.river@test.com',
            disability: true,
          },
          personDetailsAndCircumstances: {
            preferredLanguage: 'English',
            personalCircumstances: [
              {
                description: 'Employment',
                subDescription: 'Full Time Employed',
                updatedAt: '01/02/2020',
              },
              {
                description: 'Relationship',
                subDescription: 'Married / Civil Partnership',
                updatedAt: '01/01/2020',
              },
              {
                description: 'Dependants',
                subDescription: 'Has Dependants',
                updatedAt: '01/03/2020',
              },
            ],
            disabilities: [
              {
                type: 'NDC',
                description: 'Neurodiverse conditions',
                updatedAt: '01/04/2020',
              },
            ],
            offenderPersonalityDisorder: 'Yes',
            ofHomeOfficeInterest: true,
            homeOfficeInterestNotes: 'Claiming asylum from Iran',
          },
        },
        transformers: ['response-template'],
      },
    }),
  stubGetCommunitySupportServices: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/referral-select-a-service',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          personId: '11ea5182-09a2-4f3a-b07c-76ad5e6b765a',
          communitySupportServices: [
            {
              id: 'service-id-123',
              region: 'North West',
              name: 'Accommodation support',
              providerName: 'Community Support Provider',
              description: 'Support for accommodation and independent living.',
            },
          ],
        },
      },
    }),
  stubGetCommunitySupportServicesTwoOptions: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/referral-select-a-service',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          personId: '11ea5182-09a2-4f3a-b07c-76ad5e6b765a',
          communitySupportServices: [
            {
              id: 'service-id-123',
              region: 'North West',
              name: 'First Accommodation support',
              providerName: 'Community Support Provider',
              description: 'Support for accommodation and independent living.',
            },
            {
              id: 'service-id-1456',
              region: 'North West',
              name: 'Second Accommodation support',
              providerName: 'Community Support Provider',
              description: 'Support for accommodation and independent living.',
            },
          ],
        },
      },
    }),
  stubGetCommunitySupportServiceProviders: (
    communitySupportServices: CommunitySupportServicesProvider['communitySupportServices'],
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/referral-select-a-service',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { communitySupportServices },
      },
    }),
  stubCreateReferral: (
    referralInformation: ReferralInformation = referralInformationInCommunity,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: '/community-support/referral',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: referralInformation,
      },
    }),

  stubSubmitReferral: (
    referralId: string,
    submitReferralResponse: SubmitReferralResponse = referralInformationInCommunity,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/${referralId}/submit-a-referral`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: submitReferralResponse,
      },
    }),

  stubWithdrawReferral: (
    referralReference: string,
    expectedBody?: WithdrawReferralRequest,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/referral/${referralReference}/withdraw`,
        ...(expectedBody ? { bodyPatterns: [{ equalToJson: JSON.stringify(expectedBody) }] } : {}),
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {},
      },
    }),

  stubGetReferral: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/referral-details/.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          id: '{{request.path.[3]}}',
          referenceNumber: 'QD0878DE',
          crn: 'CRN123',
          firstName: 'John',
          lastName: 'Doe',
        },
        transformers: ['response-template'],
      },
    }),

  stubGetUnassignedCases: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/case-list/unassigned.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          content: [
            {
              referralId: 'referral123',
              personName: 'John Doe',
              personIdentifier: 'CRN123',
              date: '01/06/24',
              caseWorkers: [],
            },
          ],
          page: 0,
          size: 10,
          totalElements: 10,
          totalPages: 1,
        },
      },
    }),
  stubGetInProgressCase: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/case-list/in-progress.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          content: [
            {
              referralId: 'referral123',
              personName: 'John Doe',
              personIdentifier: 'CRN123',
              date: '01/06/24',
              caseWorkers: ['Worker 1', 'Worker 2'],
            },
          ],
          page: 0,
          size: 10,
          totalElements: 10,
          totalPages: 1,
        },
      },
    }),
  stubGetInProgressFiftyCases: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/case-list/in-progress.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          content: duplicateData(
            {
              referralId: 'referral123',
              personName: 'John Doe',
              personIdentifier: 'CRN123',
              date: '01/06/24',
              caseWorkers: ['Worker 1', 'Worker 2'],
            },
            10,
          ),
          page: 2,
          size: 10,
          totalElements: 50,
          totalPages: 5,
        },
      },
    }),
  stubGetUnassignedNoCases: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/case-list/unassigned.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          content: [],
          page: 0,
          size: 0,
          totalElements: 0,
          totalPages: 0,
        },
      },
    }),
  stubNewReferralUserAssignments: (
    referralId: string,
    responseBody: ReferralUserAssignmentsResponse = { success: true, message: '', succeededList: [], failureList: [] },
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral-assignments/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: responseBody,
        transformers: ['response-template'],
      },
    }),
  stubGetReferralUserAssignments: (
    referralId: string,
    responseBody: CaseWorkerDto[],
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral-assignments/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: responseBody,
        transformers: ['response-template'],
      },
    }),
  stubPostReferralUserAssignments: (
    referralId: string,
    expectedResponse: ReferralUserAssignmentsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/referral/${referralId}/assign`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: expectedResponse,
        transformers: ['response-template'],
      },
    }),
  stubGetReferralDetailsPage: (
    httpStatus: number = 200,
    referralId: string | null = null,
    personNumber: string = 'CRN123',
    assignedTo: CaseWorkerDto[] = [],
    withdrawReferral: boolean = false,
    withdrawalCreationDate?: string,
    withdrawnBySameUser?: boolean,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: '/community-support/bff/referral-details-page/.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: referralDetailsPageData(
          referralId,
          personNumber,
          assignedTo,
          withdrawReferral,
          withdrawalCreationDate,
          withdrawnBySameUser,
        ),
        transformers: ['response-template'],
      },
    }),
  stubGetProbationOffices: (mockData: ProbationOffice[], httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: '/.*reference-data/probation-offices',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockData,
      },
    }),
  stubGetCreateAppointmentReferenceData: (caseRefId: string, mockData: unknown, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseRefId}/create-an-appointment/appointment-type`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockData,
        transformers: ['response-template'],
      },
    }),
  stubGetICS: (caseRefId: string, mockData: AppointmentIcsResponse, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral-details/${caseRefId}/ics`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockData,
        transformers: ['response-template'],
      },
    }),
  stubGetICSNotFound: (caseRefId: string): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral-details/${caseRefId}/ics`,
      },
      response: {
        status: 404,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: undefined,
        transformers: ['response-template'],
      },
    }),
  stubSubmitICS: (caseRefId: string, mockRespData: AppointmentIcsResponse, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/referral/${caseRefId}/ics`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockRespData,
      },
    }),
  stubSubmitAppointment: (
    caseRefId: string,
    mockRespData: AppointmentIcsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/referral/${caseRefId}/appointment`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockRespData,
      },
    }),
  stubRescheduleICS: (caseRefId: string, mockRespData: AppointmentIcsResponse, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PUT',
        urlPathPattern: `/community-support/referral/${caseRefId}/ics`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockRespData,
      },
    }),
  stubGetIcsById: (
    referralId: string,
    icsId: string,
    mockData: AppointmentIcsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${referralId}/ics/${icsId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockData,
      },
    }),
  stubGetReferralProgress: (
    referralProgress: ReferralProgress,
    caseReference: string,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral-details/${caseReference}/progress`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: referralProgress,
        transformers: ['response-template'],
      },
    }),
  stubGetReferralAppointments: (
    appointments: ReferralAppointmentsBffResponseDto,
    caseReference: string,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/appointments`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: appointments,
      },
    }),
  stubGetReferralNotes: (notes: object, caseReference: string, page?: number, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/notes`,
        ...(page === undefined ? {} : { queryParameters: { page: { equalTo: page.toString() } } }),
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: notes,
      },
    }),
  stubGetCaseNote: (
    note: CaseNoteBffResponseDto,
    caseReference: string,
    caseNoteId: string,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/community-support/bff/referral/${caseReference}/case-note/${caseNoteId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: note,
      },
    }),
  stubGetNonContactSession: (
    session: NonContactSessionBffResponseDto,
    caseReference: string,
    sessionId: string,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/community-support/bff/referral/${caseReference}/non-contact-session/${sessionId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: session,
      },
    }),
  stubGetReferralPathways: (pathways: object, caseReference: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/notes/pathways`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: pathways,
      },
    }),
  stubGetDttSubmission: (
    caseReference: string,
    submissionId: string,
    jsonBody: DttSubmissionBffDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/community-support/bff/referral/${caseReference}/report/jcs/submissions/${submissionId}`,
      },
      response: { status: httpStatus, headers: { 'Content-Type': 'application/json' }, jsonBody },
    }),
  stubGetReports: (caseReference: string, jsonBody: ReportBffResponse, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: { method: 'GET', urlPath: `/community-support/bff/referral/${caseReference}/reports` },
      response: { status: httpStatus, headers: { 'Content-Type': 'application/json' }, jsonBody },
    }),
  stubDttCheckAnswers: (caseReference: string, jsonBody: DttCheckAnswersBffDto): SuperAgentRequest =>
    stubFor({
      request: { method: 'GET', urlPath: `/community-support/bff/referral/${caseReference}/report/jcs/check-answers` },
      response: { status: 200, headers: { 'Content-Type': 'application/json' }, jsonBody },
    }),
  stubDttQuestions: (caseReference: string, ordinal: number, jsonBody: QuestionGroupBffDto): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/community-support/bff/referral/${caseReference}/report/jcs/questions/${ordinal}`,
      },
      response: { status: 200, headers: { 'Content-Type': 'application/json' }, jsonBody },
    }),
  stubDttStart: (caseReference: string): SuperAgentRequest =>
    stubFor({
      request: { method: 'GET', urlPath: `/community-support/bff/referral/${caseReference}/report/add/jcs` },
      response: { status: 200, headers: { 'Content-Type': 'application/json' }, jsonBody: { firstName: 'John' } },
    }),
  stubDttSubmission: (caseReference: string, expectedBody: DttSubmissionRequest, httpStatus = 201): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPath: `/community-support/referral/${caseReference}/dtt/submissions`,
        bodyPatterns: [{ equalToJson: JSON.stringify(expectedBody) }],
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json' },
        jsonBody: { id: '66666666-6666-4666-8666-666666666666', versionId: expectedBody.versionId },
      },
    }),
  stubSubmitCaseNote: (caseReference: string, expectedBody?: object, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/referral/${caseReference}/case-note`,
        ...(expectedBody ? { bodyPatterns: [{ equalToJson: JSON.stringify(expectedBody) }] } : {}),
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { success: true, message: 'Case note submitted' },
      },
    }),
  stubSubmitNonContactSession: (caseReference: string, expectedBody?: object, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/referral/${caseReference}/non-contact-session`,
        ...(expectedBody ? { bodyPatterns: [{ equalToJson: JSON.stringify(expectedBody) }] } : {}),
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { success: true, message: 'Non-contact session submitted' },
      },
    }),
  stubIcsFeedbackSubmission: (
    icsFeedback: IcsFeedbackSubmission,
    icsId: string,
    caseRefId: string,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPathPattern: `/community-support/referral/${caseRefId}/ics/${icsId}/feedback`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: icsFeedback,
        transformers: ['response-template'],
      },
    }),
  stubGetReferralInformation: (
    httpStatus = 200,
    caseReference: string | null = null,
    referralInformation: ReferralInformation = referralInformationInCommunity,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral-information/${caseReference}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: referralInformation,
        transformers: ['response-template'],
      },
    }),
  stubGetCheckDraftReferralDetails: (
    referralId: string,
    draftReferralDetails: CheckDraftReferralDetailsDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/check-draft-referral-details/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: draftReferralDetails,
        transformers: ['response-template'],
      },
    }),
  stubGetActionPlanSummary: (
    caseReference: string,
    actionPlanSummary: ActionPlanSummaryDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/action-plan`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: actionPlanSummary,
      },
    }),
  stubSubmitAction: (caseReference: string, response: ActionPlanActionResponse, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPath: `/community-support/referral/${caseReference}/action-plan/action`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
      },
    }),
  stubGetSessionDeliveryDetails: (
    caseReference: string,
    sessionDeliveryDetails: ActionPlanSessionDeliveryDetailsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/action-plan/session-delivery-details/session-delivery`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: sessionDeliveryDetails,
      },
    }),
  stubGetSessionDeliveryCheckYourAnswers: (
    caseReference: string,
    checkYourAnswers: ActionPlanSessionDeliveryDetailsResponse,
    isServiceEndDateChanged = false,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: `/community-support/bff/referral/${caseReference}/action-plan/session-delivery-details/check-your-answers`,
        queryParameters: {
          isServiceEndDateChanged: { equalTo: String(isServiceEndDateChanged) },
        },
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: checkYourAnswers,
      },
    }),
  stubSubmitActionPlan: (caseReference: string): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPath: `/community-support/referral/${caseReference}/action-plan`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { success: true, message: 'Submitted' },
      },
    }),
  stubSubmitServiceDelivery: (
    caseReference: string,
    response: ActionPlanSessionDeliveryDetailsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPath: `/community-support/referral/${caseReference}/action-plan/session-delivery-details`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
      },
    }),
  stubGetRisksAndAdjustments: (
    caseReference: string,
    risksAndAdjustments: ActionPlanSessionDeliveryDetailsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/action-plan/service-delivery-details/risks-and-adjustments`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: risksAndAdjustments,
      },
    }),
  stubGetActionPlanNeedsAndOutcomes: (
    needsAndOutcomes: ActionPlanSelectANeedResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: '/community-support/bff/referral/action-plan/select-a-need',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: needsAndOutcomes,
      },
    }),
  stubGetCheckServiceEndDate: (
    caseReference: string,
    checkServiceEndDate: ActionPlanSessionDeliveryDetailsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/action-plan/service-delivery-details/confirm-service-end-date`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: checkServiceEndDate,
      },
    }),
  stubGetUpdateServiceEndDate: (
    caseReference: string,
    checkServiceEndDate: ActionPlanSessionDeliveryDetailsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/action-plan/service-delivery-details/update-service-end-date`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: checkServiceEndDate,
      },
    }),
  stubGetPersonInvolvement: (
    caseReference: string,
    personInvolvement: ActionPlanSessionDeliveryDetailsResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseReference}/action-plan/service-delivery-details/person-involvement`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: personInvolvement,
      },
    }),
  stubGetWithdrawalReasons: (
    withdrawalReasons: WithdrawalReasonsGroupedBffResponseDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: '/community-support/bff/referral/withdrawal-reasons',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: withdrawalReasons,
      },
    }),
  stubGetPersonalDetails: (
    personIdentifier: string,
    personalDetails: ConfirmPersonDetailsBffDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/confirm-person-details/${personIdentifier}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: personalDetails,
        transformers: ['response-template'],
      },
    }),
  stubGetRoshRisks: (referralId: string, risk: CommunitySupportRiskDto, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/risk-information/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: risk,
        transformers: ['response-template'],
      },
    }),
  stubGetTaskListStatus: (
    referralId: string,
    taskListStatus: TaskListStatusStub,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/task-list-status/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: buildTaskListStatus(taskListStatus),
        transformers: ['response-template'],
      },
    }),
  stubGetConfirmPersonalDetailsData: (
    referralId: string,
    response: ConfirmPersonDetailsBffDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/confirm-person-details/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubSaveRiskInformation: (
    referralId: string,
    riskInformation: CommunitySupportRiskInformationDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PUT',
        urlPathPattern: `/community-support/draft-referral/risk-information/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: riskInformation,
        transformers: ['response-template'],
      },
    }),
  stubGetIcsSessionDetails: (
    caseRefId: string,
    icsId: string,
    icsAppointmentDetails: IcsAppointmentDetailsBffDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/referral/${caseRefId}/ics/${icsId}/details`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: icsAppointmentDetails,
        transformers: ['response-template'],
      },
    }),
  stubGetIcsSessionFeedback: (
    icsFeedbackId: string,
    icsFeedbackSubmissionResponse: IcsFeedbackSubmissionResponse,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/ics-feedback/${icsFeedbackId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: icsFeedbackSubmissionResponse,
        transformers: ['response-template'],
      },
    }),
  stubGetAdditionalSupportNeeds: (
    referralId: string,
    data: AdditionalSupportNeedsDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/additional-support-needs/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: data,
        transformers: ['response-template'],
      },
    }),
  stubGetAreaConfirmationDetails: (
    referralId: string,
    providerId: string,
    areaConfirmationDetails: AreaConfirmationBffResponseDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/${referralId}/community-service-provider/${providerId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: areaConfirmationDetails,
        transformers: ['response-template'],
      },
    }),
  stubSaveCommunityServiceProvider: (
    referralId: string,
    response: CommunityServiceProviderBffResponseDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/community-service-provider/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubGetServiceEndDatePage: (
    referralId: string,
    response: Record<string, unknown>,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/service-end-date-page/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubUpdateServiceEndDatePage: (
    referralId: string,
    response: Record<string, unknown>,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/referral/${referralId}/service-end-date`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubGetServiceDaysPage: (referralId: string, response: ServiceDaysPageDto, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/service-days-page/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubUpdateServiceDaysPage: (referralId: string, response: ServiceDaysPageDto, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/${referralId}/service-days`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubGetSentenceCandidates: (referralId: string, response: SentenceCandidates, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/${referralId}/sentences`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
      },
    }),
  stubSelectSentence: (referralId: string, response: OffenceSentenceInfoBffResponseDto): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/${referralId}/sentence`,
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
      },
    }),
  stubGetOffenceSentencePage: (
    referralId: string,
    response: OffenceSentenceInfoBffResponseDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/${referralId}/offence-sentence`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubUpdateOffenceSentencePage: (
    referralId: string,
    response: OffenceSentenceInfoBffResponseDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/${referralId}/offence-sentence`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: response,
        transformers: ['response-template'],
      },
    }),
  stubSubmitAdditionalSupportNeeds: (referralId: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/additional-support-needs/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {},
        transformers: ['response-template'],
      },
    }),
  stubGetNeedsAnInterpreter: (
    referralId: string,
    needs: NeedsInterpreterBffResponseDto,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/needs-interpreter/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: needs,
        transformers: ['response-template'],
      },
    }),
  stubSubmitNeedsAnInterpreter: (referralId: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/needs-interpreter/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {},
        transformers: ['response-template'],
      },
    }),
  stubGetAdditionalInformationForTheDeliveryPartnerPage: (
    referralId: string,
    details: AdditionalInformationForTheDeliveryPartner,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/additional-information-for-the-delivery-partner/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: details,
        transformers: ['response-template'],
      },
    }),
  stubSubmitAdditionalInformationForTheDeliveryPartnerPage: (referralId: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/additional-information-for-the-delivery-partner/${referralId}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {},
        transformers: ['response-template'],
      },
    }),
  stubGetPDUs: (mockData: PDU[], httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: '/.*reference-data/pdus',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: mockData,
      },
    }),
  stubGetPPDetails: (
    referralId: string,
    ppDetails: ProbationPractitionerDetails,
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/community-support/bff/draft-referral/${referralId}/probation-practitioner-details`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: ppDetails,
        transformers: ['response-template'],
      },
    }),
  stubSubmitPPDetails: (referralId: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/${referralId}/probation-practitioner-details`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {},
        transformers: ['response-template'],
      },
    }),
  stubSubmitContactDetails: (referralId: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'PATCH',
        urlPathPattern: `/community-support/draft-referral/${referralId}/main-point-of-contact-details`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {},
        transformers: ['response-template'],
      },
    }),
}

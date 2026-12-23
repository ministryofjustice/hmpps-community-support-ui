import { ApiConfig, RestClient, asSystem } from '@ministryofjustice/hmpps-rest-client'
import type { AuthenticationClient } from '@ministryofjustice/hmpps-auth-clients'
import type {
  CommunitySupportServicesProvider,
  Referral,
  Person,
  CreateReferralRequest,
  ReferralInformation,
  SubmitReferralResponse,
  CaseList,
  PagedRequest,
  ReferralUserAssignmentsRequest,
  ReferralUserAssignmentsResponse,
  CaseWorkerDto,
  ReferralDetailsResponseDto,
  CreateAppointmentRequest,
  AppointmentIcsResponse,
  ReferralProgress,
  ReferralAppointmentsBffResponseDto,
  ReferralNotesBffResponseDto,
  CaseNoteBffResponseDto,
  NonContactSessionBffResponseDto,
  IcsFeedbackSubmission,
  IcsFeedbackSubmissionResponse,
  ChangeAppointmentDetails,
  ConfirmPersonDetailsBffDto,
  ProbationOffice,
  AdditionalSupportNeedsDto,
  TaskListStatusDto,
  NeedsInterpreterBffResponseDto,
  CommunitySupportRiskDto,
  CommunitySupportRiskInformationDto,
  ReferralCriminogenicNeedsDto,
  CriminogenicNeedsRequest,
  ActionPlanSummaryDto,
  ActionPlanSubmitResponse,
  ActionPlanActionRequest,
  ActionPlanActionResponse,
  ActionPlanSessionDeliveryDetailsResponse,
  ActionPlanSessionDeliveryDetailsRequest,
  ActionPlanSelectANeedResponse,
  WithdrawalReasonsGroupedBffResponseDto,
  AreaConfirmationBffResponseDto,
  CommunityServiceProviderRequest,
  CommunityServiceProviderBffResponseDto,
  AdditionalSupportNeedsRequest,
  NeedsInterpreterRequest,
  ServiceEndDatePageDto,
  ServiceDaysPageDto,
  ProbationPractitionerDetails,
  UpdateProbationPractitionerDetailsRequest,
  CheckDraftReferralDetailsDto,
  CreateAppointmentReferenceDataBffDto,
  PDU,
  AdditionalInformationForTheDeliveryPartner,
  Selection,
  OffenceSentenceRequest,
  OffenceSentenceInfoBffResponseDto,
  WithdrawReferralRequest,
  ActionPlanNeedsOrderRequest,
  IcsFeedbackWhyDidSessionNotHappenBffDto,
  IcsFeedbackSessionFeedbackBffDto,
  IcsFeedbackNextStepsBffDto,
  IcsFeedbackIssuesOrConcernsBffDto,
  IcsFeedbackIdentifiedAdditionalNeedsBffDto,
  IcsFeedbackHowTheyTriedToContactThePersonBffDto,
  IcsFeedbackDidSessionTakePlaceBffDto,
  IcsFeedbackCheckAnswersBffDto,
  IcsFeedbackAttendanceBffDto,
  IcsFeedbackSessionDetailsBffDto,
  IcsViewOrChangeBffDto,
  IcsChangeDetailsBffDto,
  IcsChangeReasonBffDto,
  IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto,
  ReferenceDataReferralPathwaysDto,
  SubmitCaseNoteRequest,
  SubmitNonContactSessionRequest,
  SuccessMessageResponse,
  IcsFeedbackHowSessionTookPlaceBffDto,
  SentenceCandidates,
  JcsStartBffDto,
  QuestionGroupBffDto,
  DttCheckAnswersBffDto,
  DttSubmissionRequest,
  DttSubmissionResponse,
  IcsAppointmentDetailsBffDto,
} from '@community-support-api'
import config from '../config'
import logger from '../../logger'
import { PagedResponse } from '../@types/communitySupportApi/derived'
import { PathsFor, RequestOptions, ResponseBody, resolvePath } from './typedApi'
import CommunitySupportApiUrls from './communitySupportApiUrls'

export default class CommunitySupportApiClient extends RestClient {
  private readonly urls = new CommunitySupportApiUrls()

  constructor(authenticationClient: AuthenticationClient, apiConfig: ApiConfig = null) {
    super('Community Support API', apiConfig || config.apis.communitySupportService, logger, authenticationClient)
  }

  private makeUrl = this.urls.makeUrl

  // Paths, params, request bodies and responses are checked against the generated OpenAPI types
  private typedGet<P extends PathsFor<'get'>>(
    path: P,
    options: RequestOptions<'get', P>,
    username: string,
  ): Promise<ResponseBody<'get', P>> {
    const { pathParams, query } = options as { pathParams?: Record<string, string>; query?: Record<string, string> }
    return this.get({ path: resolvePath(path, pathParams), query }, asSystem(username))
  }

  private typedPost<P extends PathsFor<'post'>>(
    path: P,
    options: RequestOptions<'post', P>,
    username: string,
  ): Promise<ResponseBody<'post', P>> {
    const { pathParams, query, body } = options as {
      pathParams?: Record<string, string>
      query?: Record<string, string>
      body?: Record<string, unknown>
    }
    return this.post({ path: resolvePath(path, pathParams), query, data: body }, asSystem(username))
  }

  private typedPut<P extends PathsFor<'put'>>(
    path: P,
    options: RequestOptions<'put', P>,
    username: string,
  ): Promise<ResponseBody<'put', P>> {
    const { pathParams, query, body } = options as {
      pathParams?: Record<string, string>
      query?: Record<string, string>
      body?: Record<string, unknown>
    }
    return this.put({ path: resolvePath(path, pathParams), query, data: body }, asSystem(username))
  }

  getCaseDetailsById(referralId: string, username: string): Promise<ReferralDetailsResponseDto> {
    return this.get(
      this.makeUrl('/bff/referral-details-page/{caseIdentifier}', { params: { caseIdentifier: referralId } }),
      asSystem(username),
    )
  }

  async getReferralById(referralId: string, username: string): Promise<Referral> {
    return this.get(this.makeUrl('/bff/referral-details/{referralId}', { params: { referralId } }), asSystem(username))
  }

  async getCommunitySupportServiceProviders(username: string): Promise<CommunitySupportServicesProvider> {
    return this.get(this.makeUrl('/bff/referral-select-a-service'), asSystem(username))
  }

  async getPersonDetailsForPersonSearch(personIdentifier: string, username: string): Promise<Person> {
    return this.get(
      this.makeUrl('/bff/person/{personIdentifier}', { params: { personIdentifier } }),
      asSystem(username),
    )
  }

  async createReferral(referralData: CreateReferralRequest, username: string): Promise<ReferralInformation> {
    return this.post({ ...this.makeUrl('/referral'), data: referralData }, asSystem(username))
  }

  getCheckDraftReferralDetails(referralId: string, username: string): Promise<CheckDraftReferralDetailsDto> {
    return this.get(
      this.makeUrl('/bff/draft-referral/check-draft-referral-details/{referralId}', { params: { referralId } }),
      asSystem(username),
    )
  }

  async submitReferralById(referralId: string, username: string): Promise<SubmitReferralResponse> {
    return this.post(this.makeUrl('/{referralId}/submit-a-referral', { params: { referralId } }), asSystem(username))
  }

  async getCaseList(username: string, page: PagedRequest, assigned: boolean = false): Promise<PagedResponse<CaseList>> {
    return this.get(
      this.makeUrl(assigned ? '/bff/case-list/in-progress' : '/bff/case-list/unassigned', {
        query: { pageable: { page: page.page, size: page.size } },
      }),
      asSystem(username),
    )
  }

  async getReferralUserAssignments(referralId: string, username: string): Promise<CaseWorkerDto[]> {
    return this.get(
      this.makeUrl('/bff/referral-assignments/{identifier}', { params: { identifier: referralId } }),
      asSystem(username),
    )
  }

  async submitReferralUserAssignments(
    referralId: string,
    assignmentsData: ReferralUserAssignmentsRequest,
    username: string,
  ): Promise<ReferralUserAssignmentsResponse> {
    return this.post(
      {
        ...this.makeUrl('/referral/{identifier}/assign', { params: { identifier: referralId } }),
        data: assignmentsData,
      },
      asSystem(username),
    )
  }

  async getProbationOffices(username: string): Promise<ProbationOffice[]> {
    return this.get(this.makeUrl('/bff/reference-data/probation-offices'), asSystem(username))
  }

  async getPDUs(username: string): Promise<PDU[]> {
    return this.get(this.makeUrl('/bff/reference-data/pdus'), asSystem(username))
  }

  getWithdrawalReasons(username: string): Promise<WithdrawalReasonsGroupedBffResponseDto> {
    return this.get(this.makeUrl('/bff/referral/withdrawal-reasons'), asSystem(username))
  }

  getIcsFeedbackWhyDidSessionNotHappen(
    caseRefId: string,
    username: string,
  ): Promise<IcsFeedbackWhyDidSessionNotHappenBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/why-did-the-session-not-happen', {
        params: { caseReference: caseRefId },
      }),
      asSystem(username),
    )
  }

  getIcsFeedbackSessionFeedback(caseRefId: string, username: string): Promise<IcsFeedbackSessionFeedbackBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/session-feedback', { params: { caseReference: caseRefId } }),
      asSystem(username),
    )
  }

  getIcsFeedbackNextSteps(caseRefId: string, username: string): Promise<IcsFeedbackNextStepsBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/next-steps', { params: { caseReference: caseRefId } }),
      asSystem(username),
    )
  }

  getIcsFeedbackIssuesOrConcerns(caseRefId: string, username: string): Promise<IcsFeedbackIssuesOrConcernsBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/issues-or-concerns', { params: { caseReference: caseRefId } }),
      asSystem(username),
    )
  }

  getIcsFeedbackIdentifiedAdditionalNeeds(
    caseRefId: string,
    username: string,
  ): Promise<IcsFeedbackIdentifiedAdditionalNeedsBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/identified-additional-needs', {
        params: { caseReference: caseRefId },
      }),
      asSystem(username),
    )
  }

  getIcsFeedbackHowTheyTriedToContactThePerson(
    caseRefId: string,
    username: string,
  ): Promise<IcsFeedbackHowTheyTriedToContactThePersonBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/how-they-tried-to-contact-the-person', {
        params: { caseReference: caseRefId },
      }),
      asSystem(username),
    )
  }

  getIcsFeedbackDidSessionTakePlace(
    caseRefId: string,
    icsId: string,
    username: string,
  ): Promise<IcsFeedbackDidSessionTakePlaceBffDto> {
    return this.post(
      {
        ...this.makeUrl('/bff/ics-feedback/{caseReference}/did-session-take-place', {
          params: { caseReference: caseRefId },
        }),
        data: { icsId },
      },
      asSystem(username),
    )
  }

  getIcsFeedbackHowSessionTookPlace(
    caseRefId: string,
    icsId: string,
    username: string,
  ): Promise<IcsFeedbackHowSessionTookPlaceBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/ics/{icsId}/how-session-took-place', {
        params: { caseReference: caseRefId, icsId },
      }),
      asSystem(username),
    )
  }

  getIcsFeedbackSessionDetails(
    caseRefId: string,
    icsId: string,
    username: string,
  ): Promise<IcsFeedbackSessionDetailsBffDto> {
    return this.post(
      {
        ...this.makeUrl('/bff/ics-feedback/{caseReference}/session-details', { params: { caseReference: caseRefId } }),
        data: { icsId },
      },
      asSystem(username),
    )
  }

  getIcsFeedbackCheckAnswers(caseRefId: string, username: string): Promise<IcsFeedbackCheckAnswersBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/check-answers', { params: { caseReference: caseRefId } }),
      asSystem(username),
    )
  }

  getIcsFeedbackAttendance(caseRefId: string, icsId: string, username: string): Promise<IcsFeedbackAttendanceBffDto> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{caseReference}/ics/{icsId}/attendance', {
        params: { caseReference: caseRefId, icsId },
      }),
      asSystem(username),
    )
  }

  getIcsViewOrChange(caseRefId: string, username: string): Promise<IcsViewOrChangeBffDto> {
    return this.get(
      this.makeUrl('/bff/referral-details/{caseReference}/ics-view-or-change', {
        params: { caseReference: caseRefId },
      }),
      asSystem(username),
    )
  }

  getIcsChangeDetails(caseRefId: string, username: string): Promise<IcsChangeDetailsBffDto> {
    return this.get(
      this.makeUrl('/bff/referral/{caseReference}/ics-change-details', { params: { caseReference: caseRefId } }),
      asSystem(username),
    )
  }

  getIcsChangeReason(caseRefId: string, username: string): Promise<IcsChangeReasonBffDto> {
    return this.get(
      this.makeUrl('/bff/referral/{caseReference}/ics-change-details/reason', { params: { caseReference: caseRefId } }),
      asSystem(username),
    )
  }

  getCreateAppointmentReferenceData(
    caseReference: string,
    username: string,
  ): Promise<CreateAppointmentReferenceDataBffDto> {
    return this.get(
      this.makeUrl('/bff/referral/{caseReference}/create-an-appointment/appointment-type', {
        params: { caseReference },
      }),
      asSystem(username),
    )
  }

  async submitICS(
    caseRefId: string,
    createAppointmentRequest: CreateAppointmentRequest,
    username: string,
  ): Promise<AppointmentIcsResponse> {
    return this.post(
      {
        ...this.makeUrl('/referral/{caseIdentifier}/ics', { params: { caseIdentifier: caseRefId } }),
        data: createAppointmentRequest,
      },
      asSystem(username),
    )
  }

  async submitAppointment(
    caseRefId: string,
    createAppointmentRequest: CreateAppointmentRequest,
    username: string,
  ): Promise<AppointmentIcsResponse> {
    return this.post(
      {
        ...this.makeUrl('/referral/{caseIdentifier}/appointment', { params: { caseIdentifier: caseRefId } }),
        data: createAppointmentRequest,
      },
      asSystem(username),
    )
  }

  getReferralProgress(caseReference: string, username: string): Promise<ReferralProgress> {
    return this.get(
      this.makeUrl('/bff/referral-details/{referralIdentifier}/progress', {
        params: { referralIdentifier: caseReference },
      }),
      asSystem(username),
    )
  }

  getReferralAppointments(caseReference: string, username: string): Promise<ReferralAppointmentsBffResponseDto> {
    return this.get(
      this.makeUrl('/bff/referral/{caseReference}/appointments', { params: { caseReference } }),
      asSystem(username),
    )
  }

  async getReferralNotes(
    caseReference: string,
    username: string,
    page: PagedRequest = { page: 0, size: 25 },
  ): Promise<ReferralNotesBffResponseDto> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/notes', {
        params: { referralReference: caseReference },
        query: { pageable: { page: page.page, size: page.size } },
      }),
      asSystem(username),
    )
  }

  getCaseNote(caseReference: string, caseNoteId: string, username: string): Promise<CaseNoteBffResponseDto> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/case-note/{caseNoteId}', {
        params: { referralReference: caseReference, caseNoteId },
      }),
      asSystem(username),
    )
  }

  getNonContactSession(
    caseReference: string,
    sessionId: string,
    username: string,
  ): Promise<NonContactSessionBffResponseDto> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/non-contact-session/{sessionId}', {
        params: { referralReference: caseReference, sessionId },
      }),
      asSystem(username),
    )
  }

  getPathways(caseReference: string, username: string): Promise<ReferenceDataReferralPathwaysDto> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/notes/pathways', {
        params: { referralReference: caseReference },
      }),
      asSystem(username),
    )
  }

  submitCaseNote(
    caseReference: string,
    caseNote: SubmitCaseNoteRequest,
    username: string,
  ): Promise<SuccessMessageResponse> {
    return this.post(
      {
        ...this.makeUrl('/referral/{referralReference}/case-note', { params: { referralReference: caseReference } }),
        data: caseNote,
      },
      asSystem(username),
    )
  }

  submitNonContactSession(
    caseReference: string,
    nonContactSession: SubmitNonContactSessionRequest,
    username: string,
  ): Promise<SuccessMessageResponse> {
    return this.post(
      {
        ...this.makeUrl('/referral/{referralReference}/non-contact-session', {
          params: { referralReference: caseReference },
        }),
        data: nonContactSession,
      },
      asSystem(username),
    )
  }

  getReferralInformation(caseReference: string, username: string): Promise<ReferralInformation> {
    return this.get(
      this.makeUrl('/bff/referral-information/{caseIdentifier}', { params: { caseIdentifier: caseReference } }),
      asSystem(username),
    )
  }

  getActionPlanSummary(caseReference: string, username: string): Promise<ActionPlanSummaryDto> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/action-plan', { params: { referralReference: caseReference } }),
      asSystem(username),
    )
  }

  submitAction(
    caseReference: string,
    actionPlanAction: ActionPlanActionRequest,
    username: string,
  ): Promise<ActionPlanActionResponse> {
    return this.post(
      {
        ...this.makeUrl('/referral/{referralReference}/action-plan/action', {
          params: { referralReference: caseReference },
        }),
        data: actionPlanAction,
      },
      asSystem(username),
    )
  }

  deleteAction(caseReference: string, actionId: string, username: string): Promise<ActionPlanActionResponse> {
    return this.delete(
      this.makeUrl('/referral/{referralReference}/action-plan/action/{actionId}', {
        params: { referralReference: caseReference, actionId },
      }),
      asSystem(username),
    )
  }

  getSessionDeliveryDetails(
    caseReference: string,
    username: string,
  ): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/action-plan/session-delivery-details/session-delivery', {
        params: { referralReference: caseReference },
      }),
      asSystem(username),
    )
  }

  submitActionPlan(caseReference: string, username: string): Promise<ActionPlanSubmitResponse> {
    return this.post(
      this.makeUrl('/referral/{referralReference}/action-plan', { params: { referralReference: caseReference } }),
      asSystem(username),
    )
  }

  submitServiceDeliveryDetails(
    caseReference: string,
    request: ActionPlanSessionDeliveryDetailsRequest,
    username: string,
  ): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.patch(
      {
        ...this.makeUrl('/referral/{referralReference}/action-plan/session-delivery-details', {
          params: { referralReference: caseReference },
        }),
        data: request,
      },
      asSystem(username),
    )
  }

  getRisksAndAdjustments(caseReference: string, username: string): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/action-plan/service-delivery-details/risks-and-adjustments', {
        params: { referralReference: caseReference },
      }),
      asSystem(username),
    )
  }

  getServiceEndDateCheck(caseReference: string, username: string): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/action-plan/service-delivery-details/confirm-service-end-date', {
        params: { referralReference: caseReference },
      }),
      asSystem(username),
    )
  }

  getUpdateServiceEndDate(caseReference: string, username: string): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/action-plan/service-delivery-details/update-service-end-date', {
        params: { referralReference: caseReference },
      }),
      asSystem(username),
    )
  }

  getActionPlanNeedsAndOutcomes(referralReference: string, username: string): Promise<ActionPlanSelectANeedResponse> {
    return this.get(
      this.makeUrl('/bff/referral/action-plan/select-a-need', { query: { referralReference } }),
      asSystem(username),
    )
  }

  getPersonInvolvement(caseReference: string, username: string): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/action-plan/service-delivery-details/person-involvement', {
        params: { referralReference: caseReference },
      }),
      asSystem(username),
    )
  }

  getSessionDeliveryCheckYourAnswers(
    caseReference: string,
    username: string,
    isServiceEndDateChanged: boolean,
  ): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      this.makeUrl('/bff/referral/{referralReference}/action-plan/session-delivery-details/check-your-answers', {
        params: { referralReference: caseReference },
        query: { isServiceEndDateChanged },
      }),
      asSystem(username),
    )
  }

  getIcsById(referralId: string, icsId: string, username: string): Promise<AppointmentIcsResponse> {
    return this.get(
      this.makeUrl('/bff/referral/{caseReference}/ics/{icsId}', { params: { caseReference: referralId, icsId } }),
      asSystem(username),
    )
  }

  async submitIcsFeedback(
    caseRefId: string,
    icsId: string,
    icsFeedback: IcsFeedbackSubmission,
    username: string,
  ): Promise<IcsFeedbackSubmissionResponse> {
    return this.post(
      {
        ...this.makeUrl('/referral/{caseReference}/ics/{icsId}/feedback', {
          params: { caseReference: caseRefId, icsId },
        }),
        data: icsFeedback,
      },
      asSystem(username),
    )
  }

  submitRescheduleICS(
    caseRefId: string,
    rescheduleAppointmentRequest: CreateAppointmentRequest & ChangeAppointmentDetails,
    username: string,
  ): Promise<AppointmentIcsResponse> {
    return this.put(
      {
        ...this.makeUrl('/referral/{caseReference}/ics', { params: { caseReference: caseRefId } }),
        data: rescheduleAppointmentRequest,
      },
      asSystem(username),
    )
  }

  getIcsSessionFeedback(icsFeedbackId: string, username: string): Promise<IcsFeedbackSubmissionResponse> {
    return this.get(
      this.makeUrl('/bff/ics-feedback/{icsFeedbackId}', { params: { icsFeedbackId } }),
      asSystem(username),
    )
  }

  getIcsSessionDetails(caseReference: string, icsId: string, username: string): Promise<IcsAppointmentDetailsBffDto> {
    return this.get({ path: `/bff/referral/${caseReference}/ics/${icsId}/details` }, asSystem(username))
  }

  getPersonalDetails(referralId: string, username: string): Promise<ConfirmPersonDetailsBffDto> {
    return this.get(
      this.makeUrl('/bff/confirm-person-details/{referralId}', { params: { referralId } }),
      asSystem(username),
    )
  }

  getAdditionalSupportNeeds(id: string, username: string): Promise<AdditionalSupportNeedsDto> {
    return this.get(
      this.makeUrl('/bff/draft-referral/additional-support-needs/{referralId}', { params: { referralId: id } }),
      asSystem(username),
    )
  }

  async getExistingSupportNeeds(
    caseReference: string,
    username: string,
  ): Promise<IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto> {
    return this.get<IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto>(
      this.makeUrl('/bff/ics-feedback/{caseReference}/identified-additional-support-needs', {
        params: { caseReference },
      }),
      asSystem(username),
    )
  }

  getTaskListStatus(referralId: string, username: string): Promise<TaskListStatusDto> {
    return this.get(this.makeUrl('/bff/task-list-status/{referralId}', { params: { referralId } }), asSystem(username))
  }

  getNeedsInterpreterPageData(referralId: string, username: string): Promise<NeedsInterpreterBffResponseDto> {
    return this.get(
      this.makeUrl('/bff/draft-referral/needs-interpreter/{referralId}', { params: { referralId } }),
      asSystem(username),
    )
  }

  getRoshRisksByReferralId(referralId: string, username: string): Promise<CommunitySupportRiskDto> {
    return this.get(
      this.makeUrl('/bff/draft-referral/risk-information/{referralId}', { params: { referralId } }),
      asSystem(username),
    )
  }

  saveRiskInformation(
    referralId: string,
    riskInformation: CommunitySupportRiskInformationDto,
    username: string,
  ): Promise<CommunitySupportRiskInformationDto> {
    return this.put(
      {
        ...this.makeUrl('/draft-referral/risk-information/{referralId}', { params: { referralId } }),
        data: riskInformation,
      },
      asSystem(username),
    )
  }

  getPersonNeeds(draftReferralId: string, username: string): Promise<ReferralCriminogenicNeedsDto> {
    return this.get(
      this.makeUrl('/bff/draft-referral/person-needs/{referralId}', { params: { referralId: draftReferralId } }),
      asSystem(username),
    )
  }

  savePersonNeeds(
    draftReferralId: string,
    personNeeds: CriminogenicNeedsRequest,
    username: string,
  ): Promise<ReferralCriminogenicNeedsDto> {
    return this.patch(
      {
        ...this.makeUrl('/draft-referral/person-needs/{referralId}', { params: { referralId: draftReferralId } }),
        data: personNeeds,
      },
      asSystem(username),
    )
  }

  getCommunityServiceProviderDetails(
    referralId: string,
    providerId: string,
    username: string,
  ): Promise<AreaConfirmationBffResponseDto> {
    return this.get(
      this.makeUrl('/bff/draft-referral/{referralId}/community-service-provider/{providerId}', {
        params: { referralId, providerId },
      }),
      asSystem(username),
    )
  }

  saveCommunityServiceProvider(
    referralId: string,
    request: CommunityServiceProviderRequest,
    username: string,
  ): Promise<CommunityServiceProviderBffResponseDto> {
    return this.patch(
      {
        ...this.makeUrl('/draft-referral/community-service-provider/{referralId}', { params: { referralId } }),
        data: request,
      },
      asSystem(username),
    )
  }

  getServiceEndDatePage(caseIdentifier: string, username: string): Promise<ServiceEndDatePageDto> {
    return this.get(
      this.makeUrl('/bff/service-end-date-page/{referralId}', { params: { referralId: caseIdentifier } }),
      asSystem(username),
    )
  }

  updateServiceEndDatePage(
    referralId: string,
    data: ServiceEndDatePageDto,
    username: string,
  ): Promise<ServiceEndDatePageDto> {
    return this.patch(
      { ...this.makeUrl('/referral/{referralId}/service-end-date', { params: { referralId } }), data },
      asSystem(username),
    )
  }

  getServiceDaysPage(caseIdentifier: string, username: string): Promise<ServiceDaysPageDto> {
    return this.get(
      this.makeUrl('/bff/service-days-page/{referralId}', { params: { referralId: caseIdentifier } }),
      asSystem(username),
    )
  }

  updateServiceDaysPage(referralId: string, data: ServiceDaysPageDto, username: string): Promise<ServiceDaysPageDto> {
    return this.patch(
      { ...this.makeUrl('/draft-referral/{referralId}/service-days', { params: { referralId } }), data },
      asSystem(username),
    )
  }

  getOffenceSentencePage(
    referralId: string,
    username: string,
    sentenceId?: string,
  ): Promise<OffenceSentenceInfoBffResponseDto> {
    return this.get(
      this.makeUrl('/bff/draft-referral/{referralId}/offence-sentence', {
        params: { referralId },
        query: { sentenceId: sentenceId || undefined },
      }),
      asSystem(username),
    )
  }

  getSentenceCandidates(referralId: string, username: string): Promise<SentenceCandidates> {
    return this.get(
      this.makeUrl('/bff/draft-referral/{referralId}/sentences', { params: { referralId } }),
      asSystem(username),
    )
  }

  selectSentence(referralId: string, sentenceId: string, username: string): Promise<OffenceSentenceInfoBffResponseDto> {
    return this.patch(
      { ...this.makeUrl('/draft-referral/{referralId}/sentence', { params: { referralId } }), data: { sentenceId } },
      asSystem(username),
    )
  }

  updateOffenceSentencePage(
    referralId: string,
    data: OffenceSentenceRequest,
    username: string,
  ): Promise<OffenceSentenceInfoBffResponseDto> {
    return this.patch(
      { ...this.makeUrl('/draft-referral/{referralId}/offence-sentence', { params: { referralId } }), data },
      asSystem(username),
    )
  }

  submitAdditionalSupportNeeds(data: AdditionalSupportNeedsRequest, referralId: string, username: string) {
    return this.patch(
      { ...this.makeUrl('/draft-referral/additional-support-needs/{referralId}', { params: { referralId } }), data },
      asSystem(username),
    )
  }

  submitNeedsAnInterpreter(data: NeedsInterpreterRequest, draftReferralId: string, username: string) {
    return this.patch(
      {
        ...this.makeUrl('/draft-referral/needs-interpreter/{referralId}', { params: { referralId: draftReferralId } }),
        data,
      },
      asSystem(username),
    )
  }

  getPPDetails(referralId: string, username: string): Promise<ProbationPractitionerDetails> {
    return this.get(
      this.makeUrl('/bff/draft-referral/{referralId}/probation-practitioner-details', { params: { referralId } }),
      asSystem(username),
    )
  }

  submitPPDetails(draftReferralId: string, username: string, ppDetails: UpdateProbationPractitionerDetailsRequest) {
    return this.patch(
      {
        ...this.makeUrl('/draft-referral/{referralId}/probation-practitioner-details', {
          params: { referralId: draftReferralId },
        }),
        data: ppDetails,
      },
      asSystem(username),
    )
  }

  submitContactDetails(
    draftReferralId: string,
    username: string,
    contactDetails: UpdateProbationPractitionerDetailsRequest,
  ) {
    return this.patch(
      {
        ...this.makeUrl('/draft-referral/{referralId}/main-point-of-contact-details', {
          params: { referralId: draftReferralId },
        }),
        data: contactDetails,
      },
      asSystem(username),
    )
  }

  getAdditionalInformationForDeliveryPartner(
    draftReferralId: string,
    username: string,
  ): Promise<AdditionalInformationForTheDeliveryPartner> {
    return this.get(
      this.makeUrl('/bff/draft-referral/additional-information-for-the-delivery-partner/{referralId}', {
        params: { referralId: draftReferralId },
      }),
      asSystem(username),
    )
  }

  getStartJusticeCapitalSurvey(caseReference: string, username: string): Promise<JcsStartBffDto> {
    return this.get(
      this.makeUrl('/bff/referral/{caseReference}/report/add/jcs', { params: { caseReference } }),
      asSystem(username),
    )
  }

  submitAdditionalInformationForDeliveryPartner(data: Selection, draftReferralId: string, username: string) {
    return this.patch(
      {
        ...this.makeUrl('/draft-referral/additional-information-for-the-delivery-partner/{referralId}', {
          params: { referralId: draftReferralId },
        }),
        data,
      },
      asSystem(username),
    )
  }

  withdrawReferral(referralReference: string, data: WithdrawReferralRequest, username: string): Promise<void> {
    return this.post(
      { ...this.makeUrl('/referral/{referralReference}/withdraw', { params: { referralReference } }), data },
      asSystem(username),
    )
  }

  moveNeed(referralReference: string, data: ActionPlanNeedsOrderRequest, username: string) {
    return this.patch(
      {
        ...this.makeUrl('/referral/{referralReference}/action-plan/update-needs-order', {
          params: { referralReference },
        }),
        data,
      },
      asSystem(username),
    )
  }

  getDttCheckAnswers(caseReference: string, username: string): Promise<DttCheckAnswersBffDto> {
    return this.get(
      this.makeUrl('/bff/referral/{caseReference}/report/jcs/check-answers', { params: { caseReference } }),
      asSystem(username),
    )
  }

  submitDtt(referralReference: string, data: DttSubmissionRequest, username: string): Promise<DttSubmissionResponse> {
    return this.post(
      { ...this.makeUrl('/referral/{referralReference}/dtt/submissions', { params: { referralReference } }), data },
      asSystem(username),
    )
  }

  getSurveyQuestions(
    caseReference: string,
    survey: string,
    ordinal: number,
    username: string,
  ): Promise<QuestionGroupBffDto> {
    switch (survey) {
      case 'jcs':
        return this.get(
          {
            ...this.makeUrl('/bff/referral/{caseReference}/report/jcs/questions/{ordinal}', {
              params: { ordinal, caseReference },
            }),
          },
          asSystem(username),
        )
      default:
        return Promise.reject(new Error('unknown survey type'))
    }
  }
}

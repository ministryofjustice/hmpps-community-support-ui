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
  SentenceCandidates,
} from '@community-support-api'
import config from '../config'
import logger from '../../logger'
import { PagedResponse } from '../@types/communitySupportApi/derived'
import CommunitySupportApiUrls from './communitySupportApiUrls'

export default class CommunitySupportApiClient extends RestClient {
  private readonly urls = new CommunitySupportApiUrls()

  constructor(authenticationClient: AuthenticationClient, apiConfig: ApiConfig = null) {
    super('Community Support API', apiConfig || config.apis.communitySupportService, logger, authenticationClient)
  }

  private makeUrl = this.urls.makeUrl

  getCaseDetailsById(referralId: string, username: string): Promise<ReferralDetailsResponseDto> {
    return this.get({ path: `/bff/referral-details-page/${referralId}` }, asSystem(username))
  }

  async getReferralById(referralId: string, username: string): Promise<Referral> {
    return this.get(this.makeUrl('/bff/referral-details/{referralId}', { params: { referralId } }), asSystem(username))
  }

  async getCommunitySupportServiceProviders(
    personDetailsId: string,
    username: string,
  ): Promise<CommunitySupportServicesProvider> {
    return this.get({ path: `/bff/referral-select-a-service?personDetailsId=${personDetailsId}` }, asSystem(username))
  }

  async getPersonDetailsForPersonSearch(personIdentifier: string, username: string): Promise<Person> {
    return this.get({ path: `/bff/person/${personIdentifier}` }, asSystem(username))
  }

  async createReferral(referralData: CreateReferralRequest, username: string): Promise<ReferralInformation> {
    return this.post({ path: '/referral', data: referralData }, asSystem(username))
  }

  getCheckDraftReferralDetails(referralId: string, username: string): Promise<CheckDraftReferralDetailsDto> {
    return this.get({ path: `/bff/draft-referral/check-draft-referral-details/${referralId}` }, asSystem(username))
  }

  async submitReferralById(referralId: string, username: string): Promise<SubmitReferralResponse> {
    return this.post({ path: `/${referralId}/submit-a-referral` }, asSystem(username))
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
    return this.get({ path: `/bff/referral-assignments/${referralId}` }, asSystem(username))
  }

  async submitReferralUserAssignments(
    referralId: string,
    assignmentsData: ReferralUserAssignmentsRequest,
    username: string,
  ): Promise<ReferralUserAssignmentsResponse> {
    return this.post({ path: `/referral/${referralId}/assign`, data: assignmentsData }, asSystem(username))
  }

  async getProbationOffices(username: string): Promise<ProbationOffice[]> {
    return this.get({ path: `/bff/reference-data/probation-offices` }, asSystem(username))
  }

  async getPDUs(username: string): Promise<PDU[]> {
    return this.get({ path: `/bff/reference-data/pdus` }, asSystem(username))
  }

  getWithdrawalReasons(username: string): Promise<WithdrawalReasonsGroupedBffResponseDto> {
    return this.get({ path: '/bff/referral/withdrawal-reasons' }, asSystem(username))
  }

  getIcsFeedbackWhyDidSessionNotHappen(
    caseRefId: string,
    username: string,
  ): Promise<IcsFeedbackWhyDidSessionNotHappenBffDto> {
    return this.get({ path: `/bff/ics-feedback/${caseRefId}/why-did-the-session-not-happen` }, asSystem(username))
  }

  getIcsFeedbackSessionFeedback(caseRefId: string, username: string): Promise<IcsFeedbackSessionFeedbackBffDto> {
    return this.get({ path: `/bff/ics-feedback/${caseRefId}/session-feedback` }, asSystem(username))
  }

  getIcsFeedbackNextSteps(caseRefId: string, username: string): Promise<IcsFeedbackNextStepsBffDto> {
    return this.get({ path: `/bff/ics-feedback/${caseRefId}/next-steps` }, asSystem(username))
  }

  getIcsFeedbackIssuesOrConcerns(caseRefId: string, username: string): Promise<IcsFeedbackIssuesOrConcernsBffDto> {
    return this.get({ path: `/bff/ics-feedback/${caseRefId}/issues-or-concerns` }, asSystem(username))
  }

  getIcsFeedbackIdentifiedAdditionalNeeds(
    caseRefId: string,
    username: string,
  ): Promise<IcsFeedbackIdentifiedAdditionalNeedsBffDto> {
    return this.get({ path: `/bff/ics-feedback/${caseRefId}/identified-additional-needs` }, asSystem(username))
  }

  getIcsFeedbackHowTheyTriedToContactThePerson(
    caseRefId: string,
    username: string,
  ): Promise<IcsFeedbackHowTheyTriedToContactThePersonBffDto> {
    return this.get({ path: `/bff/ics-feedback/${caseRefId}/how-they-tried-to-contact-the-person` }, asSystem(username))
  }

  getIcsFeedbackDidSessionTakePlace(
    caseRefId: string,
    icsId: string,
    username: string,
  ): Promise<IcsFeedbackDidSessionTakePlaceBffDto> {
    return this.post(
      { path: `/bff/ics-feedback/${caseRefId}/did-session-take-place`, data: { icsId } },
      asSystem(username),
    )
  }

  getIcsFeedbackSessionDetails(
    caseRefId: string,
    icsId: string,
    username: string,
  ): Promise<IcsFeedbackSessionDetailsBffDto> {
    return this.post({ path: `/bff/ics-feedback/${caseRefId}/session-details`, data: { icsId } }, asSystem(username))
  }

  getIcsFeedbackCheckAnswers(caseRefId: string, username: string): Promise<IcsFeedbackCheckAnswersBffDto> {
    return this.get({ path: `/bff/ics-feedback/${caseRefId}/check-answers` }, asSystem(username))
  }

  getIcsFeedbackAttendance(caseRefId: string, icsId: string, username: string): Promise<IcsFeedbackAttendanceBffDto> {
    return this.get(
      { path: `/bff/ics-feedback/${caseRefId}/ics/${encodeURIComponent(icsId)}/attendance` },
      asSystem(username),
    )
  }

  getIcsViewOrChange(caseRefId: string, username: string): Promise<IcsViewOrChangeBffDto> {
    return this.get({ path: `/bff/referral-details/${caseRefId}/ics-view-or-change` }, asSystem(username))
  }

  getIcsChangeDetails(caseRefId: string, username: string): Promise<IcsChangeDetailsBffDto> {
    return this.get({ path: `/bff/referral/${caseRefId}/ics-change-details` }, asSystem(username))
  }

  getIcsChangeReason(caseRefId: string, username: string): Promise<IcsChangeReasonBffDto> {
    return this.get({ path: `/bff/referral/${caseRefId}/ics-change-details/reason` }, asSystem(username))
  }

  getCreateAppointmentReferenceData(
    caseReference: string,
    username: string,
  ): Promise<CreateAppointmentReferenceDataBffDto> {
    return this.get(
      { path: `/bff/referral/${caseReference}/create-an-appointment/appointment-type` },
      asSystem(username),
    )
  }

  async submitICS(
    caseRefId: string,
    createAppointmentRequest: CreateAppointmentRequest,
    username: string,
  ): Promise<AppointmentIcsResponse> {
    return this.post({ path: `/referral/${caseRefId}/ics`, data: createAppointmentRequest }, asSystem(username))
  }

  async submitAppointment(
    caseRefId: string,
    createAppointmentRequest: CreateAppointmentRequest,
    username: string,
  ): Promise<AppointmentIcsResponse> {
    return this.post({ path: `/referral/${caseRefId}/appointment`, data: createAppointmentRequest }, asSystem(username))
  }

  getReferralProgress(caseReference: string, username: string): Promise<ReferralProgress> {
    return this.get({ path: `/bff/referral-details/${caseReference}/progress` }, asSystem(username))
  }

  getReferralAppointments(caseReference: string, username: string): Promise<ReferralAppointmentsBffResponseDto> {
    return this.get({ path: `/bff/referral/${caseReference}/appointments` }, asSystem(username))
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
    return this.get({ path: `/bff/referral/${caseReference}/case-note/${caseNoteId}` }, asSystem(username))
  }

  getNonContactSession(
    caseReference: string,
    sessionId: string,
    username: string,
  ): Promise<NonContactSessionBffResponseDto> {
    return this.get({ path: `/bff/referral/${caseReference}/non-contact-session/${sessionId}` }, asSystem(username))
  }

  getPathways(caseReference: string, username: string): Promise<ReferenceDataReferralPathwaysDto> {
    return this.get({ path: `/bff/referral/${caseReference}/notes/pathways` }, asSystem(username))
  }

  submitCaseNote(
    caseReference: string,
    caseNote: SubmitCaseNoteRequest,
    username: string,
  ): Promise<SuccessMessageResponse> {
    return this.post({ path: `/referral/${caseReference}/case-note`, data: caseNote }, asSystem(username))
  }

  submitNonContactSession(
    caseReference: string,
    nonContactSession: SubmitNonContactSessionRequest,
    username: string,
  ): Promise<SuccessMessageResponse> {
    return this.post(
      { path: `/referral/${caseReference}/non-contact-session`, data: nonContactSession },
      asSystem(username),
    )
  }

  getReferralInformation(caseReference: string, username: string): Promise<ReferralInformation> {
    return this.get({ path: `/bff/referral-information/${caseReference}` }, asSystem(username))
  }

  getActionPlanSummary(caseReference: string, username: string): Promise<ActionPlanSummaryDto> {
    return this.get({ path: `/bff/referral/${caseReference}/action-plan` }, asSystem(username))
  }

  submitAction(
    caseReference: string,
    actionPlanAction: ActionPlanActionRequest,
    username: string,
  ): Promise<ActionPlanActionResponse> {
    return this.post(
      { path: `/referral/${caseReference}/action-plan/action`, data: actionPlanAction },
      asSystem(username),
    )
  }

  deleteAction(caseReference: string, actionId: string, username: string): Promise<ActionPlanActionResponse> {
    return this.delete({ path: `/referral/${caseReference}/action-plan/action/${actionId}` }, asSystem(username))
  }

  getSessionDeliveryDetails(
    caseReference: string,
    username: string,
  ): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      { path: `/bff/referral/${caseReference}/action-plan/session-delivery-details/session-delivery` },
      asSystem(username),
    )
  }

  submitActionPlan(caseReference: string, username: string): Promise<ActionPlanSubmitResponse> {
    return this.post({ path: `/referral/${caseReference}/action-plan` }, asSystem(username))
  }

  submitServiceDeliveryDetails(
    caseReference: string,
    request: ActionPlanSessionDeliveryDetailsRequest,
    username: string,
  ): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.patch(
      { path: `/referral/${caseReference}/action-plan/session-delivery-details`, data: request },
      asSystem(username),
    )
  }

  getRisksAndAdjustments(caseReference: string, username: string): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      { path: `/bff/referral/${caseReference}/action-plan/service-delivery-details/risks-and-adjustments` },
      asSystem(username),
    )
  }

  getServiceEndDateCheck(caseReference: string, username: string): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      { path: `/bff/referral/${caseReference}/action-plan/service-delivery-details/confirm-service-end-date` },
      asSystem(username),
    )
  }

  getUpdateServiceEndDate(caseReference: string, username: string): Promise<ActionPlanSessionDeliveryDetailsResponse> {
    return this.get(
      { path: `/bff/referral/${caseReference}/action-plan/service-delivery-details/update-service-end-date` },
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
      { path: `/bff/referral/${caseReference}/action-plan/service-delivery-details/person-involvement` },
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
    return this.get({ path: `/bff/referral/${referralId}/ics/${icsId}` }, asSystem(username))
  }

  async submitIcsFeedback(
    caseRefId: string,
    icsId: string,
    icsFeedback: IcsFeedbackSubmission,
    username: string,
  ): Promise<IcsFeedbackSubmissionResponse> {
    return this.post({ path: `/referral/${caseRefId}/ics/${icsId}/feedback`, data: icsFeedback }, asSystem(username))
  }

  submitRescheduleICS(
    caseRefId: string,
    rescheduleAppointmentRequest: CreateAppointmentRequest & ChangeAppointmentDetails,
    username: string,
  ): Promise<AppointmentIcsResponse> {
    return this.put({ path: `/referral/${caseRefId}/ics`, data: rescheduleAppointmentRequest }, asSystem(username))
  }

  getIcsSessionFeedback(icsFeedbackId: string, username: string): Promise<IcsFeedbackSubmissionResponse> {
    return this.get({ path: `/bff/ics-feedback/${icsFeedbackId}` }, asSystem(username))
  }

  getIcsSessionDetails(caseReference: string, icsId: string, username: string): Promise<IcsFeedbackSubmissionResponse> {
    return this.get({ path: `/bff/referral/${caseReference}/ics/${icsId}/details` }, asSystem(username))
  }

  getPersonalDetails(referralId: string, username: string): Promise<ConfirmPersonDetailsBffDto> {
    return this.get({ path: `/bff/confirm-person-details/${referralId}` }, asSystem(username))
  }

  getAdditionalSupportNeeds(id: string, username: string): Promise<AdditionalSupportNeedsDto> {
    return this.get({ path: `/bff/draft-referral/additional-support-needs/${id}` }, asSystem(username))
  }

  async getExistingSupportNeeds(
    caseReference: string,
    username: string,
  ): Promise<IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto> {
    return this.get<IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto>(
      { path: `/bff/ics-feedback/${caseReference}/identified-additional-support-needs` },
      asSystem(username),
    )
  }

  getTaskListStatus(referralId: string, username: string): Promise<TaskListStatusDto> {
    return this.get({ path: `/bff/task-list-status/${referralId}` }, asSystem(username))
  }

  getNeedsInterpreterPageData(referralId: string, username: string): Promise<NeedsInterpreterBffResponseDto> {
    return this.get({ path: `/bff/draft-referral/needs-interpreter/${referralId}` }, asSystem(username))
  }

  getRoshRisksByReferralId(referralId: string, username: string): Promise<CommunitySupportRiskDto> {
    return this.get({ path: `/bff/draft-referral/risk-information/${referralId}` }, asSystem(username))
  }

  saveRiskInformation(
    referralId: string,
    riskInformation: CommunitySupportRiskInformationDto,
    username: string,
  ): Promise<CommunitySupportRiskInformationDto> {
    return this.put(
      { path: `/draft-referral/risk-information/${referralId}`, data: riskInformation },
      asSystem(username),
    )
  }

  savePersonalDetailsConfirmed(draftReferralId: string, username: string): Promise<void> {
    return this.patch({ path: `/draft-referral/confirm-person-details/${draftReferralId}` }, asSystem(username))
  }

  getPersonNeeds(draftReferralId: string, username: string): Promise<ReferralCriminogenicNeedsDto> {
    return this.get({ path: `/bff/draft-referral/person-needs/${draftReferralId}` }, asSystem(username))
  }

  savePersonNeeds(
    draftReferralId: string,
    personNeeds: CriminogenicNeedsRequest,
    username: string,
  ): Promise<ReferralCriminogenicNeedsDto> {
    return this.patch(
      { path: `/draft-referral/person-needs/${draftReferralId}`, data: personNeeds },
      asSystem(username),
    )
  }

  getCommunityServiceProviderDetails(
    referralId: string,
    providerId: string,
    username: string,
  ): Promise<AreaConfirmationBffResponseDto> {
    return this.get(
      { path: `/bff/draft-referral/${referralId}/community-service-provider/${providerId}` },
      asSystem(username),
    )
  }

  saveCommunityServiceProvider(
    referralId: string,
    request: CommunityServiceProviderRequest,
    username: string,
  ): Promise<CommunityServiceProviderBffResponseDto> {
    return this.patch(
      { path: `/draft-referral/community-service-provider/${referralId}`, data: request },
      asSystem(username),
    )
  }

  getServiceEndDatePage(caseIdentifier: string, username: string): Promise<ServiceEndDatePageDto> {
    return this.get({ path: `/bff/service-end-date-page/${caseIdentifier}` }, asSystem(username))
  }

  updateServiceEndDatePage(
    referralId: string,
    data: ServiceEndDatePageDto,
    username: string,
  ): Promise<ServiceEndDatePageDto> {
    return this.patch({ path: `/referral/${referralId}/service-end-date`, data }, asSystem(username))
  }

  getServiceDaysPage(caseIdentifier: string, username: string): Promise<ServiceDaysPageDto> {
    return this.get({ path: `/bff/service-days-page/${caseIdentifier}` }, asSystem(username))
  }

  updateServiceDaysPage(referralId: string, data: ServiceDaysPageDto, username: string): Promise<ServiceDaysPageDto> {
    return this.patch({ path: `/draft-referral/${referralId}/service-days`, data }, asSystem(username))
  }

  getOffenceSentencePage(
    referralId: string,
    username: string,
    sentenceId?: string,
  ): Promise<OffenceSentenceInfoBffResponseDto> {
    const query = sentenceId ? `?sentenceId=${encodeURIComponent(sentenceId)}` : ''
    return this.get({ path: `/bff/draft-referral/${referralId}/offence-sentence${query}` }, asSystem(username))
  }

  getSentenceCandidates(referralId: string, username: string): Promise<SentenceCandidates> {
    return this.get({ path: `/bff/draft-referral/${referralId}/sentences` }, asSystem(username))
  }

  selectSentence(referralId: string, sentenceId: string, username: string): Promise<OffenceSentenceInfoBffResponseDto> {
    return this.patch({ path: `/draft-referral/${referralId}/sentence`, data: { sentenceId } }, asSystem(username))
  }

  updateOffenceSentencePage(
    referralId: string,
    data: OffenceSentenceRequest,
    username: string,
  ): Promise<OffenceSentenceInfoBffResponseDto> {
    return this.patch({ path: `/draft-referral/${referralId}/offence-sentence`, data }, asSystem(username))
  }

  submitAdditionalSupportNeeds(data: AdditionalSupportNeedsRequest, referralId: string, username: string) {
    return this.patch({ path: `/draft-referral/additional-support-needs/${referralId}`, data }, asSystem(username))
  }

  submitNeedsAnInterpreter(data: NeedsInterpreterRequest, draftReferralId: string, username: string) {
    return this.patch({ path: `/draft-referral/needs-interpreter/${draftReferralId}`, data }, asSystem(username))
  }

  getPPDetails(referralId: string, username: string): Promise<ProbationPractitionerDetails> {
    return this.get({ path: `/bff/draft-referral/${referralId}/probation-practitioner-details` }, asSystem(username))
  }

  submitPPDetails(draftReferralId: string, username: string, ppDetails: UpdateProbationPractitionerDetailsRequest) {
    return this.patch(
      { path: `/draft-referral/${draftReferralId}/probation-practitioner-details`, data: ppDetails },
      asSystem(username),
    )
  }

  submitContactDetails(
    draftReferralId: string,
    username: string,
    contactDetails: UpdateProbationPractitionerDetailsRequest,
  ) {
    return this.patch(
      { path: `/draft-referral/${draftReferralId}/main-point-of-contact-details`, data: contactDetails },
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
    return this.post({ path: `/referral/${referralReference}/withdraw`, data }, asSystem(username))
  }

  moveNeed(referralReference: string, data: ActionPlanNeedsOrderRequest, username: string) {
    return this.patch(
      { path: `/referral/${referralReference}/action-plan/update-needs-order`, data },
      asSystem(username),
    )
  }
}

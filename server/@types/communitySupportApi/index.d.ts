import type { components } from './imported'

type Referral = components['schemas']['ReferralDto']
type CommunitySupportServicesProvider = components['schemas']['CommunitySupportServicesDto']
type CommunitySupportServiceProviders = components['schemas']['CommunitySupportServiceDto']
type Person = components['schemas']['PersonDto']
type CreateReferralRequest = components['schemas']['CreateReferralRequest']
type CreateAppointmentRequest = components['schemas']['CreateAppointmentRequest']
type ChangeAppointmentDetails = components['schemas']['ChangeAppointmentDetails']
type SessionMethodRequest = components['schemas']['SessionMethodRequest']
type ReferralInformation = components['schemas']['ReferralInformationDto']
type SubmitReferralResponse = components['schemas']['SubmitReferralResponseDto']
type CaseList = components['schemas']['ReferralCaseListDto']
type PagedRequest = components['schemas']['Pagable']
type ReferralUserAssignmentsRequest = components['schemas']['ReferralUserAssignmentsRequest']
type AssignmentFailureDto = components['schemas']['AssignmentFailureDto']
type CaseWorkerDto = components['schemas']['CaseWorkerDto']
type ReferralUserAssignmentsResponse = components['schemas']['ReferralUserAssignmentsResponse']
type ReferralUserAssignmentsDto = components['schemas']['ReferralUserAssignmentsDto']
type ReferralDetailsResponseDto = components['schemas']['ReferralDetailsBffResponseDto']
type AppointmentIcsResponse = components['schemas']['AppointmentIcsResponse']
type AppointmentTimeResponse = components['schemas']['AppointmentIcsResponse']['appointmentTime']
type ReferralProgress = components['schemas']['ReferralProgressDto']
type ReferralAppointmentsBffResponseDto = components['schemas']['ReferralAppointmentsBffResponseDto']
type ReferenceDataReferralPathwaysDto = components['schemas']['ReferenceDataReferralPathwaysDto']
type ReferenceDataReferralPathwayDto = components['schemas']['ReferenceDataReferralPathwayDto']
type SubmitCaseNoteRequest = components['schemas']['SubmitCaseNoteRequest']
type SubmitNonContactSessionRequest = components['schemas']['SubmitNonContactSessionRequest']
type SuccessMessageResponse = components['schemas']['SuccessMessageResponse']
type ReferralNoteOrNonContactSessionDto = components['schemas']['ReferralNoteOrNonContactSessionDto']
type ReferralNotesBffResponseDto = components['schemas']['ReferralNotesBffResponseDto']
type CaseNoteBffResponseDto = components['schemas']['CaseNoteBffResponseDto']
type NonContactSessionBffResponseDto = components['schemas']['NonContactSessionBffResponseDto']
type ReferralAppointmentHistory = components['schemas']['ReferralAppointmentHistoryDto']
type ProbationOffice = components['schemas']['ProbationOffice']
type IcsFeedbackSubmission = components['schemas']['CreateIcsFeedbackRequest']
type IcsFeedbackSubmissionResponse = components['schemas']['AppointmentIcsFeedbackResponse']
type SessionFeedbackAppointmentDetails = components['schemas']['SessionFeedbackAppointmentDetailsDto']
type SessionMethod = components['schemas']['SessionMethod']
type AppointmentDeliveryDetails = components['schemas']['AppointmentDelivery']
type CaseWorkerSummary = components['schemas']['CaseWorkerSummaryDto']
type PDU = components['schemas']['Pdu']
type ActionPlanSessionDeliveryDetailsRequest = components['schemas']['ActionPlanSessionDeliveryDetailsRequest']
type ActionPlanSessionDeliveryDetailsResponse = components['schemas']['ActionPlanSessionDeliveryDetailsResponse']
type SessionDeliveryDetailsQuestionAnswer = components['schemas']['SessionDeliveryDetailsQuestionAnswer']
type SessionDeliveryDetailsQuestionAnswers = components['schemas']['SessionDeliveryDetailsQuestionAnswers']
type SessionDeliveryQuestion = components['schemas']['SessionDeliveryQuestion']
type QuestionChoice = components['schemas']['QuestionChoice']
type SavedResponse = components['schemas']['SavedResponse']

type TaskListStatusDto = components['schemas']['TaskListStatusResponseDto']
type TaskListStatusItem = components['schemas']['TaskListStatusItem']
type ConfirmPersonDetailsBffDto = components['schemas']['ConfirmPersonDetailsBffDto']
type AdditionalSupportNeedsDto = components['schemas']['AdditionalSupportNeedsBffResponseDto']
type ServiceEndDatePageDto = components['schemas']['ServiceEndDatePageDto']
type ServiceDaysPageDto = components['schemas']['ServiceDaysPageDto']
type NeedsInterpreterBffResponseDto = components['schemas']['NeedsInterpreterBffResponseDto']
type CommunitySupportRiskDto = components['schemas']['CommunitySupportRiskDto']
type ActionPlanSummaryDto = components['schemas']['ActionPlanSummaryDto']
type ActionPlanSubmitResponse = components['schemas']['ActionPlanSubmitResponse']
type ActionPlanActionRequest = components['schemas']['ActionPlanActionRequest']
type ActionPlanActionResponse = components['schemas']['ActionPlanActionResponse']
type ActionPlanSelectANeedResponse = components['schemas']['ActionPlanSelectANeedResponse']
type ActionPlanSelectANeedNeed = components['schemas']['ActionPlanSelectANeedNeed']
type ActionPlanSelectANeedOutcome = components['schemas']['ActionPlanSelectANeedOutcome']
type ActionPlanNeedsOrderRequest = components['schemas']['ActionPlanNeedsOrderRequest']
type WithdrawalReasonsGroupedBffResponseDto = components['schemas']['WithdrawalReasonsGroupedBffResponseDto']
type ArnsRiskConcernsToSelfDto = components['schemas']['ArnsRiskConcernsToSelfDto']
type ArnsRiskDto = components['schemas']['ArnsRiskDto']
type ArnsRiskRoshSummaryDto = components['schemas']['ArnsRiskRoshSummaryDto']
type CommunitySupportRiskInformationDto = components['schemas']['CommunitySupportRiskInformationDto']
type ReferralCriminogenicNeedsDto = components['schemas']['ReferralCriminogenicNeedsDto']
type CriminogenicNeedsRequest = components['schemas']['CriminogenicNeedsRequest']
type ReferralServiceDaysDto = components['schemas']['ReferralServiceDaysDto']
type AreaConfirmationBffResponseDto = components['schemas']['AreaConfirmationBffResponseDto']
type CommunityServiceProviderRequest = components['schemas']['CommunityServiceProviderRequest']
type CommunityServiceProviderBffResponseDto = components['schemas']['CommunityServiceProviderBffResponseDto']
type AdditionalSupportNeedsRequest = components['schemas']['AdditionalSupportNeedsRequest']
type NeedsInterpreterRequest = components['schemas']['NeedsInterpreterRequest']
type OffenceSentenceRequest = components['schemas']['UpdateOffenceSentenceRequest']
type OffenceSentenceInfoBffResponseDto = components['schemas']['OffenceSentenceInfoBffResponseDto']
type OffenceSentenceDto = components['schemas']['OffenceSentenceInfoBffResponseDtoInfo']
type ProbationPractitionerDetails = components['schemas']['ProbationPractitionerDetailsBffResponseDto']
type CheckDraftReferralDetailsDto = components['schemas']['CheckDraftReferralDetailsBffResponseDto']
type CreateAppointmentReferenceDataBffDto = components['schemas']['CreateAppointmentReferenceDataBffDto']
type CreateAppointmentTypeOptionDto = components['schemas']['CreateAppointmentTypeOptionDto']
type DraftAdditionalReferralInformationTableDataDto =
  components['schemas']['DraftAdditionalReferralInformationTableDataDto']
type DraftMainPOCDetailsTableDataDto = components['schemas']['DraftMainPOCDetailsTableDataDto']
type UpdateProbationPractitionerDetailsRequest = components['schemas']['UpdateProbationPractitionerDetailsRequest']

type AdditionalInformationForTheDeliveryPartner =
  components['schemas']['AdditionalInformationForTheDeliveryPartnerBffResponseDto']

type Selection = components['schemas']['No'] | components['schemas']['Unanswered'] | components['schemas']['Yes']
type WithdrawReferralRequest = components['schemas']['WithdrawReferralRequest']
type IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto =
  components['schemas']['IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto']
type IcsFeedbackWhyDidSessionNotHappenBffDto = components['schemas']['IcsFeedbackWhyDidSessionNotHappenBffDto']
type IcsFeedbackSessionFeedbackBffDto = components['schemas']['IcsFeedbackSessionFeedbackBffDto']
type IcsFeedbackNextStepsBffDto = components['schemas']['IcsFeedbackNextStepsBffDto']
type IcsFeedbackIssuesOrConcernsBffDto = components['schemas']['IcsFeedbackIssuesOrConcernsBffDto']
type IcsFeedbackIdentifiedAdditionalNeedsBffDto = components['schemas']['IcsFeedbackIdentifiedAdditionalNeedsBffDto']
type IcsFeedbackHowTheyTriedToContactThePersonBffDto =
  components['schemas']['IcsFeedbackHowTheyTriedToContactThePersonBffDto']
type IcsFeedbackDidSessionTakePlaceBffDto = components['schemas']['IcsFeedbackDidSessionTakePlaceBffDto']
type IcsFeedbackHowSessionTookPlaceBffDto = components['schemas']['IcsFeedbackHowSessionTookPlaceBffDto']
type IcsAppointmentDetailsBffDto = components['schemas']['IcsAppointmentDetailsBffDto']
type IcsFeedbackCheckAnswersBffDto = components['schemas']['IcsFeedbackCheckAnswersBffDto']
type IcsFeedbackAttendanceBffDto = components['schemas']['IcsFeedbackAttendanceBffDto']
type IcsFeedbackSessionDetailsBffDto = components['schemas']['IcsFeedbackSessionDetailsBffDto']
type IcsViewOrChangeBffDto = components['schemas']['IcsViewOrChangeBffDto']
type IcsChangeDetailsBffDto = components['schemas']['IcsChangeDetailsBffDto']
type IcsChangeReasonBffDto = components['schemas']['IcsChangeReasonBffDto']
type ActionPlanSummaryNeed = components['schemas']['ActionPlanSummaryNeed']
type SentenceCandidates = components['schemas']['SentenceCandidatesDto']
type SentenceCandidate = components['schemas']['SentenceCandidateDto']
type JcsStartBffDto = components['schemas']['JcsStartBffDto']
type QuestionGroupBffDto = components['schemas']['QuestionGroupBffDto']
type SurveyQuestion = components['schemas']['Question']
type PossibleAnswer = components['schemas']['PossibleAnswer']
export type DttCheckAnswersBffDto = components['schemas']['DttCheckAnswersBffDto']
export type DttSubmissionRequest = components['schemas']['DttSubmissionRequest']
export type DttSubmissionResponse = components['schemas']['DttSubmissionResponse']
export type DttSubmissionBffDto = components['schemas']['DttSubmissionBffDto']
export type ReportBffResponse = components['schemas']['ReportBffResponse']
export type ReportContent = components['schemas']['ReportContent']

export type {
  Referral,
  CommunitySupportServicesProvider,
  CommunitySupportServiceProviders,
  Person,
  CreateReferralRequest,
  CreateAppointmentRequest,
  ChangeAppointmentDetails,
  SessionMethodRequest,
  ReferralInformation,
  SubmitReferralResponse,
  CaseList,
  PagedRequest,
  ReferralUserAssignmentsRequest,
  ReferralUserAssignmentsResponse,
  ReferralUserAssignmentsDto,
  AssignmentFailureDto,
  CaseWorkerDto,
  ReferralDetailsResponseDto,
  AppointmentIcsResponse,
  AppointmentTimeResponse,
  ReferralProgress,
  ReferralAppointmentsBffResponseDto,
  ReferralNoteOrNonContactSessionDto,
  ReferralNotesBffResponseDto,
  CaseNoteBffResponseDto,
  NonContactSessionBffResponseDto,
  ReferralAppointmentHistory,
  ProbationOffice,
  IcsFeedbackSubmission,
  IcsFeedbackSubmissionResponse,
  SessionFeedbackAppointmentDetails,
  AppointmentDeliveryDetails,
  SessionMethod,
  CaseWorkerSummary,
  ActionPlanSessionDeliveryDetailsRequest,
  ActionPlanSessionDeliveryDetailsResponse,
  SessionDeliveryDetailsQuestionAnswer,
  SessionDeliveryDetailsQuestionAnswers,
  SessionDeliveryQuestion,
  QuestionChoice,
  SavedResponse,
  TaskListStatusDto,
  TaskListStatusItem,
  ConfirmPersonDetailsBffDto,
  AdditionalSupportNeedsDto,
  ServiceEndDatePageDto,
  ServiceDaysPageDto,
  NeedsInterpreterBffResponseDto,
  CheckDraftReferralDetailsDto,
  CreateAppointmentReferenceDataBffDto,
  CreateAppointmentTypeOptionDto,
  Selection,
  CommunitySupportRiskDto,
  ActionPlanSummaryDto,
  ActionPlanSubmitResponse,
  ActionPlanActionRequest,
  ActionPlanActionResponse,
  ActionPlanSelectANeedResponse,
  ActionPlanSelectANeedNeed,
  ActionPlanSelectANeedOutcome,
  ActionPlanNeedsOrderRequest,
  WithdrawalReasonsGroupedBffResponseDto,
  ArnsRiskConcernsToSelfDto,
  ArnsRiskDto,
  ArnsRiskRoshSummaryDto,
  CommunitySupportRiskInformationDto,
  ReferralCriminogenicNeedsDto,
  CriminogenicNeedsRequest,
  ReferralServiceDaysDto,
  AreaConfirmationBffResponseDto,
  CommunityServiceProviderRequest,
  CommunityServiceProviderBffResponseDto,
  AdditionalSupportNeedsRequest,
  NeedsInterpreterRequest,
  OffenceSentenceRequest,
  OffenceSentenceInfoBffResponseDto,
  OffenceSentenceDto,
  ProbationPractitionerDetails,
  UpdateProbationPractitionerDetailsRequest,
  PDU,
  AdditionalInformationForTheDeliveryPartner,
  WithdrawReferralRequest,
  DraftAdditionalReferralInformationTableDataDto,
  DraftMainPOCDetailsTableDataDto,
  IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto,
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
  ReferenceDataReferralPathwaysDto,
  ReferenceDataReferralPathwayDto,
  SubmitCaseNoteRequest,
  SubmitNonContactSessionRequest,
  SuccessMessageResponse,
  IcsFeedbackHowSessionTookPlaceBffDto,
  SentenceCandidate,
  SentenceCandidates,
  ActionPlanSummaryNeed,
  JcsStartBffDto,
  QuestionGroupBffDto,
  SurveyQuestion,
  PossibleAnswer,
  IcsAppointmentDetailsBffDto,
}

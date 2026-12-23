import {
  ReferralUserAssignmentResponse,
  CreateAppointmentRequest,
  ReferralInformationDto,
  IcsFeedbackSubmission,
  ActionPlanSelectANeedNeed,
  ActionPlanSessionDeliveryDetailsRequest,
  UpdateProbationPractitionerDetailsRequest,
} from '@community-support-api'
import { GovukFrontendErrorSummaryErrorListElement } from '@govuk-frontend'
import { HmppsUser } from '../../interfaces/hmppsUser'
import { ChangeAppointmentDetails } from '../../appointment/change-ics-details-reason/ChangeAppointmentDetails'
import AppointmentSessionData from '../../appointment/create-an-appointment/AppointmentSessionData'
import { ReferralProgressBannerContent } from '../../referral/progress/ReferralProgressBannerContent'
import { ReferralCreationDetails } from '../../referral/referralDetails/ReferralCreationDetails'
import { ReferralDetailsNotification } from '../../referral/referralDetails/ReferralDetailsNotification'
import { WithdrawalFormData } from '../../referral/withdrawal/WithdrawalFormData'
import { OffenceSentenceFormInput } from '../../validation/OffenceSentenceFormData'

export interface HowSessionTookPlace {
  type: 'PHONE' | 'VIDEO' | 'IN_PERSON_PROBATION_OFFICE' | 'IN_PERSON_OTHER_LOCATION'
  additionalDetails?: string
  pdu?: string
  addressLine1?: string
  addressLine2?: string
  townOrCity?: string
  county?: string
  postcode?: string
}

export interface IcsFeedbackHowSessionTookPlaceSession {
  howSessionTookPlace?: HowSessionTookPlace
}

export interface ActionPlanSessionDeliveryData {
  caseReference: string
  sessionDeliveryDetails?: ActionPlanSessionDeliveryDetailsRequest
  isServiceEndDateChanged?: boolean
}

export interface ActionPlanActivity {
  activityProvider: string
  activityDescription: string
}

export interface ActionPlanActivitiesData {
  caseReference: string
  activities: ActionPlanActivity[]
}

export interface NoteData {
  noteType: 'CASE_NOTE' | 'NON_CONTACT_SESSION'
  title?: string
  details?: string
  shouldNotify?: boolean
  pathways?: string[]
  startDate?: Date
  durationHours?: number
  durationMinutes?: number
}

export type ReportData = {
  caseReference: string
  survey: 'jcs'
  versionId: string
  answers: DttAnswer[]
}

export type DttAnswer = {
  questionId: string
  response: string
}

export declare module 'express-session' {
  // Declare that the session will potentially contain these additional fields
  interface SessionData {
    returnTo: string
    formKeys: string[]
    referralCreationDetails: ReferralCreationDetails
    assignmentResults: ReferralUserAssignmentResponse
    createAppointmentRequest: CreateAppointmentRequest
    appointmentSessionData?: AppointmentSessionData
    ChangeAppointmentDetails: ChangeAppointmentDetails
    referralInformation: ReferralInformationDto
    pending: Record<string, string>
    serviceEndDateForm: {
      target_service_completion_date_day?: string
      target_service_completion_date_month?: string
      target_service_completion_date_year?: string
      target_service_completion_reason?: string
    }
    offenceSentenceForm?: Partial<OffenceSentenceFormInput>
    referralProgressBanner?: ReferralProgressBannerContent
    referralDetailsNotification?: ReferralDetailsNotification
    noteAlertType?: 'ADD_CASE_NOTE' | 'ADD_NON_CONTACT_SESSION'
    icsFeedbackSubmission: IcsFeedbackSubmission & {
      caseReferenceId: string
      appointmentId: string
      didSessionTakePlaceAsPlanned?: boolean
    }
    retrospectiveBooking?: { caseReference: string; appointmentIcsId: string }
    draftReferralId: string
    personId: string
    selectedProviderId: string
    withdrawalReferrals: Record<string, WithdrawalFormData>
    actionPlan?: {
      needs: ActionPlanSelectANeedNeed[]
    }
    actionPlanAlertType?: 'ADD' | 'REMOVE'
    actionPlanActivityAlertType?: 'ADD' | 'REMOVE'
    actionPlanAction?: {
      needId: string
      outcomeId?: string
      outcomeAnswerId?: string
    }
    actionPlanActivities?: ActionPlanActivitiesData
    preChangeActivities?: ActionPlanActivitiesData
    actionPlanSessionDelivery?: ActionPlanSessionDeliveryData
    ppDetails?: UpdateProbationPractitionerDetailsRequest & {
      pduName: string
      probationOfficeName?: string
    }
    createdAppointmentMessage?: { title: string; message: string }
    appointmentFeedbackMessage?: { caseReference: string }
    note?: NoteData
    reportData?: ReportData
    reportSubmitted?: { caseReference: string; submissionId?: string }
  }
}

export declare global {
  namespace Express {
    interface User {
      username: string
      token: string
      authSource: string
    }

    interface Request {
      verified?: boolean
      id: string
      logout(done: (err: unknown) => void): void
    }

    interface Locals {
      user: HmppsUser
      errors: ErrorMiddlewareErrors
    }
  }
}
interface ErrorMiddlewareErrors {
  list: GovukFrontendErrorSummaryErrorListElement[]
  messages: Record<string, GovukFrontendErrorMessage>
}

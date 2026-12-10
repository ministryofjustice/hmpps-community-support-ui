import {
  CaseWorkerSummary,
  IcsFeedbackSubmissionResponse,
  SessionFeedbackAppointmentDetails,
} from '@community-support-api'
import { GovukFrontendSummaryList } from '@govuk-frontend'
import ViewSessionLayoutPresenter, { ViewSessionNavigationValues } from './ViewSessionLayoutPresenter'
import { ViewSessionDetailsViewModel } from './ViewSessionDetailsViewModel'
import { isoToFormattedDate } from '../../utils/dateFormat'
import { isoToFormattedTime } from '../../utils/timeFormat'
import { createMailtoLink } from '../../utils/viewUtils'
import { getInformedByLabel } from '../informedByLabels'
import { GlobalContent } from '../../../assets/content/GlobalContent'

type ViewSessionDetailsContent = GlobalContent['icsFeedback']['id']['session']['id']
type AppointmentDeliveryDetails = SessionFeedbackAppointmentDetails['appointmentDeliveryDetails']

interface AppointmentDetailsSummaryRowInput {
  content: ViewSessionDetailsContent['appointmentDetails']
  noneText: string
  currentCaseworkers: CaseWorkerSummary[]
  feedbackSubmittedBy: CaseWorkerSummary
  date: string
  startTime: string
  sessionMethod: string
  reasonForSessionNotInPerson?: string
  location?: string
  howWasUserInformedAboutSession: string
  personFirstName: string
}

const REMOTE_SESSION_METHODS = new Set(['Phone call', 'Video call'])

export default class ViewSessionDetailsPresenter extends ViewSessionLayoutPresenter<ViewSessionDetailsViewModel> {
  constructor(
    private readonly icsFeedbackSubmissionResponse: IcsFeedbackSubmissionResponse,
    private readonly caseRefId: string,
  ) {
    super(ViewSessionNavigationValues.sessionDetails, icsFeedbackSubmissionResponse.id, caseRefId)
  }

  buildViewModel(): ViewSessionDetailsViewModel {
    const { id: content, layout } = this.globalContent().icsFeedback.id.session

    return {
      pageTitle: layout.sessionDetailsSideTabText,
      pageHeader: layout.sessionDetailsSideTabText,
      backLink: { href: content.backLink.replace('{{ id }}', this.caseRefId) },
      appointmentDetailsSummary: this.buildAppointmentDetailsSummary(content),
      subNavigationArgs: this.getSubNavArgs(layout),
    }
  }

  private formatLocation(parts: (string | null | undefined)[]): string | undefined {
    const location = parts.filter(Boolean).join(', ')
    return location || undefined
  }

  private buildLocation(
    recordedSessionMethod?: string,
    appointmentDelivery?: AppointmentDeliveryDetails,
  ): string | undefined {
    return (
      this.getRecordedSessionLocation(recordedSessionMethod) ?? this.getAppointmentDeliveryLocation(appointmentDelivery)
    )
  }

  private getRecordedSessionLocation(recordedSessionMethod?: string): string | undefined {
    if (recordedSessionMethod === 'In person (probation office)' && this.icsFeedbackSubmissionResponse.recordSessionPdu)
      return this.icsFeedbackSubmissionResponse.recordSessionPdu

    return this.formatLocation([
      this.icsFeedbackSubmissionResponse.recordSessionAddressLine1,
      this.icsFeedbackSubmissionResponse.recordSessionAddressLine2,
      this.icsFeedbackSubmissionResponse.recordSessionTownOrCity,
      this.icsFeedbackSubmissionResponse.recordSessionCounty,
      this.icsFeedbackSubmissionResponse.recordSessionPostcode,
    ])
  }

  private getAppointmentDeliveryLocation(appointmentDelivery?: AppointmentDeliveryDetails): string | undefined {
    if (appointmentDelivery?.method === 'IN_PERSON_PROBATION_OFFICE') return appointmentDelivery.methodDetails

    if (appointmentDelivery?.method === 'IN_PERSON_OTHER_LOCATION') {
      return this.formatLocation([
        appointmentDelivery.addressLine1,
        appointmentDelivery.addressLine2,
        appointmentDelivery.townOrCity,
        appointmentDelivery.county,
        appointmentDelivery.postcode,
      ])
    }

    return undefined
  }

  private buildAppointmentDetailsSummary(content: ViewSessionDetailsContent): GovukFrontendSummaryList {
    const {
      currentCaseworkers,
      feedbackSubmittedBy,
      startDateTime,
      appointmentDeliveryDetails,
      sessionCommunications,
      personFirstName,
    } = this.icsFeedbackSubmissionResponse.sessionFeedbackAppointmentDetails

    return {
      card: { title: { text: content.appointmentDetails.title } },
      rows: buildAppointmentDetailsRows({
        content: content.appointmentDetails,
        noneText: content.noneText,
        currentCaseworkers,
        feedbackSubmittedBy,
        date: isoToFormattedDate(startDateTime),
        startTime: isoToFormattedTime(startDateTime),
        sessionMethod: this.icsFeedbackSubmissionResponse.recordSessionHowSessionTookPlace,
        reasonForSessionNotInPerson: this.icsFeedbackSubmissionResponse.recordSessionNotInPersonReason,
        location: this.buildLocation(
          this.icsFeedbackSubmissionResponse.recordSessionHowSessionTookPlace,
          appointmentDeliveryDetails,
        ),
        howWasUserInformedAboutSession: sessionCommunications?.map(getInformedByLabel).join(', ') ?? '',
        personFirstName,
      }),
    }
  }

  getTemplatePath(): string {
    return 'appointment/viewSessionDetails'
  }
}

const formatCaseWorkerHtml = (caseWorker: CaseWorkerSummary): string =>
  createMailtoLink(caseWorker.fullName ?? '', caseWorker.emailAddress)

function buildAppointmentDetailsRows(input: AppointmentDetailsSummaryRowInput): GovukFrontendSummaryList['rows'] {
  const {
    currentCaseworkers,
    feedbackSubmittedBy,
    date,
    startTime,
    sessionMethod,
    reasonForSessionNotInPerson,
    location,
    howWasUserInformedAboutSession,
    personFirstName,
    content,
    noneText,
  } = input
  const currentCaseworkerLabel = currentCaseworkers.length > 1 ? content.currentCaseworkers : content.currentCaseworker
  const isRemoteSession = REMOTE_SESSION_METHODS.has(sessionMethod)

  return [
    {
      key: { text: currentCaseworkerLabel },
      value: { html: currentCaseworkers.map(formatCaseWorkerHtml).join('<br>') },
    },
    { key: { text: content.feedbackSubmittedBy }, value: { html: formatCaseWorkerHtml(feedbackSubmittedBy) } },
    { key: { text: content.date }, value: { text: date || noneText } },
    { key: { text: content.startTime }, value: { text: startTime || noneText } },
    { key: { text: content.method }, value: { text: sessionMethod || noneText } },
    ...(isRemoteSession
      ? [{ key: { text: content.reasonSessionNotInPerson }, value: { text: reasonForSessionNotInPerson || noneText } }]
      : [{ key: { text: content.location }, value: { text: location || noneText } }]),
    {
      key: { text: content.howPersonWasInformed.replace('{{ firstname }}', personFirstName) },
      value: { text: howWasUserInformedAboutSession || noneText },
    },
  ]
}

import { IcsFeedbackSubmissionResponse } from '@community-support-api'
import { GovukFrontendSummaryList } from '@govuk-frontend'
import { ViewSessionFeedbackContent, ViewSessionFeedbackViewModel } from './ViewSessionFeedbackViewModel'
import ViewSessionLayoutPresenter, {
  ViewSessionNavigationValues,
  ViewSessionReturnTo,
} from './ViewSessionLayoutPresenter'
import { createMailtoLink, escapeSpecialHtmlCharacters } from '../../utils/viewUtils'

export interface AttendedSessionFeedbackRowInput {
  content: ViewSessionFeedbackContent['sessionFeedback']['attended']
  noneText: string
  whatHappenedInSession?: string
  behaviourIdentified?: string
  strengthsIdentified?: string
  personFirstName: string
}

export interface SessionDidNotHappenFeedbackRowInput {
  content: ViewSessionFeedbackContent['sessionFeedback']['sessionDidNotHappen']
  didNotHappenReasonLabels: ViewSessionFeedbackContent['didNotHappenReasonLabels']
  noneText: string
  whySessionDidNotHappen?: string
  whySessionDidNotHappenDetails?: string
  personFirstName: string
}

export interface DidNotAttendSessionFeedbackRowInput {
  content: ViewSessionFeedbackContent['sessionFeedback']['didNotAttend']
  noneText: string
  howTheyTriedToContactThePerson?: string
  reasonsTheyDidNotAttend?: string
  personFirstName: string
}

interface SessionDetailsSummaryRowInput {
  content: ViewSessionFeedbackContent['sessionDetails']
  noneText: string
  yesText: string
  noText: string
  isLate?: boolean | null
  whyWereTheyLate: string
  sessionDuration: string
  personFirstName: string
}

interface RecordSessionAttendanceSummaryRowInput {
  content: ViewSessionFeedbackContent['recordSessionAttendance']
  yesText: string
  noText: string
  didSessionHappen: boolean
  attendedAppointment?: boolean | null
  personFirstName: string
}

export default class ViewSessionFeedbackPresenter extends ViewSessionLayoutPresenter<ViewSessionFeedbackViewModel> {
  constructor(
    private readonly icsFeedbackSubmissionResponse: IcsFeedbackSubmissionResponse,
    private readonly caseRefId: string,
    returnTo?: ViewSessionReturnTo,
  ) {
    super(
      ViewSessionNavigationValues.feedback,
      icsFeedbackSubmissionResponse.appointmentIcsId,
      caseRefId,
      icsFeedbackSubmissionResponse.id,
      returnTo,
    )
  }

  buildViewModel(): ViewSessionFeedbackViewModel {
    const { id: content, layout } = this.globalContent().icsFeedback.id.session
    const didSessionHappen = this.icsFeedbackSubmissionResponse.recordSessionDidSessionHappen === true

    return {
      pageTitle: content.pageTitle,
      pageHeader: content.pageHeader,
      backLink: { href: this.getBackLinkHref(content.backLink) },
      feedbackSubmissionDetailsSummary: this.buildFeedbackSubmissionDetailsSummary(content),
      recordSessionAttendanceSummary: this.buildRecordSessionAttendanceSummary(content),
      sessionDetailsSummary: didSessionHappen ? this.buildSessionDetailsSummary(content) : undefined,
      sessionFeedbackSummary: this.buildSessionFeedbackSummary(content),
      issuesAndConcernsSummary: didSessionHappen ? this.buildIssuesAndConcernsSummary(content) : undefined,
      additionalSupportNeedsSummary: didSessionHappen
        ? this.buildAdditionalSupportNeedsSummary(content, this.icsFeedbackSubmissionResponse.additionalSupportNeeds)
        : undefined,
      nextStepsSummary: didSessionHappen ? this.buildNextStepsSummary(content) : undefined,
      subNavigationArgs: this.getSubNavArgs(layout),
    }
  }

  getTemplatePath(): string {
    return 'appointment/viewSessionFeedback'
  }

  private buildFeedbackSubmissionDetailsSummary(content: ViewSessionFeedbackContent): GovukFrontendSummaryList {
    const { feedbackSubmittedBy } = this.icsFeedbackSubmissionResponse.sessionFeedbackAppointmentDetails
    const name = escapeSpecialHtmlCharacters(feedbackSubmittedBy.fullName || content.noneText)
    const emailHeading = escapeSpecialHtmlCharacters(content.feedbackSubmissionDetails.emailAddress)
    const emailLink =
      createMailtoLink(feedbackSubmittedBy.fullName, feedbackSubmittedBy.emailAddress, true) ||
      escapeSpecialHtmlCharacters(content.noneText)

    return {
      card: { title: { text: content.feedbackSubmissionDetails.title } },
      rows: [
        {
          key: { text: content.feedbackSubmissionDetails.submittedBy },
          value: {
            html: `${name}<h3 class="govuk-heading-s govuk-!-margin-top-3 govuk-!-margin-bottom-1">${emailHeading}</h3>${emailLink}`,
          },
        },
      ],
    }
  }

  private buildSessionDetailsSummary(content: ViewSessionFeedbackContent): GovukFrontendSummaryList {
    const { sessionDetailsWasPersonLate, sessionDetailsLateReason, sessionDetailsDuration } =
      this.icsFeedbackSubmissionResponse
    const { personFirstName } = this.icsFeedbackSubmissionResponse.sessionFeedbackAppointmentDetails

    return {
      card: { title: { text: content.sessionDetails.title } },
      rows: buildSessionDetailsRows({
        content: content.sessionDetails,
        noneText: content.noneText,
        yesText: content.yesText,
        noText: content.noText,
        isLate: sessionDetailsWasPersonLate ?? null,
        whyWereTheyLate: sessionDetailsLateReason,
        sessionDuration: sessionDetailsDuration,
        personFirstName,
      }),
    }
  }

  private buildRecordSessionAttendanceSummary(content: ViewSessionFeedbackContent): GovukFrontendSummaryList {
    const response = this.icsFeedbackSubmissionResponse
    const { personFirstName } = response.sessionFeedbackAppointmentDetails

    return {
      card: { title: { text: content.recordSessionAttendance.title } },
      rows: buildRecordSessionAttendanceRows({
        content: content.recordSessionAttendance,
        yesText: content.yesText,
        noText: content.noText,
        didSessionHappen: response.recordSessionDidSessionHappen,
        attendedAppointment: response.recordSessionDidPersonAttend,
        personFirstName,
      }),
    }
  }

  private buildSessionFeedbackSummary(content: ViewSessionFeedbackContent): GovukFrontendSummaryList {
    const response = this.icsFeedbackSubmissionResponse
    const { personFirstName } = response.sessionFeedbackAppointmentDetails
    let rows: GovukFrontendSummaryList['rows']

    if (response.recordSessionDidSessionHappen) {
      rows = buildAttendedSessionFeedbackRows({
        content: content.sessionFeedback.attended,
        noneText: content.noneText,
        whatHappenedInSession: response.sessionFeedbackWhatHappened,
        behaviourIdentified: response.sessionFeedbackBehaviour,
        strengthsIdentified: response.sessionFeedbackStrengthsIdentified,
        personFirstName,
      })
    } else if (response.recordSessionDidPersonAttend) {
      rows = buildSessionDidNotHappenFeedbackRows({
        content: content.sessionFeedback.sessionDidNotHappen,
        didNotHappenReasonLabels: content.didNotHappenReasonLabels,
        noneText: content.noneText,
        whySessionDidNotHappen: response.recordSessionNotHappenReason,
        whySessionDidNotHappenDetails: response.recordSessionNotHappenReasonDetails,
        personFirstName,
      })
    } else {
      rows = buildDidNotAttendSessionFeedbackRows({
        content: content.sessionFeedback.didNotAttend,
        noneText: content.noneText,
        howTheyTriedToContactThePerson: response.recordSessionHowTheyTriedToContactThePerson,
        reasonsTheyDidNotAttend: response.recordSessionReasonsTheyDidNotAttend,
        personFirstName,
      })
    }

    return {
      card: { title: { text: content.sessionFeedback.title } },
      rows,
    }
  }

  private buildIssuesAndConcernsSummary(content: ViewSessionFeedbackContent): GovukFrontendSummaryList {
    const { issuesOrConcernsIdentified, issuesOrConcernsNotifyProbationPractitioner } =
      this.icsFeedbackSubmissionResponse
    let notificationChoice = content.noneText
    if (typeof issuesOrConcernsNotifyProbationPractitioner === 'boolean') {
      notificationChoice = issuesOrConcernsNotifyProbationPractitioner ? content.yesText : content.noText
    }

    return {
      card: { title: { text: content.issuesAndConcerns.title } },
      rows: [
        {
          key: { text: content.issuesAndConcerns.identified },
          value: { text: issuesOrConcernsIdentified || content.noneText },
        },
        {
          key: { text: content.issuesAndConcerns.notifyProbationPractitioner },
          value: { text: notificationChoice },
        },
      ],
    }
  }

  private buildAdditionalSupportNeedsSummary(
    content: ViewSessionFeedbackContent,
    additionalSupportNeeds?: string | null,
  ): GovukFrontendSummaryList {
    const details = additionalSupportNeeds?.trim()
    const answer = details
      ? `<p>${content.yesText}</p><p>${escapeSpecialHtmlCharacters(details)}</p>`
      : `<p>${content.noText}</p>`

    return {
      card: { title: { text: content.additionalSupportNeeds.title } },
      rows: [
        {
          key: { text: content.additionalSupportNeeds.didYouIdentify },
          value: { html: answer },
        },
      ],
    }
  }

  private buildNextStepsSummary(content: ViewSessionFeedbackContent): GovukFrontendSummaryList {
    const { nextStepsPlannedForNextSession, nextStepsActionsBeforeNextSession } = this.icsFeedbackSubmissionResponse

    return {
      card: { title: { text: content.nextSteps.title } },
      rows: [
        {
          key: { text: content.nextSteps.plannedForNextSession },
          value: { text: nextStepsPlannedForNextSession || content.noneText },
        },
        {
          key: {
            text: content.nextSteps.actionsBeforeNextSession.replace(
              '{{ firstname }}',
              this.icsFeedbackSubmissionResponse.sessionFeedbackAppointmentDetails.personFirstName,
            ),
          },
          value: { text: nextStepsActionsBeforeNextSession || content.noneText },
        },
      ],
    }
  }
}

function buildSessionDetailsRows(input: SessionDetailsSummaryRowInput): GovukFrontendSummaryList['rows'] {
  const { isLate, whyWereTheyLate, sessionDuration, personFirstName, content, noneText } = input

  return [
    {
      key: { text: content.wasPersonLate.replace('{{ firstname }}', personFirstName) },
      value: { text: isLate ? input.yesText : input.noText },
    },
    ...(isLate === true
      ? [
          {
            key: { text: content.whyWereTheyLate.replace('{{ firstname }}', personFirstName) },
            value: { text: whyWereTheyLate || noneText },
          },
        ]
      : []),
    { key: { text: content.duration }, value: { text: sessionDuration || noneText } },
  ]
}

function buildRecordSessionAttendanceRows(
  input: RecordSessionAttendanceSummaryRowInput,
): GovukFrontendSummaryList['rows'] {
  const { didSessionHappen, attendedAppointment, personFirstName, content } = input

  return [
    {
      key: { text: content.didSessionHappen },
      value: { text: didSessionHappen ? input.yesText : input.noText },
    },
    {
      key: { text: content.didPersonAttend.replace('{{ firstname }}', personFirstName) },
      value: { text: attendedAppointment ? input.yesText : input.noText },
    },
  ]
}

export function buildAttendedSessionFeedbackRows(
  input: AttendedSessionFeedbackRowInput,
): GovukFrontendSummaryList['rows'] {
  const { whatHappenedInSession, personFirstName, content, noneText } = input

  return [
    { key: { text: content.whatHappened }, value: { text: whatHappenedInSession || noneText } },
    {
      key: { text: content.behaviour.replace('{{ firstname }}', personFirstName) },
      value: { text: input.behaviourIdentified || noneText },
    },
    { key: { text: content.strengths }, value: { text: input.strengthsIdentified || noneText } },
  ]
}

export function buildSessionDidNotHappenFeedbackRows(
  input: SessionDidNotHappenFeedbackRowInput,
): GovukFrontendSummaryList['rows'] {
  const {
    whySessionDidNotHappen,
    whySessionDidNotHappenDetails,
    personFirstName,
    content,
    didNotHappenReasonLabels,
    noneText,
  } = input

  return [
    {
      key: { text: content.whySessionDidNotHappen },
      value: {
        text:
          [
            whySessionDidNotHappen
              ? getSessionNotHappenReasonLabel(whySessionDidNotHappen, personFirstName, didNotHappenReasonLabels)
              : '',
            whySessionDidNotHappenDetails || '',
          ]
            .filter(Boolean)
            .join(': ') || noneText,
      },
    },
  ]
}

export function buildDidNotAttendSessionFeedbackRows(
  input: DidNotAttendSessionFeedbackRowInput,
): GovukFrontendSummaryList['rows'] {
  const { content, noneText, howTheyTriedToContactThePerson, reasonsTheyDidNotAttend, personFirstName } = input

  return [
    {
      key: {
        text: content.howTheyTriedToContactThePerson.replace('{{ firstname }}', personFirstName),
      },
      value: { text: howTheyTriedToContactThePerson || noneText },
    },
    {
      key: {
        text: content.reasonsTheyDidNotAttend,
      },
      value: { text: reasonsTheyDidNotAttend || noneText },
    },
  ]
}

function getSessionNotHappenReasonLabel(
  reason: string,
  personFirstName: string,
  labels: ViewSessionFeedbackContent['didNotHappenReasonLabels'],
): string {
  switch (reason) {
    case 'SERVICE_PROVIDER_ISSUE':
      return labels.serviceProviderIssue
    case 'REFERRAL_COULD_NOT_TAKE_PART':
      return labels.referralCouldNotTakePart.replace('{{ firstname }}', personFirstName)
    case 'REFERRAL_DID_NOT_COMPLY':
      return labels.referralDidNotComply.replace('{{ firstname }}', personFirstName)
    default:
      return reason
  }
}

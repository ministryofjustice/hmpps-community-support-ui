import { AppointmentIcsResponse, IcsFeedbackSubmission } from '@community-support-api'
import { GovukFrontendSummaryList, GovukFrontendSummaryListRow } from '@govuk-frontend'
import PresenterBase from '../../presenter/presenterBase'
import {
  IcsFeedbackCheckYourAnswersContent,
  IcsFeedbackCheckYourAnswersViewModel,
  IcsFeedbackSummaryListContent,
} from './icsFeedbackCheckYourAnswersViewModel'
import getSessionTypeLabel from '../ics-feedback/sessionTypeLabel'
import { escapeHtml } from '../../utils/utils'

const HTML_VALUE_LABELS = ['Location', 'Did you identify anything else they need support with?']

export default class IcsFeedbackCheckYourAnswersPresenter extends PresenterBase<IcsFeedbackCheckYourAnswersViewModel> {
  constructor(
    private readonly icsFeedbackSubmission: IcsFeedbackSubmission,
    private readonly caseRefId: string,
    private readonly firstName: string,
    private readonly appointmentType?: AppointmentIcsResponse['appointmentType'] | 'INITIAL_CONTACT_SESSION',
  ) {
    super()
  }

  buildViewModel() {
    const content = this.globalContent().icsFeedback.id.checkAnswers
    return {
      ...content,
      pageHeader: this.replacePlaceholders(content.pageHeader),
      submitHref: content.submitHref.replace('caseRefId', this.caseRefId),
      feedbackSummaries: this.buildFeedbackSummaries(content),
      backLink: { href: this.getBackLinkHref(content) },
    } as IcsFeedbackCheckYourAnswersViewModel
  }

  protected getTemplatePath(): string {
    return 'appointment/icsFeedbackCheck'
  }

  private buildSummary(
    content: IcsFeedbackSummaryListContent,
    values: Array<string | null>,
    shouldDisplay = true,
    labelOverrides: Partial<Record<number, string | null>> = {},
  ): GovukFrontendSummaryList | null {
    return shouldDisplay
      ? {
          card: {
            title: { text: this.replacePlaceholders(content.summaryTitle, true) },
          },
          rows: content.rows
            .map((row, index) => {
              if (!values[index]) {
                return null
              }

              const label = this.replacePlaceholders(labelOverrides[index] ?? row.text)
              return {
                key: {
                  text: label,
                },
                value: {
                  text: values[index],
                  html: HTML_VALUE_LABELS.includes(label) || label.includes('not happen') ? values[index] : null,
                },
                actions: {
                  items: [
                    {
                      href: row.changeHref
                        .replace('caseRefId', this.caseRefId)
                        .replace('{{ appointmentId }}', this.appointmentId),
                      text: 'Change',
                      visuallyHiddenText: this.replacePlaceholders(row.hint),
                    },
                  ],
                },
              }
            })
            .filter(row => row !== null) as GovukFrontendSummaryListRow[],
        }
      : null
  }

  private buildFeedbackSummaries(content: IcsFeedbackCheckYourAnswersContent): Array<GovukFrontendSummaryList> {
    const {
      record,
      sessionDetails,
      sessionFeedback,
      issuesAndConcerns,
      newlyIdentifiedAdditionalSupportNeeds,
      nextSteps,
    } = this.icsFeedbackSubmission
    const sessionMethodQuestion = this.getSessionMethodQuestion()
    const summaries = [
      // Session attendance summary
      this.buildSummary(
        content.summaryLists.filter(item => item.summaryTitle === '{{session}} attendance')[0],
        [
          record.didSessionHappen ? 'Yes' : 'No',
          this.getPersonAttendanceString(),
          sessionMethodQuestion ? 'Yes' : null,
          this.wasSessionInPerson(record.howSessionTookPlace?.type)
            ? this.formatAddress(record.howSessionTookPlace)
            : null,
          record.howSessionTookPlace?.additionalDetails || null,
          this.getDidNotHappenReason(content) || null,
          this.getHowDidYouContactAnswer() || null,
          this.getDidNotAttendReason() || null,
        ],
        true,
        { 2: sessionMethodQuestion },
      ),
      // Session details summary
      this.buildSummary(
        content.summaryLists.filter(item => item.summaryTitle === '{{session}} details')[0],
        [
          sessionDetails?.wasPersonLate ? 'Yes' : 'No',
          sessionDetails?.lateReason || null,
          sessionDetails?.duration
            ? this.buildSessionLength(sessionDetails.duration.hours, sessionDetails.duration.minutes)
            : null,
        ],
        record.didSessionHappen,
      ),
      // Session feedback summary
      this.buildSummary(
        content.summaryLists.filter(item => item.summaryTitle === '{{session}} feedback')[0],
        [
          sessionFeedback?.whatHappened || null,
          sessionFeedback?.behaviour || null,
          sessionFeedback?.strengthsIdentified || null,
        ],
        record.didSessionHappen,
      ),
      // Issues or concerns
      this.buildSummary(
        content.summaryLists.filter(item => item.summaryTitle === 'Issues or concerns')[0],
        [issuesAndConcerns?.identified || null, this.getYesNoString(issuesAndConcerns?.notifyProbationPractitioner)],
        !!issuesAndConcerns,
      ),
      // Additional support needs summary
      this.buildSummary(
        content.summaryLists.filter(item => item.summaryTitle === 'Additional support needs')[0],
        [
          `<p>${newlyIdentifiedAdditionalSupportNeeds ? 'Yes' : 'No'}</p>`.concat(
            newlyIdentifiedAdditionalSupportNeeds ? `<p>${escapeHtml(newlyIdentifiedAdditionalSupportNeeds)}</p>` : '',
          ),
        ],
        record.didSessionHappen,
      ),
      // Next steps
      this.buildSummary(
        content.summaryLists.filter(item => item.summaryTitle === 'Next steps')[0],
        [nextSteps?.plannedForNextSession || null, nextSteps?.actionsBeforeNextSession || null],
        !!nextSteps,
      ),
    ]
    return summaries.filter(summary => summary !== null) as Array<GovukFrontendSummaryList>
  }

  private getYesNoString(value: boolean | null | undefined): string | null {
    if (typeof value !== 'boolean') {
      return null
    }
    return value ? 'Yes' : 'No'
  }

  private getSessionMethodQuestion(): string | null {
    const type = this.icsFeedbackSubmission.record.howSessionTookPlace?.type
    if (!type) {
      return null
    }
    const { pageHeaders } = this.globalContent().icsFeedback.id.didSessionTakePlace
    const header = type in pageHeaders ? pageHeaders[type as keyof typeof pageHeaders] : pageHeaders.default
    return header.replace('{{ sessionTypeLabel }}', getSessionTypeLabel(this.appointmentType))
  }

  private buildSessionLength(hours: number, minutes: number): string {
    if (hours > 0) {
      const hoursString = hours === 1 ? `${hours} hour` : `${hours} hours`
      const minutesString = minutes ? ` and ${minutes} minutes` : ''
      return `${hoursString}${minutesString}`
    }
    return `${minutes} minutes`
  }

  private getPersonAttendanceString(): string | null {
    if (!this.icsFeedbackSubmission.record.didSessionHappen) {
      return this.icsFeedbackSubmission.record.didPersonAttend ? 'Yes' : 'No'
    }
    return null
  }

  private getDidNotHappenReason(content: IcsFeedbackCheckYourAnswersContent): string | null {
    if (!this.icsFeedbackSubmission.record.didSessionHappen) {
      if (this.icsFeedbackSubmission.record.didPersonAttend) {
        const { sessionNotHappenReason } = this.icsFeedbackSubmission.record
        const details = sessionNotHappenReason?.details
        let reasonText: string
        switch (sessionNotHappenReason?.reason) {
          case 'REFERRAL_DID_NOT_COMPLY':
            reasonText = content.didNotHappenReasonLabels.referralDidNotComply.replace(
              '{{ firstname }}',
              this.firstName,
            )
            break
          case 'REFERRAL_COULD_NOT_TAKE_PART':
            reasonText = content.didNotHappenReasonLabels.referralCouldNotTakePart.replace(
              '{{ firstname }}',
              this.firstName,
            )
            break
          case 'SERVICE_PROVIDER_ISSUE':
            reasonText = content.didNotHappenReasonLabels.serviceProviderIssue
            break
          default:
            reasonText = escapeHtml(sessionNotHappenReason?.reason) || ''
        }
        return details ? `${reasonText}<br /><br /> ${escapeHtml(details)}` : reasonText
      }
      return null
    }
    return null
  }

  private getDidNotAttendReason(): string | null {
    if (!this.icsFeedbackSubmission.record.didSessionHappen && !this.icsFeedbackSubmission.record.didPersonAttend) {
      return this.icsFeedbackSubmission.record.reasonsTheyDidNotAttend
    }
    return null
  }

  private getHowDidYouContactAnswer(): string | null {
    if (!this.icsFeedbackSubmission.record.didSessionHappen && !this.icsFeedbackSubmission.record.didPersonAttend) {
      return this.icsFeedbackSubmission.record.howTheyTriedToContactThePerson
    }
    return null
  }

  private get appointmentId(): string {
    return (this.icsFeedbackSubmission as { appointmentId?: string }).appointmentId ?? ''
  }

  private getBackLinkHref(content: IcsFeedbackCheckYourAnswersContent): string {
    if (!this.icsFeedbackSubmission.record.didSessionHappen && this.icsFeedbackSubmission.record.didPersonAttend) {
      return content.noSessionbackLinkHref.replace('caseRefId', this.caseRefId)
    }
    if (!this.icsFeedbackSubmission.record.didPersonAttend && !this.icsFeedbackSubmission.record.didSessionHappen) {
      return content.didNotAttendbackLinkHref.replace('caseRefId', this.caseRefId)
    }
    return content.attendedBackLinkHref.replace('caseRefId', this.caseRefId)
  }

  private wasSessionInPerson(type: string): boolean {
    const inPersonTypes = ['IN_PERSON_PROBATION_OFFICE', 'IN_PERSON_OTHER_LOCATION']
    return inPersonTypes.includes(type)
  }

  private formatAddress(addressDetails: IcsFeedbackSubmission['record']['howSessionTookPlace']): string {
    if (addressDetails.pdu) {
      return escapeHtml(addressDetails.pdu)
    }
    const { addressLine1, addressLine2, townOrCity, county, postcode } = addressDetails
    const addressLines = { addressLine1, addressLine2, townOrCity, county, postcode }
    return Object.values(addressLines)
      .map(line => escapeHtml(line))
      .join('<br />')
  }

  private replacePlaceholders(text: string, capitaliseSessionLabel = false): string {
    const sessionLabel = getSessionTypeLabel(this.appointmentType)
    const displaySessionLabel = capitaliseSessionLabel
      ? `${sessionLabel.charAt(0).toUpperCase()}${sessionLabel.slice(1)}`
      : sessionLabel
    return text.replace(/{{\s*firstname\s*}}/gi, this.firstName).replace(/{{\s*session\s*}}/gi, displaySessionLabel)
  }
}

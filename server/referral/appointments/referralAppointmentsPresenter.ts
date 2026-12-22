import type { GovukFrontendButton, GovukFrontendTable } from '@govuk-frontend'
import type { ReferralAppointmentsBffResponseDto } from '@community-support-api'
import { formatDate } from 'date-fns'
import { formatTime12Hr, formatTime24Hr } from '../../utils/timeFormat'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referralLayout/referralLayoutPresenter'
import type { ReferralAppointmentsContent, ReferralAppointmentsViewModel } from './referralAppointmentsViewModel'
import pageRoutes from '../../routes/pageRoutes'
import buildPageUrlAllowingMissingParams from '../buildPageUrlAllowingMissingParams'
import { globalContent } from '../../../assets/content/GlobalContent'

const INITIAL_CONTACT_SESSION_LABEL = 'Initial contact session'

const statusTagClasses: Record<string, string> = {
  SCHEDULED: 'govuk-tag--blue',
  NEEDS_FEEDBACK: 'govuk-tag--red',
  COMPLETED: 'govuk-tag--green',
  CHANGED: 'govuk-tag--orange',
  DID_NOT_ATTEND: 'govuk-tag--magenta',
  DID_NOT_HAPPEN: 'govuk-tag--magenta',
}

export default class ReferralAppointmentsPresenter extends ReferralLayoutPresenter<ReferralAppointmentsViewModel> {
  constructor(
    private readonly referralAppointments: ReferralAppointmentsBffResponseDto,
    private readonly caseReference: string,
    private readonly successAlert: { title: string; message: string } | { type: 'ICS_FEEDBACK' } = undefined,
  ) {
    super(ReferralNavigationValues.appointmentsTab, caseReference)
  }

  protected getTemplatePath(): string {
    return 'referral/appointments'
  }

  buildViewModel(): ReferralAppointmentsViewModel {
    const content = this.globalContent().referral.id.appointments
    const { firstName, lastName } = this.referralAppointments.personDetails
    const { upcomingAppointments, pastAppointments } = this.referralAppointments
    let notificationBanner: { title: string; message?: string } | undefined
    if (this.successAlert) {
      notificationBanner = 'type' in this.successAlert ? { title: content.icsFeedbackAdded } : this.successAlert
    }

    return {
      pageHeader: `${content.pageHeader} ${firstName} ${lastName}`,
      navBar: this.getMojSubNavigationArgs(),
      appointmentsTitle: content.appointmentsTitle,
      createAppointmentButton: this.buildAppointmentButton(content),
      noAppointmentsMessage: content.noAppointmentsMessage,
      noUpcomingAppointmentsMessage: content.noUpcomingAppointmentsMessage,
      noPastAppointmentsMessage: content.noPastAppointmentsMessage,
      upcomingAppointmentsTable: this.buildAppointmentsTable(
        content,
        upcomingAppointments,
        'referral-upcoming-appointments-table',
      ),
      pastAppointmentsTable: this.buildAppointmentsTable(content, pastAppointments, 'referral-past-appointments-table'),
      hasUpcomingAppointments: upcomingAppointments.length > 0,
      hasPastAppointments: pastAppointments.length > 0,
      hasAppointments: upcomingAppointments.length > 0 || pastAppointments.length > 0,
      notificationBanner:
        notificationBanner !== undefined
          ? {
              variant: 'success',
              html: 'message' in notificationBanner ? notificationBanner.message : undefined,
              title: notificationBanner.title,
              dismissible: true,
              showTitleAsHeading: true,
            }
          : undefined,
      upcomingAppointmentsTitle: content.upcomingAppointmentsTitle,
      pastAppointmentsTitle: content.pastAppointmentsTitle,
    }
  }

  private buildAppointmentButton(content: ReferralAppointmentsContent): GovukFrontendButton {
    const route = pageRoutes.appointment.appointmentType
    const defaultTemplate = route.pattern.replace(':caseReference', '{{ id }}')
    return {
      text: content.bookAppointmentText,
      href:
        content === globalContent.referral.id.appointments || content.bookAppointmentHref === defaultTemplate
          ? buildPageUrlAllowingMissingParams(route, { caseReference: this.caseReference })
          : content.bookAppointmentHref.replace('{{ id }}', () => this.caseReference),
      preventDoubleClick: true,
    }
  }

  private buildAppointmentsTable(
    content: ReferralAppointmentsContent,
    appointments: ReferralAppointmentsBffResponseDto['upcomingAppointments'],
    testId: string,
  ): GovukFrontendTable {
    return {
      classes: 'appointments-table',
      attributes: {
        'data-module': 'moj-sortable-table',
        'data-testid': testId,
      },
      head: [
        {
          text: content.appointmentTypeColumnHeader,
          attributes: {
            'aria-sort': 'none',
          },
        },
        {
          text: content.dateColumnHeader,
          attributes: {
            'aria-sort': 'ascending',
          },
        },
        {
          text: content.timeColumnHeader,
          attributes: {
            'aria-sort': 'none',
          },
        },
        {
          text: content.statusColumnHeader,
          attributes: {
            'aria-sort': 'none',
          },
        },
        {
          text: content.actionColumnHeader,
          classes: 'govuk-table__header--numeric',
          attributes: {
            'aria-sort': 'none',
          },
        },
      ],
      rows: appointments.map(appointment => {
        const status = content.statuses[appointment.appointmentStatus]
        return [
          {
            text: appointment.label,
            attributes: {
              'data-sort-value': appointment.label,
            },
          },
          {
            text: `${formatDate(new Date(appointment.appointmentDate), 'dd MMMM yyyy')}`,
            attributes: {
              'data-sort-value': `${appointment.appointmentDate}T${formatTime24Hr(appointment.appointmentTime)}`,
            },
          },
          {
            text: `${formatTime12Hr(
              appointment.appointmentTime.hour,
              appointment.appointmentTime.minute,
              appointment.appointmentTime.amPm,
            )}`,
            attributes: {
              'data-sort-value': formatTime24Hr(appointment.appointmentTime),
            },
          },
          {
            html: `<strong class="govuk-tag ${statusTagClasses[appointment.appointmentStatus]}">${status.text}</strong>`,
            attributes: {
              'data-sort-value': status.text,
            },
          },
          {
            classes: 'govuk-table__cell--numeric',
            html: status.actions
              .filter(
                action =>
                  (!('initialContactSessionOnly' in action) || appointment.label === INITIAL_CONTACT_SESSION_LABEL) &&
                  (!action.href.includes('{{ icsFeedbackId }}') || Boolean(appointment.icsFeedbackId)),
              )
              .map((action, index) => {
                console.log(JSON.stringify(appointment, null, 2))
                const defaultFeedbackTemplate = pageRoutes.icsFeedback.attendance.pattern
                  .replace(':caseId', '{{ caseId }}')
                  .replace(':appointmentId', '{{ appointmentId }}')
                const href =
                  appointment.appointmentStatus === 'NEEDS_FEEDBACK' &&
                  index === 0 &&
                  (content === globalContent.referral.id.appointments || action.href === defaultFeedbackTemplate)
                    ? buildPageUrlAllowingMissingParams(pageRoutes.icsFeedback.attendance, {
                        caseId: this.caseReference,
                        appointmentId: appointment.id,
                      })
                    : action.href
                        .replace('{{ caseId }}', () => this.caseReference)
                        .replace('{{ appointmentId }}', () => appointment.id)
                        .replace('{{ icsFeedbackId }}', encodeURIComponent(appointment.icsFeedbackId ?? ''))
                return `<a href="${href}">${action.text}</a>`
              })
              .join('<br> '),
            attributes: {
              'data-sort-value': status.text,
            },
          },
        ]
      }),
    }
  }
}

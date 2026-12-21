import {
  GovukFrontendNotificationBanner,
  GovukFrontendTable,
  GovukFrontendTableHeadElement,
  GovukFrontendTableRow,
} from '@govuk-frontend'
import { ReferralProgress, ReferralAppointmentHistory } from '@community-support-api'
import { formatDate, isPast } from 'date-fns'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referralLayout/referralLayoutPresenter'
import { ReferralProgressContent, ReferralProgressViewModel } from './referralProgressViewModel'
import { ReferralProgressBannerContent } from './ReferralProgressBannerContent'
import type { AuthSource } from '../../interfaces/hmppsUser'
import pageRoutes from '../../routes/pageRoutes'
import buildPageUrlAllowingMissingParams from '../buildPageUrlAllowingMissingParams'

type StatusKey = ReferralAppointmentHistory['status'] | 'NOT_SCHEDULED'
type StatusConfig = { label: string; tagClass: string; actions: { label: string; href: string }[] }

const scheduleUrl = (caseReference: string): string =>
  buildPageUrlAllowingMissingParams(
    pageRoutes.appointment.appointmentDetails,
    { caseRefId: caseReference },
    { session: 'ICS' },
  )

const feedbackUrl = (caseReference: string, icsFeedbackId: string): string =>
  buildPageUrlAllowingMissingParams(pageRoutes.icsFeedback.viewFeedback, { caseRefId: caseReference, icsFeedbackId })

const getStatusConfig = (
  caseReference: string,
  appointmentIcsId: string,
  icsFeedbackId: string,
  isCurrent: boolean,
  authSource?: AuthSource,
): Record<StatusKey, StatusConfig> => {
  const isProbationPractitioner = authSource === 'delius'
  const rescheduleActions = isProbationPractitioner
    ? [{ label: 'View feedback', href: feedbackUrl(caseReference, icsFeedbackId) }]
    : buildRescheduleActions(caseReference, icsFeedbackId, isCurrent, isProbationPractitioner)
  return {
    NOT_SCHEDULED: {
      label: 'Not scheduled',
      tagClass: 'govuk-tag--grey',
      actions: isProbationPractitioner
        ? []
        : [
            {
              label: 'Schedule session',
              href: scheduleUrl(caseReference),
            },
          ],
    },
    SCHEDULED: {
      label: 'Scheduled',
      tagClass: 'govuk-tag--blue',
      actions: isProbationPractitioner
        ? []
        : [
            {
              label: 'View or change details',
              href: buildPageUrlAllowingMissingParams(pageRoutes.appointment.viewOrChangeIcs, {
                caseRefId: caseReference,
              }),
            },
          ],
    },
    NEEDS_FEEDBACK: {
      label: 'Needs feedback',
      tagClass: 'govuk-tag--red',
      actions: isProbationPractitioner
        ? []
        : [
            {
              label: 'Add attendance and feedback',
              href: buildPageUrlAllowingMissingParams(pageRoutes.icsFeedback.attendance, {
                caseId: caseReference,
                appointmentId: appointmentIcsId,
              }),
            },
          ],
    },
    DID_NOT_HAPPEN: {
      label: 'Did not happen',
      tagClass: 'govuk-tag--purple',
      actions: rescheduleActions,
    },
    DID_NOT_ATTEND: {
      label: 'Did not attend',
      tagClass: 'govuk-tag--purple',
      actions: rescheduleActions,
    },
    CHANGED: {
      label: 'Changed',
      tagClass: 'govuk-tag--red',
      actions: [
        {
          label: 'View session details',
          href: buildPageUrlAllowingMissingParams(pageRoutes.appointment.changedIcsDetails, {
            caseRefId: caseReference,
            icsId: appointmentIcsId,
          }),
        },
      ],
    },
    COMPLETED: {
      label: 'Completed',
      tagClass: 'govuk-tag--green',
      actions: [{ label: 'View feedback', href: feedbackUrl(caseReference, icsFeedbackId) }],
    },
  }
}

type AppointmentStatus = ReferralAppointmentHistory['status']
const getAppointmentStatus = ({ status, dateTime }: ReferralAppointmentHistory): AppointmentStatus => {
  if (status !== 'SCHEDULED') {
    return status
  }
  return isPast(dateTime) ? 'NEEDS_FEEDBACK' : status
}

const buildRescheduleActions = (
  caseReference: string,
  icsFeedbackId: string,
  isCurrent: boolean,
  isProbationPractitioner: boolean,
) => {
  return isCurrent && !isProbationPractitioner
    ? [
        {
          label: 'Reschedule',
          href: scheduleUrl(caseReference),
        },
        { label: 'View feedback', href: feedbackUrl(caseReference, icsFeedbackId) },
      ]
    : [{ label: 'View feedback', href: feedbackUrl(caseReference, icsFeedbackId) }]
}

export default class ReferralProgressPresenter extends ReferralLayoutPresenter<ReferralProgressViewModel> {
  private readonly name: string

  constructor(
    private readonly referralProgress: ReferralProgress,
    private readonly caseReference: string,
    private readonly bannerContent?: ReferralProgressBannerContent,
    private readonly authSource?: AuthSource,
  ) {
    super(ReferralNavigationValues.progressTab, caseReference)
    this.name = referralProgress.fullName
  }

  buildViewModel(): ReferralProgressViewModel {
    const content = this.globalContent().progress.id
    const [latestAppointment] = this.getAppointments()

    return {
      pageHeader: `${content.pageHeader} ${this.name}`,
      navBar: this.getMojSubNavigationArgs(),
      actionLinkHref: '#',
      backLink: { href: pageRoutes.cases.inProgress.url() },
      notificationBanner: this.getNotificationBanner(),
      icsAppointmentTable: this.buildIcsAppointmentTable(content, !!latestAppointment),
      historySummary: content.historySummary,
      icsAppointmentHistoryTable: this.buildIcsAppointmentHistoryTable(content),
      actionPlanTitle: content.actionPlanTitle,
      actionPlanTable: this.buildActionPlanTable(content),
    }
  }

  private buildSuccessBanner(heading: string, body: string): GovukFrontendNotificationBanner {
    const hasBody = body && body.trim() !== ''

    return {
      type: 'success',
      html: `
        <h3 class="govuk-notification-banner__heading">${heading}</h3>
        ${hasBody ? `<p class="govuk-body">${body}</p>` : ''}
      `,
    }
  }

  private getNotificationBanner(): GovukFrontendNotificationBanner | undefined {
    if (this.bannerContent?.caseReference !== this.caseReference) return undefined

    return this.buildSuccessBanner(this.bannerContent.heading, this.bannerContent.body)
  }

  protected getTemplatePath(): string {
    return 'referral/progress'
  }

  private buildIcsAppointmentTable(content: ReferralProgressContent, hasAppointment: boolean): GovukFrontendTable {
    const headers = hasAppointment ? content.progressActiveColumnHeaders : content.progressInactiveColumnHeaders
    const showActions = this.currentRowActions(hasAppointment).length > 0

    return {
      attributes: {
        'data-module': 'moj-sortable-table',
        'data-testid': 'referral-progress-table',
      },
      head: this.buildColumnHeaders(this.tableHeaders(headers, showActions)),
      rows: hasAppointment ? this.buildInProgressTableRow(showActions) : this.buildNotScheduledRow(showActions),
    }
  }

  private buildIcsAppointmentHistoryTable(content: ReferralProgressContent): GovukFrontendTable {
    return {
      attributes: {
        'data-module': 'moj-sortable-table',
        'data-testid': 'referral-history-table',
      },
      head: this.buildColumnHeaders(content.progressActiveColumnHeaders),
      rows: this.buildAppointmentHistoryTableRows(),
    }
  }

  private buildActionPlanTable(content: ReferralProgressContent): GovukFrontendTable {
    const statusText = this.referralProgress.actionPlanStatus?.status?.statusText ?? ''
    const statusTag = this.referralProgress.actionPlanStatus?.status?.tag
    const statusTagHtml = statusTag ? `<strong class="govuk-tag ${statusTag}">${statusText}</strong>` : statusText
    const actionPlanLink = buildPageUrlAllowingMissingParams(pageRoutes.actionPlan.show, { id: this.caseReference })

    return {
      attributes: {
        'data-testid': 'action-plan-table',
      },
      head: this.buildColumnHeaders([content.actionPlanStatusLabel, content.actionPlanActionsLabel]),
      rows: [
        [
          { html: statusTagHtml },
          { html: `<a href="${actionPlanLink}" class="govuk-link">${content.actionPlanLinkText}</a>` },
        ],
      ],
    }
  }

  private buildColumnHeaders(items: string[]): GovukFrontendTableHeadElement[] {
    return items.map(header => ({ text: header }))
  }

  private buildNotScheduledRow(showActions: boolean): GovukFrontendTableRow[] {
    const configMap = getStatusConfig(this.caseReference, '', '', false, this.authSource)
    const config = configMap.NOT_SCHEDULED
    const row: GovukFrontendTableRow = [{ html: `<span class="govuk-tag ${config.tagClass}">${config.label}</span>` }]

    if (showActions) {
      row.push({ html: this.renderActions(config.actions) })
    }

    return [row]
  }

  private buildProgressTableRow(
    row: ReferralAppointmentHistory,
    showActions: boolean,
    isCurrent = false,
  ): GovukFrontendTableRow {
    const configMap = getStatusConfig(
      this.caseReference,
      row.appointmentIcsId,
      row.icsFeedbackId ?? '',
      isCurrent,
      this.authSource,
    )
    const appointementStatus = getAppointmentStatus(row)
    const config = configMap[appointementStatus] ?? configMap.NOT_SCHEDULED

    const tableRow: GovukFrontendTableRow = [
      { text: formatDate(row.dateTime, "dd MMMM yyyy 'at' h:mmaaa") },
      { html: `<span class="govuk-tag ${config.tagClass}">${config.label}</span>` },
    ]

    if (showActions) {
      tableRow.push({ html: this.renderActions(config.actions) })
    }

    return tableRow
  }

  private buildInProgressTableRow(showActions: boolean): GovukFrontendTableRow[] {
    const [current] = this.getAppointments()
    return [this.buildProgressTableRow(current, showActions, true)]
  }

  private buildAppointmentHistoryTableRows(): GovukFrontendTableRow[] {
    const [, ...history] = this.getAppointments()

    return history.map(appointment => {
      return this.buildProgressTableRow(appointment, true, false)
    })
  }

  private tableHeaders(items: string[], showActions: boolean): string[] {
    if (showActions) {
      return items
    }

    return items.filter(header => header !== 'Action')
  }

  private currentRowActions(hasAppointment: boolean): { label: string; href: string }[] {
    if (!hasAppointment) {
      const notScheduledConfig = getStatusConfig(this.caseReference, '', '', false, this.authSource)
      return notScheduledConfig.NOT_SCHEDULED.actions
    }

    const [current] = this.getAppointments()
    const currentStatus = getAppointmentStatus(current)
    const statusConfig = getStatusConfig(
      this.caseReference,
      current.appointmentIcsId,
      current.icsFeedbackId ?? '',
      true,
      this.authSource,
    )
    return (statusConfig[currentStatus] ?? statusConfig.NOT_SCHEDULED).actions
  }

  private renderActions(actions: { label: string; href: string }[]): string {
    if (!actions.length) {
      return ''
    }

    return `
      <ul class="govuk-list govuk-!-margin-0">
        ${actions.map(a => `<li><a href="${a.href}" class="govuk-link">${a.label}</a></li>`).join('')}
      </ul>
    `
  }

  private getAppointments(): ReferralAppointmentHistory[] {
    const appointments = new Map<string, ReferralAppointmentHistory>()

    for (const appt of this.referralProgress.appointments ?? []) {
      const key = appt.appointmentIcsId ?? `unknown-${appt.dateTime}`
      const existing = appointments.get(key)
      if (!existing || appt.dateTime > existing.dateTime) {
        appointments.set(key, appt)
      }
    }

    return [...appointments.values()]
  }
}

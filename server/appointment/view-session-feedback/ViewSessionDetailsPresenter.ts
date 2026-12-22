import { IcsAppointmentDetailsBffDto, ReferralAppointmentHistory } from '@community-support-api'
import {
  GovukFrontendDetails,
  GovukFrontendSummaryList,
  GovukFrontendTable,
  GovukFrontendTableRow,
} from '@govuk-frontend'
import { formatDate } from 'date-fns'
import ViewSessionLayoutPresenter, { ViewSessionNavigationValues } from './ViewSessionLayoutPresenter'
import { ViewSessionDetailsViewModel } from './ViewSessionDetailsViewModel'
import pageRoutes from '../../routes/pageRoutes'
import { toApiInformedBy } from '../informedByLabels'
import { getAppointmentMethodLabel } from '../create-an-appointment/appointmentMethod'

type StatusKey = ReferralAppointmentHistory['status'] | 'NOT_SCHEDULED'
type StatusConfig = { label: string; tagClass: string }

export default class ViewSessionDetailsPresenter extends ViewSessionLayoutPresenter<ViewSessionDetailsViewModel> {
  constructor(
    private readonly icsAppointmentDetailsBffDto: IcsAppointmentDetailsBffDto,
    private readonly caseRefId: string,
    private readonly icsId: string,
  ) {
    super(ViewSessionNavigationValues.sessionDetails, icsId, caseRefId, icsAppointmentDetailsBffDto.icsFeedbackId)
  }

  buildViewModel(): ViewSessionDetailsViewModel {
    const content = this.globalContent().icsFeedback.id.session.details

    return {
      pageTitle: content.pageTitle,
      backLink: { href: content.backLink.replace('{{ id }}', this.caseRefId) },
      subNavigationArgs: this.getSubNavArgs(this.globalContent().icsFeedback.id.session.layout),
      sessionDetailsSummary: this.buildDetails(),
      historyContainer: this.buildHistoryContainer(),
      historyTable: this.buildAppointmentHistoryTable(),
      hasHistory: this.icsAppointmentDetailsBffDto.icsHistory.length > 0,
    }
  }

  buildHistoryContainer(): GovukFrontendDetails {
    const content = this.globalContent().icsFeedback.id.session.details
    return {
      summaryText: content.historyLink,
    }
  }

  buildDetails(): GovukFrontendSummaryList {
    const content = this.globalContent().icsFeedback.id.session.details.sessionDetailsCard
    const data = this.icsAppointmentDetailsBffDto
    return {
      card: { title: { text: content.title } },
      rows: [
        {
          key: { text: content.bookedBy },
          value: {
            html: `<p>${data.bookedByName}</p> <br>
                <p class="govuk-!-font-weight-bold">${content.email}</p>
                <p><a href="mailto:${data.bookedByEmailAddress}">${data.bookedByEmailAddress}</a></p>`,
          },
        },
        { key: { text: content.date }, value: { text: formatDate(data.date, 'dd MMM yyyy') } },
        {
          key: { text: content.startTime },
          value: {
            text: `${data.startTime.hour}:${String(data.startTime.minute).padStart(2, '0')} ${data.startTime.amPm}`,
          },
        },
        { key: { text: content.method }, value: { text: getAppointmentMethodLabel(data.sessionMethod.type) } },
        ...(data.sessionMethod.whyNotInPersonReason
          ? [{ key: { text: content.reason }, value: { text: data.sessionMethod.whyNotInPersonReason } }]
          : []),
        {
          key: { text: content.informed.replace('{{ name }}', data.referralFirstName) },
          value: {
            text: toApiInformedBy(data.sessionCommunications)
              .map(communication => communication)
              .join(', '),
          },
        },
      ],
    }
  }

  buildAppointmentHistoryTable(): GovukFrontendTable {
    const headings = this.globalContent().icsFeedback.id.session.details.appointmentHistoryColumnHeaders
    return {
      attributes: {
        'data-module': 'moj-sortable-table',
        'data-testid': 'appointment-history-table',
      },
      head: headings.map(header => ({ text: header })),
      rows: this.buildAppointmentHistoryTableRows(),
    }
  }

  buildAppointmentHistoryTableRows(): GovukFrontendTableRow[] {
    return this.icsAppointmentDetailsBffDto.icsHistory.map(history => {
      const configMap = this.getStatusConfig()
      const config = configMap[history.status] ?? configMap.NOT_SCHEDULED
      return [
        { text: formatDate(history.dateAndTime, "dd MMMM yyyy 'at' h:mmaaa") },
        { html: `<span class="govuk-tag ${config.tagClass}">${config.label}</span>` },
        {
          html: `<a href="${pageRoutes.icsFeedback.viewSessionDetails.pattern.replace(':caseRefId', this.caseId).replace(':icsId', history.appointmentIcsId)}">View session details</a>`,
        },
      ]
    })
  }

  getStatusConfig = (): Record<StatusKey, StatusConfig> => {
    return {
      NOT_SCHEDULED: {
        label: 'Not scheduled',
        tagClass: 'govuk-tag--grey',
      },
      SCHEDULED: {
        label: 'Scheduled',
        tagClass: 'govuk-tag--blue',
      },
      NEEDS_FEEDBACK: {
        label: 'Needs feedback',
        tagClass: 'govuk-tag--red',
      },
      DID_NOT_HAPPEN: {
        label: 'Did not happen',
        tagClass: 'govuk-tag--purple',
      },
      DID_NOT_ATTEND: {
        label: 'Did not attend',
        tagClass: 'govuk-tag--purple',
      },
      CHANGED: {
        label: 'Changed',
        tagClass: 'govuk-tag--red',
      },
      COMPLETED: {
        label: 'Completed',
        tagClass: 'govuk-tag--green',
      },
    }
  }

  getTemplatePath(): string {
    return 'appointment/viewSessionDetails'
  }
}

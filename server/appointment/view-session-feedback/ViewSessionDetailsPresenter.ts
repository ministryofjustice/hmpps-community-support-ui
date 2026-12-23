import { IcsAppointmentDetailsBffDto, ReferralAppointmentHistory } from '@community-support-api'
import {
  GovukFrontendDetails,
  GovukFrontendSummaryList,
  GovukFrontendTable,
  GovukFrontendTableRow,
} from '@govuk-frontend'
import { formatDate } from 'date-fns'
import ViewSessionLayoutPresenter, {
  ViewSessionNavigationValues,
  ViewSessionReturnTo,
} from './ViewSessionLayoutPresenter'
import { ViewSessionDetailsViewModel } from './ViewSessionDetailsViewModel'
import pageRoutes from '../../routes/pageRoutes'
import { escapeSpecialHtmlCharacters } from '../../utils/viewUtils'
import { toApiInformedBy } from '../informedByLabels'
import { getAppointmentMethodLabel } from '../create-an-appointment/appointmentMethod'

type StatusKey = ReferralAppointmentHistory['status'] | 'NOT_SCHEDULED'

const STATUS_TAG_CLASSES: Record<StatusKey, string> = {
  NOT_SCHEDULED: 'govuk-tag--grey',
  SCHEDULED: 'govuk-tag--blue',
  NEEDS_FEEDBACK: 'govuk-tag--red',
  DID_NOT_HAPPEN: 'govuk-tag--purple',
  DID_NOT_ATTEND: 'govuk-tag--purple',
  CHANGED: 'govuk-tag--red',
  COMPLETED: 'govuk-tag--green',
}

export default class ViewSessionDetailsPresenter extends ViewSessionLayoutPresenter<ViewSessionDetailsViewModel> {
  constructor(
    private readonly icsAppointmentDetailsBffDto: IcsAppointmentDetailsBffDto,
    private readonly caseRefId: string,
    private readonly icsId: string,
    returnTo?: ViewSessionReturnTo,
  ) {
    super(
      ViewSessionNavigationValues.sessionDetails,
      icsId,
      caseRefId,
      icsAppointmentDetailsBffDto.icsFeedbackId,
      returnTo,
    )
  }

  buildViewModel(): ViewSessionDetailsViewModel {
    const content = this.globalContent().icsFeedback.id.session.details

    return {
      pageTitle: content.pageTitle,
      backLink: { href: this.getBackLinkHref(content.backLink) },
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
    const bookedByName = escapeSpecialHtmlCharacters(data.bookedByName)
    const bookedByEmail = escapeSpecialHtmlCharacters(data.bookedByEmailAddress)
    return {
      card: { title: { text: content.title } },
      rows: [
        {
          key: { text: content.bookedBy },
          value: {
            html: `<p>${bookedByName}</p> <br>
                <p class="govuk-!-font-weight-bold">${content.email}</p>
                <p><a href="mailto:${bookedByEmail}">${bookedByEmail}</a></p>`,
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
    const { statusLabels, viewSessionDetailsLinkText } = this.globalContent().icsFeedback.id.session.details
    return this.icsAppointmentDetailsBffDto.icsHistory.map(history => {
      const status: StatusKey = history.status in statusLabels ? history.status : 'NOT_SCHEDULED'
      const href = pageRoutes.icsFeedback.viewSessionDetails.pattern
        .replace(':caseRefId', this.caseId)
        .replace(':icsId', history.appointmentIcsId)
      return [
        { text: formatDate(history.dateAndTime, "dd MMMM yyyy 'at' h:mmaaa") },
        { html: `<span class="govuk-tag ${STATUS_TAG_CLASSES[status]}">${statusLabels[status]}</span>` },
        { html: `<a href="${this.withReturnTo(href)}">${viewSessionDetailsLinkText}</a>` },
      ]
    })
  }

  getTemplatePath(): string {
    return 'appointment/viewSessionDetails'
  }
}

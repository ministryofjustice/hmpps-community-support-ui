import { IcsFeedbackSubmissionResponse } from '@community-support-api'
import {
  GovukFrontendDetails,
  GovukFrontendSummaryList,
  GovukFrontendTable,
  GovukFrontendTableRow,
} from '@govuk-frontend'
import ViewSessionLayoutPresenter, { ViewSessionNavigationValues } from './ViewSessionLayoutPresenter'
import { ViewSessionDetailsViewModel } from './ViewSessionDetailsViewModel'

export default class ViewSessionDetailsPresenter extends ViewSessionLayoutPresenter<ViewSessionDetailsViewModel> {
  constructor(
    private readonly icsFeedbackSubmissionResponse: IcsFeedbackSubmissionResponse,
    private readonly caseRefId: string,
  ) {
    super(ViewSessionNavigationValues.sessionDetails, icsFeedbackSubmissionResponse.id, caseRefId)
  }

  buildViewModel(): ViewSessionDetailsViewModel {
    const content = this.globalContent().icsFeedback.id.session.details

    return {
      pageTitle: content.pageTitle,
      backLink: { href: content.backLink.replace('{{ id }}', this.caseRefId) },
      subNavigationArgs: this.getSubNavArgs(this.globalContent().icsFeedback.id.session.layout),
      sessionDetailsSummary: this.buildDetails(),
      historyContainer: this.buildHistoryContainer(),
      historyTable: this.buildAppointmentHistoryTable()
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
    return {
      card: { title: { text: content.title } },
      rows: [
        {
          key: { text: content.bookedBy },
          value: {
            html: `<p>Sally Field</p> <br>
                <p class="govuk-!-font-weight-bold">${content.email}</p>
                <p><a href="mailto:sally-field@justice.gov.uk">sally-field@justice.gov.uk</a></p>`,
          },
        },
        { key: { text: content.date }, value: { text: '20 Oct 2026' } },
        { key: { text: content.startTime }, value: { text: '1:00pm' } },
        { key: { text: content.method }, value: { text: 'Phone call' } },
        { key: { text: content.reason }, value: { text: 'Probation office too far from office location.' } },
        { key: { text: content.informed }, value: { text: 'Phone call' } },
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
    return [
      [
        {
          text: '27 Mar 2026 at 1:00pm',
        },
        { html: `<span class="govuk-tag SCHEDULED">SCHEDULED</span>` },
        { html: '<a href="">View session details</a>' },
      ],
    ]
  }


  getTemplatePath(): string {
    return 'appointment/viewSessionDetails'
  }
}

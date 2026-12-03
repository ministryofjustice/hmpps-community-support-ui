import { AppointmentIcsResponse, SessionMethod } from '@community-support-api'
import { GovukFrontendSummaryList } from '@govuk-frontend'
import PresenterBase from '../../presenter/presenterBase'
import {
  IcsFeedbackHowSessionTookPlaceContent,
  IcsFeedbackHowSessionTookPlaceFormData,
  IcsFeedbackHowSessionTookPlaceViewModel,
} from './icsFeedbackHowSessionTookPlaceViewModel'
import { GovukFrontendRadiosWithConditional } from '../../@types/govukFrontend/derived'
import { ErrorMiddlewareErrors } from '../../@types/express'
import { govFrontendSummaryList, govFrontendSummaryListRow } from '../../utils/viewUtils'

export default class IcsFeedbackHowSessionTookPlacePresenter extends PresenterBase<IcsFeedbackHowSessionTookPlaceViewModel> {
  constructor(
    private readonly caseRefId: string,
    private readonly sessionMethod: SessionMethod,
    private readonly appointmentType: AppointmentIcsResponse['appointmentType'],
    private readonly formData?: IcsFeedbackHowSessionTookPlaceFormData,
    private readonly validationErrors?: ErrorMiddlewareErrors,
    private readonly appointmentId?: string,
  ) {
    super()
  }

  private sessionTypeLabel(): string {
    switch (this.appointmentType) {
      case 'ICS':
        return 'ICS'
      case 'CONTACT_SESSION':
        return 'contact session'
      case 'PRE_RELEASE_SESSION':
        return 'pre-release session'
      case 'POST_RELEASE_SESSION':
        return 'post-release session'
      case 'HANDOVER_SESSION':
        return 'handover session'
      default:
        return 'session'
    }
  }

  private methodTitle(): string {
    if (this.appointmentType === 'ICS') {
      return 'ICS method'
    }

    const sessionTypeLabel = this.sessionTypeLabel()
    return `${sessionTypeLabel.charAt(0).toUpperCase()}${sessionTypeLabel.slice(1)} method`
  }

  private buildPageHeader(content: IcsFeedbackHowSessionTookPlaceContent): string {
    const { type } = this.sessionMethod
    const pageHeaderTemplate =
      type in content.pageHeaders
        ? content.pageHeaders[type as keyof typeof content.pageHeaders]
        : content.pageHeaders.default
    return pageHeaderTemplate.replace('{{ sessionTypeLabel }}', this.sessionTypeLabel())
  }

  private buildSessionLocationLines(): string[] {
    const { type } = this.sessionMethod
    const sm = this.sessionMethod as Record<string, string | undefined>
    if (type === 'IN_PERSON_PROBATION_OFFICE') {
      return sm.probationOfficeName ? [sm.probationOfficeName] : []
    }
    if (type === 'IN_PERSON_PRISON') {
      return sm.prisonName ? [sm.prisonName] : []
    }
    if (type === 'IN_PERSON_OTHER_LOCATION') {
      return [sm.addressLine1, sm.addressLine2, sm.townOrCity, sm.county, sm.postcode].filter((line): line is string =>
        Boolean(line),
      )
    }
    return []
  }

  private formatMethodForDisplay(): string {
    if (this.sessionMethod.type === 'IN_PERSON_PROBATION_OFFICE') {
      return 'In person: probation office'
    }

    if (this.sessionMethod.type === 'IN_PERSON_OTHER_LOCATION') {
      return 'In person: another address'
    }

    if (this.sessionMethod.type === 'IN_PERSON_PRISON') {
      return 'In person: prison'
    }

    return ''
  }

  private buildSessionMethodSummary(
    content: IcsFeedbackHowSessionTookPlaceContent,
  ): GovukFrontendSummaryList | undefined {
    if (
      this.sessionMethod.type !== 'IN_PERSON_PROBATION_OFFICE' &&
      this.sessionMethod.type !== 'IN_PERSON_OTHER_LOCATION' &&
      this.sessionMethod.type !== 'IN_PERSON_PRISON'
    ) {
      return undefined
    }

    const locationLines = this.buildSessionLocationLines()
    let locationLabel = content.appointmentAddressLabel
    if (this.sessionMethod.type === 'IN_PERSON_PROBATION_OFFICE') {
      locationLabel = content.probationAddressLabel
    } else if (this.sessionMethod.type === 'IN_PERSON_PRISON') {
      locationLabel = content.prisonLabel
    }

    const rows = [
      govFrontendSummaryListRow(content.methodLabel, this.formatMethodForDisplay()),
      govFrontendSummaryListRow(locationLabel, { html: locationLines.join('<br>') }),
    ]

    return govFrontendSummaryList(rows, { showBorders: true }, undefined, { 'data-testid': 'session-method-summary' })
  }

  private buildDidSessionTakePlaceRadiosArgs(
    content: IcsFeedbackHowSessionTookPlaceContent,
    pageHeader: string,
  ): GovukFrontendRadiosWithConditional {
    return {
      idPrefix: 'didSessionTakePlaceAsPlanned',
      name: 'didSessionTakePlaceAsPlanned',
      classes: 'govuk-radios--inline',
      fieldset: {
        legend: {
          text: pageHeader,
          classes: 'govuk-visually-hidden',
        },
      },
      errorMessage: this.validationErrors?.messages.didSessionTakePlaceAsPlanned ?? null,
      items: [
        {
          value: 'yes',
          text: content.yesText,
          checked: this.formData?.didSessionTakePlaceAsPlanned === 'yes',
        },
        {
          value: 'no',
          text: content.noText,
          checked: this.formData?.didSessionTakePlaceAsPlanned === 'no',
        },
      ],
    }
  }

  buildViewModel(): IcsFeedbackHowSessionTookPlaceViewModel {
    const content = this.globalContent().icsFeedback.id.didSessionTakePlace
    const pageHeader = this.buildPageHeader(content)
    return {
      methodTitle: this.methodTitle(),
      pageHeader,
      submitButtonText: content.submitButtonText,
      submitHref: `/ics-feedback/${this.caseRefId}/did-session-take-place`,
      backLink: { href: `/ics-feedback/${this.caseRefId}/${this.appointmentId}/attendance` },
      sessionLocationLines: this.buildSessionLocationLines(),
      sessionMethodSummary: this.buildSessionMethodSummary(content),
      didSessionTakePlaceRadiosArgs: () => this.buildDidSessionTakePlaceRadiosArgs(content, pageHeader),
    }
  }

  getTemplatePath(): string {
    return 'appointment/icsFeedback'
  }
}

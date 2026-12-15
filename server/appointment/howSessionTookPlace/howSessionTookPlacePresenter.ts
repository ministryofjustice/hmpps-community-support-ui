import { ProbationOffice } from '@community-support-api'
import { GovukFrontendInput, GovukFrontendRadiosItem, GovukFrontendSelect } from '@govuk-frontend'
import PresenterBase from '../../presenter/presenterBase'
import {
  ConditionalHowSessionTookPlaceHtml,
  HowSessionTookPlaceContent,
  HowSessionTookPlaceFormData,
  HowSessionTookPlaceViewModel,
} from './howSessionTookPlaceViewModel'
import { ErrorMiddlewareErrors } from '../../@types/express'
import { GovukFrontendRadiosWithConditional, WithConditional } from '../../@types/govukFrontend/derived'

export default class HowSessionTookPlacePresenter extends PresenterBase<HowSessionTookPlaceViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly probationOffices: ProbationOffice[],
    private readonly formData?: HowSessionTookPlaceFormData,
    private readonly validationErrors?: ErrorMiddlewareErrors,
  ) {
    super()
  }

  private input(
    field: keyof HowSessionTookPlaceFormData,
    label: string,
    classes: Partial<GovukFrontendInput> = {},
  ): GovukFrontendInput {
    return {
      id: field,
      name: field,
      label: { text: label },
      value: this.formData?.[field],
      errorMessage: this.validationErrors?.messages?.[field],
      ...classes,
    }
  }

  private buildAddressInputs({ addressLabels }: HowSessionTookPlaceContent['radioItems']['somewhereElse']) {
    return [
      this.input('addressLine1', addressLabels.address1),
      this.input('addressLine2', addressLabels.address2),
      this.input('addressTown', addressLabels.townOrCity, {
        classes: 'govuk-!-width-two-thirds',
      }),
      this.input('addressCounty', addressLabels.county, { classes: 'govuk-!-width-two-thirds' }),
      this.input('addressPostcode', addressLabels.postcode, {
        classes: 'govuk-input--width-10',
      }),
    ]
  }

  private buildProbationOfficeSelect({ probation }: HowSessionTookPlaceContent['radioItems']): GovukFrontendSelect {
    return {
      id: 'probationOffice',
      name: 'probationOffice',
      label: { text: probation.label },
      items: [
        { value: '', text: probation.label },
        ...this.probationOffices.map(office => ({ value: office.name, text: office.name })),
      ],
      value: this.formData?.probationOffice,
      errorMessage: this.validationErrors?.messages?.probationOffice,
    }
  }

  private radioItem(value: string, text: string, conditionalHtml: string): WithConditional<GovukFrontendRadiosItem> {
    return {
      value,
      text,
      checked: this.formData?.sessionTakePlace === value,
      conditional: { html: conditionalHtml },
    }
  }

  private buildHowSessionTookPlaceRadios(
    { pageHeader, groupHeadings, radioItems }: HowSessionTookPlaceContent,
    html: ConditionalHowSessionTookPlaceHtml,
  ): GovukFrontendRadiosWithConditional {
    return {
      name: 'sessionTakePlace',
      classes: 'grouped-radio',
      fieldset: {
        legend: {
          isPageHeading: true,
          classes: 'govuk-fieldset__legend govuk-fieldset__legend--m',
          text: pageHeader,
        },
        attributes: { 'data-testid': 'sessionTakePlace-fieldset' },
      },
      value: this.formData?.sessionTakePlace || '',
      errorMessage: this.validationErrors?.messages?.sessionTakePlace,
      items: [
        { divider: groupHeadings.inPerson, value: '' },
        this.radioItem('InProbationOffice', radioItems.probation.text, html.probationOfficeSelect),
        this.radioItem('InSomewhereElse', radioItems.somewhereElse.text, html.addressInputs),
        { divider: groupHeadings.remote, value: '' },
        this.radioItem('ByPhone', radioItems.phone.text, html.phoneReasonInput),
        this.radioItem('ByVideo', radioItems.video.text, html.videoReasonInput),
      ],
      attributes: { 'data-testid': 'sessionTakePlace-radios' },
    }
  }

  buildViewModel(): HowSessionTookPlaceViewModel {
    const content = this.globalContent().icsFeedback.id.howSessionTookPlace
    const { radioItems } = content
    return {
      pageHeader: content.pageHeader,
      submitButton: { text: content.submitButtonText, classes: 'govuk-!-margin-top-6' },
      backLink: { href: content.backLink.replace('{{ caseRef }}', this.caseReference) },
      probationOfficeSelectArgs: this.buildProbationOfficeSelect(radioItems),
      addressInputsArgs: this.buildAddressInputs(radioItems.somewhereElse),
      phoneReasonInputArgs: this.input('ByPhone', radioItems.phone.label, {
        spellcheck: false,
        classes: 'govuk-!-width-full',
      }),
      videoReasonInputArgs: this.input('ByVideo', radioItems.video.label, {
        spellcheck: false,
        classes: 'govuk-!-width-full',
      }),
      howSessionTookPlaceRadio: html => this.buildHowSessionTookPlaceRadios(content, html),
    }
  }

  getTemplatePath(): string {
    return 'appointment/howSessionTookPlace'
  }
}

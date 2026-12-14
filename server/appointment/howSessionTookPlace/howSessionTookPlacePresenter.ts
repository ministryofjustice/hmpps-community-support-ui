import { ProbationOffice } from '@community-support-api'
import {
  GovukFrontendButton,
  GovukFrontendInput,
  GovukFrontendRadiosItem,
  GovukFrontendSelect,
  GovukFrontendSelectItem,
} from '@govuk-frontend'
import PresenterBase from '../../presenter/presenterBase'
import {
  ConditionalHowSessionTookPlaceHtml,
  HowSessionTookPlaceContent,
  HowSessionTookPlaceFormData,
  HowSessionTookPlaceViewModel,
} from './howSessionTookPlaceViewModel'
import { ErrorMiddlewareErrors } from '../../@types/express'
import { GovukFrontendRadiosWithConditional, WithConditional } from '../../@types/govukFrontend/derived'
import { SessionAppointmentType } from '../appointmentTypeRules'

const buildProbationOfficesSelectItems = (
  probationOffices: ProbationOffice[],
  formData: HowSessionTookPlaceFormData | undefined,
  content: HowSessionTookPlaceContent,
): GovukFrontendSelectItem[] => {
  const defaultItem = [
    {
      value: '',
      text: content.radioItems.probation.label,
    },
  ]
  return defaultItem.concat(
    probationOffices.map(office => ({
      value: office.name,
      text: office.name,
    })),
  )
}

export default class HowSessionTookPlacePresenter extends PresenterBase<HowSessionTookPlaceViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly probationOffices: ProbationOffice[],
    private readonly formData?: HowSessionTookPlaceFormData,
    private readonly validationErrors?: ErrorMiddlewareErrors,
    private readonly appointmentType?: SessionAppointmentType,
  ) {
    super()
  }

  private buildAddressInputs(content: HowSessionTookPlaceContent): GovukFrontendInput[] {
    return [
      {
        label: {
          text: content.radioItems.somewhereElse.addressLabels.address1,
        },
        id: 'addressLine1',
        name: 'addressLine1',
        value: this.formData?.addressLine1,
        errorMessage: this.validationErrors?.messages?.addressLine1,
        autocomplete: 'address-line1',
      },
      {
        label: {
          text: content.radioItems.somewhereElse.addressLabels.address2,
        },
        id: 'addressLine2',
        name: 'addressLine2',
        value: this.formData?.addressLine2,
        errorMessage: this.validationErrors?.messages?.addressLine2,
        autocomplete: 'address-line2',
      },
      {
        label: {
          text: content.radioItems.somewhereElse.addressLabels.townOrCity,
        },
        classes: 'govuk-!-width-two-thirds',
        id: 'addressTown',
        name: 'addressTown',
        value: this.formData?.addressTown,
        errorMessage: this.validationErrors?.messages?.addressTown,
        autocomplete: 'address-level2',
      },
      {
        label: {
          text: content.radioItems.somewhereElse.addressLabels.county,
        },
        classes: 'govuk-!-width-two-thirds',
        id: 'addressCounty',
        name: 'addressCounty',
        value: this.formData?.addressCounty,
        errorMessage: this.validationErrors?.messages?.addressCounty,
      },
      {
        label: {
          text: content.radioItems.somewhereElse.addressLabels.postcode,
        },
        classes: 'govuk-input--width-10',
        id: 'addressPostcode',
        name: 'addressPostcode',
        value: this.formData?.addressPostcode,
        errorMessage: this.validationErrors?.messages?.addressPostcode,
        autocomplete: 'postal-code',
      },
    ]
  }

  private buildPhoneReasonInput(content: HowSessionTookPlaceContent): GovukFrontendInput {
    return {
      id: 'ByPhone',
      name: 'ByPhone',
      value: this.formData?.ByPhone,
      errorMessage: this.validationErrors?.messages?.ByPhone,
      spellcheck: false,
      classes: 'govuk-!-width-full',
      label: {
        text: content.radioItems.phone.label,
      },
    }
  }

  private buildVideoReasonInput(content: HowSessionTookPlaceContent): GovukFrontendInput {
    return {
      id: 'ByVideo',
      name: 'ByVideo',
      value: this.formData?.ByVideo,
      errorMessage: this.validationErrors?.messages?.ByVideo,
      spellcheck: false,
      classes: 'govuk-!-width-full',
      label: {
        text: content.radioItems.video.label,
      },
    }
  }

  private buildProbationOfficeSelect(content: HowSessionTookPlaceContent): GovukFrontendSelect {
    return {
      id: 'probationOffice',
      name: 'probationOffice',
      label: { text: content.radioItems.probation.label },
      items: buildProbationOfficesSelectItems(this.probationOffices, this.formData, content),
      value: this.formData?.probationOffice,
      errorMessage: this.validationErrors?.messages?.probationOffice,
    }
  }

  private buildInCommunityRadioItems(
    content: HowSessionTookPlaceContent,
    conditionalHtml: ConditionalHowSessionTookPlaceHtml,
  ): WithConditional<GovukFrontendRadiosItem>[] {
    return [
      {
        value: 'InProbationOffice',
        text: content.radioItems.probation.text,
        checked: this.formData?.sessionTakePlace === 'InProbationOffice',
        conditional: {
          html: conditionalHtml.probationOfficeSelect,
        },
      },
      {
        value: 'InSomewhereElse',
        text: content.radioItems.somewhereElse.text,
        checked: this.formData?.sessionTakePlace === 'InSomewhereElse',
        conditional: {
          html: conditionalHtml.addressInputs,
        },
      },
    ]
  }

  private buildRemoteRadioItems(
    content: HowSessionTookPlaceContent,
    conditionalHtml: ConditionalHowSessionTookPlaceHtml,
  ): WithConditional<GovukFrontendRadiosItem>[] {
    const remoteItemsWithReasons: WithConditional<GovukFrontendRadiosItem>[] = [
      {
        value: 'ByPhone',
        text: content.radioItems.phone.text,
        checked: this.formData?.sessionTakePlace === 'ByPhone',
        conditional: {
          html: conditionalHtml.phoneReasonInput,
        },
      },
      {
        value: 'ByVideo',
        text: content.radioItems.video.text,
        checked: this.formData?.sessionTakePlace === 'ByVideo',
        conditional: {
          html: conditionalHtml.videoReasonInput,
        },
      },
    ]
    const locationItems = this.buildInCommunityRadioItems(content, conditionalHtml)
    const { groupHeadings } = content

    return [
      { divider: groupHeadings.inPerson, value: '' },
      ...locationItems,
      { divider: groupHeadings.remote, value: '' },
      ...remoteItemsWithReasons,
    ]
  }

  private buildHowSessionTookPlaceRadios(
    content: HowSessionTookPlaceContent,
    conditionalHtml: ConditionalHowSessionTookPlaceHtml,
  ): GovukFrontendRadiosWithConditional {
    return {
      name: 'sessionTakePlace',
      classes: 'grouped-radio',
      fieldset: {
        legend: {
          isPageHeading: false,
          classes: 'govuk-fieldset__legend govuk-fieldset__legend--m',
        },
        attributes: { 'data-testid': 'sessionTakePlace-fieldset' },
      },
      value: this.formData?.sessionTakePlace || '',
      errorMessage: this.validationErrors?.messages?.sessionTakePlace,
      items: this.buildRemoteRadioItems(content, conditionalHtml),
      attributes: { 'data-testid': 'sessionTakePlace-radios' },
    }
  }

  private buildPageHeader(content: HowSessionTookPlaceContent): string {
    const header = this.appointmentType && content.pageHeaders[this.appointmentType]
    return header || 'Session details'
  }

  private buildSubmit({ submitButtonText }: HowSessionTookPlaceContent): GovukFrontendButton {
    return { text: submitButtonText, classes: 'govuk-!-margin-top-6' }
  }

  buildViewModel(): HowSessionTookPlaceViewModel {
    const content = this.globalContent().icsFeedback.id.howSessionTookPlace
    return {
      pageHeader: this.buildPageHeader(content),
      submitButton: this.buildSubmit(content),
      backLink: { href: content.backLink.replace('{{ caseRef }}', this.caseReference) },
      probationOfficeSelectArgs: this.buildProbationOfficeSelect(content),
      addressInputsArgs: this.buildAddressInputs(content),
      phoneReasonInputArgs: this.buildPhoneReasonInput(content),
      videoReasonInputArgs: this.buildVideoReasonInput(content),
      howSessionTookPlaceRadio: (conditionalHtml: ConditionalHowSessionTookPlaceHtml) =>
        this.buildHowSessionTookPlaceRadios(content, conditionalHtml),
    }
  }

  getTemplatePath(): string {
    return 'appointment/howSessionTookPlace'
  }
}

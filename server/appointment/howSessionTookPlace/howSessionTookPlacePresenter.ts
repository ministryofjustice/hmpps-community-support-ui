import { ProbationOffice, ReferralInformation } from '@community-support-api'
import {
  GovukFrontendButton,
  GovukFrontendRadiosItem,
  GovukFrontendSelectItem,
  GovukFrontendInput,
  GovukFrontendSelect,
} from '@govuk-frontend'
import PresenterBase from '../../presenter/presenterBase'
import {
  HowSessionTookPlaceContent,
  HowSessionTookPlaceFormData,
  HowSessionTookPlaceViewModel,
  ConditionalHowSessionTookPlaceHtml,
} from './howSessionTookPlaceViewModel'
import { ErrorMiddlewareErrors } from '../../@types/express'
import { GovukFrontendRadiosWithConditional, WithConditional } from '../../@types/govukFrontend/derived'
import isIdentifierACrn from '../../utils/isIdentifierACrn'
import { appointmentTypeRules, AppointmentTypeRules, SessionAppointmentType } from '../appointmentTypeRules'

export interface ValidationError {
  key: string
  message: string
}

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
    (probationOffices ?? []).map(office => ({
      value: office.name,
      text: office.name,
      selected: formData?.probationOffice === office.name,
    })),
  )
}

export default class HowSessionTookPlacePresenter extends PresenterBase<HowSessionTookPlaceViewModel> {
  private readonly inCustody: boolean

  private readonly rules: AppointmentTypeRules | undefined

  constructor(
    private readonly caseReference: string,
    private readonly probationOffices: ProbationOffice[],
    private readonly referralInformation: ReferralInformation,
    private readonly formData?: HowSessionTookPlaceFormData,
    private readonly validationErrors?: ErrorMiddlewareErrors,
    private readonly appointmentType?: SessionAppointmentType,
    private readonly contentKey: 'appointmentDetails' | 'scheduleIcs' | 'icsChangeDetails' = appointmentType
      ? 'appointmentDetails'
      : 'scheduleIcs',
  ) {
    super()
    this.rules = appointmentType ? appointmentTypeRules[appointmentType] : undefined
    this.inCustody = !isIdentifierACrn(this.referralInformation.personIdentifier)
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

  private buildPhoneReasonInput(): GovukFrontendInput {
    return {
      id: 'ByPhone',
      name: 'ByPhone',
      type: 'text',
      value: this.formData?.ByPhone,
      errorMessage: this.validationErrors?.messages?.ByPhone,
      spellcheck: false,
      classes: 'govuk-!-width-full',
      label: {
        text: this.globalContent().icsFeedback.id.howSessionTookPlace.radioItems.phone.label,
      },
    }
  }

  private buildVideoReasonInput(): GovukFrontendInput {
    return {
      id: 'ByVideo',
      name: 'ByVideo',
      type: 'text',
      value: this.formData?.ByVideo,
      errorMessage: this.validationErrors?.messages?.ByVideo,
      spellcheck: false,
      classes: 'govuk-!-width-full',
      label: {
        text: this.globalContent().icsFeedback.id.howSessionTookPlace.radioItems.video.label,
      },
    }
  }

  private buildProbationOfficeSelect(content: HowSessionTookPlaceContent): GovukFrontendSelect {
    return {
      id: 'probationOfficeList',
      name: 'probationOfficeList',
      label: { text: content.radioItems.probation.label },
      items: buildProbationOfficesSelectItems(this.probationOffices, this.formData, content),
      value: this.formData?.probationOffice,
      errorMessage: this.validationErrors?.messages?.probationOfficeList,
    }
  }

  private buildInCommunityRadioItems(
    content: HowSessionTookPlaceContent,
    conditionalHtml: ConditionalHowSessionTookPlaceHtml,
  ): WithConditional<GovukFrontendRadiosItem>[] {
    const items = [
      {
        value: 'InProbationOffice',
        text: content.radioItems.probation.text,
        conditional: {
          html: conditionalHtml.probationOfficeSelect,
        },
      },
      {
        value: 'InSomewhereElse',
        text: content.radioItems.somewhereElse.text,
        conditional: {
          html: conditionalHtml.addressInputs,
        },
      },
    ]
    return items.filter(item =>
      item.value === 'InProbationOffice' ? (this.rules?.probationOffice ?? true) : (this.rules?.somewhereElse ?? true),
    )
  }

  private buildInPersonRadioItems(content: HowSessionTookPlaceContent): WithConditional<GovukFrontendRadiosItem>[] {
    const { radioItems } = content
    return [{ value: 'InPerson', text: 'inPerson' in radioItems ? radioItems.inPerson.text : undefined }]
  }

  private buildRemoteRadioItems(
    content: HowSessionTookPlaceContent,
    conditionalHtml: ConditionalHowSessionTookPlaceHtml,
  ): WithConditional<GovukFrontendRadiosItem>[] {
    const remoteItemsWithReasons: WithConditional<GovukFrontendRadiosItem>[] = [
      {
        value: 'ByPhone',
        text: content.radioItems.phone.text,
        conditional: {
          html: conditionalHtml.phoneReasonInput,
        },
      },
      {
        value: 'ByVideo',
        text: content.radioItems.video.text,
        conditional: {
          html: conditionalHtml.videoReasonInput,
        },
      },
    ]
    const locationItems = this.buildInCommunityRadioItems(content, conditionalHtml)
    const inPersonItems = locationItems.concat(this.rules?.inPerson ? this.buildInPersonRadioItems(content) : [])

    const groupHeadings = 'groupHeadings' in content ? content.groupHeadings : undefined
    const showGroupHeadings = Boolean(groupHeadings) && !(this.rules?.inPerson && locationItems.length === 0)
    if (!groupHeadings) {
      return remoteItemsWithReasons.concat(inPersonItems)
    }
    if (!showGroupHeadings) {
      return inPersonItems.concat(remoteItemsWithReasons)
    }
    return [
      ...(inPersonItems.length > 0 ? [{ divider: groupHeadings.inPerson, value: '' }, ...inPersonItems] : []),
      { divider: groupHeadings.remote, value: '' },
      ...remoteItemsWithReasons,
    ]
  }

  private buildHowSessionTookPlaceRadios(
    content: HowSessionTookPlaceContent,
    conditionalHtml: ConditionalHowSessionTookPlaceHtml,
  ): GovukFrontendRadiosWithConditional {
    const grouped = 'groupHeadings' in content && !this.rules?.inPerson
    return {
      name: 'sessionTakePlace',
      classes: grouped ? 'grouped-radio' : undefined,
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
    if (!this.appointmentType || !('pageHeaders' in content)) {
      return 'Session details'
    }
    const pageHeaders = content.pageHeaders as Record<string, string>
    return pageHeaders[this.appointmentType] || pageHeaders.default || 'Session details'
  }

  private buildSubmit({ submitButtonText }: HowSessionTookPlaceContent): GovukFrontendButton {
    return { text: submitButtonText, classes: 'govuk-!-margin-top-6' }
  }

  buildViewModel(): HowSessionTookPlaceViewModel {
    const content = this.globalContent().icsFeedback.id.howSessionTookPlace
    const submitHref =
      content.submitHref.replace('{{ caseRef }}', this.caseReference) +
      (this.appointmentType ? `?session=${this.appointmentType}` : '')
    const backLinkHref = content.backLink.replace('{{ caseRef }}', this.caseReference)
    return {
      pageHeader: this.buildPageHeader(content),
      submitButton: this.buildSubmit(content),
      submitHref,
      backLink: { href: backLinkHref },
      probationOfficeSelectArgs: this.buildProbationOfficeSelect(content),
      addressInputsArgs: this.buildAddressInputs(content),
      phoneReasonInputArgs: this.buildPhoneReasonInput(),
      videoReasonInputArgs: this.buildVideoReasonInput(),
      howSessionTookPlaceRadio: (conditionalHtml: ConditionalHowSessionTookPlaceHtml) =>
        this.buildHowSessionTookPlaceRadios(content, conditionalHtml),
    }
  }

  getTemplatePath(): string {
    return 'appointment/howSessionTookPlace'
  }
}

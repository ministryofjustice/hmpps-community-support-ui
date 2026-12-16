import { AdditionalInformationForTheDeliveryPartner, Selection } from '@community-support-api'
import { GovukFrontendErrorMessage } from '@govuk-frontend'
import PresenterBase from '../../presenter/presenterBase'
import { YesWithDetailOrNo } from '../../@types/govukFrontend/derived'
import { ErrorMiddlewareErrors } from '../../@types/express'
import {
  AdditionalInformationForTheDeliveryPartnerContent,
  AdditionalInformationForTheDeliveryPartnerViewModel,
  Details,
} from './AdditionalInformationForTheDeliveryPartnerViewModelModel'
import pageRoutes from '../../routes/pageRoutes'

const buildRadiosWithSelection = (
  content: AdditionalInformationForTheDeliveryPartnerContent,
  selection: Selection,
  messages: Record<string, GovukFrontendErrorMessage>,
): YesWithDetailOrNo => ({
  main: {
    name: 'additionalInformation',
    errorMessage: messages.additionalInformation,
    attributes: { 'data-testid': 'additional-information' },
  },
  details: {
    name: 'details',
    label: { text: content.yesConditional },
    spellcheck: true,
    rows: '5',
    errorMessage: messages.details,
    attributes: { 'data-testid': 'details' },
  },
  value: selection,
})

const buildDetails = (content: AdditionalInformationForTheDeliveryPartnerContent, name: string): Details => ({
  summary: content.detailsLink,
  header: content.detailsHeader,
  items: content.detailsItems.map(item => item.replace('{{ firstName }}', name)),
})

export default class AdditionalInformationForTheDeliveryPartnerPresenter extends PresenterBase<AdditionalInformationForTheDeliveryPartnerViewModel> {
  constructor(
    private readonly data: AdditionalInformationForTheDeliveryPartner,
    private readonly validationErrors: ErrorMiddlewareErrors,
  ) {
    super()
  }

  buildViewModel(): AdditionalInformationForTheDeliveryPartnerViewModel {
    const content = this.globalContent().referral.taskList.additionalInformationForTheDeliveryPartner
    const { firstName } = this.data.refereeName
    return {
      pageTitle: content.pageTitle,
      backLink: {
        href: pageRoutes.draftReferral.offenceSentence.url(),
      },
      heading: content.pageHeader.replace('{{ firstName }}', firstName),
      details: buildDetails(content, firstName),
      radios: buildRadiosWithSelection(content, this.data.details, this.validationErrors.messages),
      button: {
        text: content.button,
      },
    }
  }

  protected getTemplatePath(): string {
    return 'referral/additionalInformationForTheDeliveryPartner'
  }
}

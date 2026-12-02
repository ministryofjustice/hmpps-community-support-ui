import { GovukFrontendSummaryList, GovukFrontendSummaryListRow, GovukFrontendTextarea } from '@govuk-frontend'
import { IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto } from '@community-support-api'
import PresenterBase from '../../presenter/presenterBase'
import {
  IdentifiedAdditionalNeedsContent,
  IdentifiedAdditionalNeedsViewModel,
  IdentifiedAdditionalNeedsFormData,
  DidYouIdentifyRadioItemsContent,
  DidYouIdentifyRadioContent,
} from './IdentifiedAdditionalNeedsViewModel'
import { GovukFrontendRadiosWithConditional } from '../../@types/govukFrontend/derived'
import { ErrorMiddlewareErrors } from '../../@types/express'
import { govFrontendSummaryListRow } from '../../utils/viewUtils'

export default class IdentifiedAdditionalSupportNeedsPresenter extends PresenterBase<IdentifiedAdditionalNeedsViewModel> {
  constructor(
    private readonly caseRefId: string,
    private readonly referralFirstName: string,
    private readonly existingSupportNeedsdata: IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto,
    private readonly identifiedAdditionalNeeds: IdentifiedAdditionalNeedsFormData,
    private readonly validationErrors?: ErrorMiddlewareErrors,
  ) {
    super()
  }

  private buildIdentifyDetailsTextArea(
    content: DidYouIdentifyRadioItemsContent,
    formData: IdentifiedAdditionalNeedsFormData,
  ): GovukFrontendTextarea {
    return {
      id: content.identifyDetailsName,
      name: content.identifyDetailsName,
      label: {
        text: content.identifyDetailsLabel.replace('{{ firstname }}', this.referralFirstName),
        classes: 'govuk-label--s',
      },
      rows: '5',
      spellcheck: false,
      formGroup: { attributes: { 'data-testid': content.identifyDetailsName } },
      errorMessage: this.validationErrors?.messages?.[content.identifyDetailsName] ?? null,
      value: formData.identifyDetails ?? '',
    }
  }

  private buildDidYouIdentifyRadio(
    content: DidYouIdentifyRadioContent,
    formData: IdentifiedAdditionalNeedsFormData,
    conditionalHtml: string,
  ): GovukFrontendRadiosWithConditional {
    const { yesText, noText } = content.items
    return {
      name: content.name,
      fieldset: {
        attributes: { 'data-testid': `fieldset-${content.name}` },
        legend: {
          text: content.title.replace('{{ firstname }}', this.referralFirstName),
          isPageHeading: false,
          classes: 'govuk-fieldset__legend govuk-fieldset__legend--m',
        },
      },
      errorMessage: this.validationErrors?.messages?.[content.name],
      attributes: { 'data-testid': content.name },
      items: [
        {
          id: 'YesRadio',
          value: yesText,
          text: yesText,
          checked: formData.didYouIdentify === true,
          conditional: { html: conditionalHtml },
        },
        { id: 'NoRadio', value: noText, text: noText, checked: formData.didYouIdentify === false },
      ],
    }
  }

  private buildExistingSupportNeedsDetails(
    { cardTitle, supportNeedsTitle }: IdentifiedAdditionalNeedsContent,
    existingData?: Record<string, string>,
  ): GovukFrontendSummaryList | undefined {
    const titles: Record<string, string> = supportNeedsTitle
    // API keys may be 'physicalHealth' or 'physicalHealthDetails'
    const rows: GovukFrontendSummaryListRow[] = Object.entries(existingData ?? {})
      .map(([key, value]) => ({ title: titles[key.replace(/Details$/, '')], value }))
      .filter(({ title, value }) => title && value)
      .map(({ title, value }) => govFrontendSummaryListRow(title, value))
    if (rows.length === 0) return undefined

    return {
      card: { title: { text: cardTitle } },
      rows,
      attributes: { 'data-testid': 'exisiting-support-needs-details' },
    }
  }

  buildViewModel(): IdentifiedAdditionalNeedsViewModel {
    const content = this.globalContent().icsFeedback.id.identifiedAdditionalNeeds
    const formData: IdentifiedAdditionalNeedsFormData = this.identifiedAdditionalNeeds ?? {}

    return {
      pageTitle: content.pageTitle,
      pageHeader: content.pageHeader,
      pageSubHeader: content.pageSubHeader.replace('{{ firstname }}', this.referralFirstName),
      firstname: this.referralFirstName,
      didYouIdentifyRadio: (conditionalHtml: string) =>
        this.buildDidYouIdentifyRadio(content.didYouIdentifyRadio, formData, conditionalHtml),
      identifyDetailsTextBoxArgs: this.buildIdentifyDetailsTextArea(content.didYouIdentifyRadio.items, formData),
      submitButton: { text: content.submitButtonText },
      backLink: { href: content.backLinkHref.replace('{{ id }}', this.caseRefId) },
      existingSupportNeedsDetails: this.buildExistingSupportNeedsDetails(
        content,
        this.existingSupportNeedsdata?.referralSupportNeeds,
      ),
      formData,
    }
  }

  getTemplatePath(): string {
    return 'appointment/identifiedAdditionalNeeds'
  }
}

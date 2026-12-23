import { GovukFrontendErrorMessage } from '@govuk-frontend'
import { OffenceSentenceDto, OffenceSentenceInfoBffResponseDto, Selection } from '@community-support-api'
import PresenterBase from '../../presenter/presenterBase'
import { OffenceSentencePageContent, OffenceSentencePageViewModel } from './OffenceSentencePageModel'
import ViewUtils from '../../utils/viewUtils'
import { YesWithDetailOrNo } from '../../@types/govukFrontend/derived'
import { formatIsoDateOrNull } from '../../utils/dateFormat'
import { ErrorMiddlewareErrors } from '../../@types/express'
import type { OffenceSentenceFormInput } from '../../validation/OffenceSentenceFormData'
import formatFullName from '../../utils/presenterFormatters'
import pageRoutes from '../../routes/pageRoutes'

const buildDateRows = (
  content: OffenceSentencePageContent,
  sentenceEndDate: string | null,
  expectedReleaseDate: string | null,
): ReturnType<typeof ViewUtils.summaryListRow>[] => {
  if (expectedReleaseDate) {
    return [ViewUtils.summaryListRow(content.offenceSentenceCard.expectedReleaseDateLabel, expectedReleaseDate)]
  }

  if (sentenceEndDate) {
    return [ViewUtils.summaryListRow(content.offenceSentenceCard.sentenceEndDateLabel, sentenceEndDate)]
  }

  return []
}

const toSelection = (option: 'Yes' | 'No' | undefined | boolean | string, value: string): Selection => {
  switch (option) {
    case true:
    case 'Yes':
    case 'yes':
      return { selected: 'Yes', value }
    case false:
    case 'No':
    case 'no':
      return { selected: 'No' }
    default:
      return { selected: 'Unanswered' }
  }
}

const mergeSelections = (original: Selection, updated: Selection): Selection => {
  return updated.selected === 'Unanswered' ? original : updated
}

const buildRadios = (
  content: OffenceSentencePageContent,
  { hasLicenceConditionsOrZones, licenceConditionsOrZonesDetails }: OffenceSentenceDto,
  formData: Partial<OffenceSentenceFormInput>,
  messages: Record<string, GovukFrontendErrorMessage>,
): YesWithDetailOrNo => {
  const selection = toSelection(formData.hasLicenceConditionsOrZones, formData.licenceConditionsOrZonesDetails)
  const bffSelection = toSelection(hasLicenceConditionsOrZones, licenceConditionsOrZonesDetails)
  const value = mergeSelections(bffSelection, selection)

  return {
    details: {
      name: 'licenceConditionsOrZonesDetails',
      label: { text: content.licenceConditionsOrZonesDetailsLabel },
      spellcheck: true,
      rows: '5',
      errorMessage: messages.licenceConditionsOrZonesDetails,
      attributes: { 'data-testid': 'licence-conditions-or-zones-details' },
    },
    main: {
      name: 'hasLicenceConditionsOrZones',
      fieldset: {
        legend: {
          text: content.hasLicenceConditionsOrZonesLabel,
          classes: 'govuk-fieldset__legend--m',
        },
      },
      errorMessage: messages.hasLicenceConditionsOrZones,
      attributes: { 'data-testid': 'has-licence-conditions-or-zones' },
    },
    value,
  }
}

export default class OffenceSentencePresenter extends PresenterBase<OffenceSentencePageViewModel> {
  constructor(
    private readonly data: OffenceSentenceInfoBffResponseDto,
    private readonly validationErrors: ErrorMiddlewareErrors,
    private readonly formData: Partial<OffenceSentenceFormInput> = {},
    private readonly sentenceId?: string,
    private readonly canChangeSentence = false,
  ) {
    super()
  }

  buildViewModel(): OffenceSentencePageViewModel {
    const content = this.globalContent().referral.taskList.offenceSentence
    const offenceSentenceInfo = this.data.offenceSentenceInfo || {}
    const valueOrDefault = (value: string | null | undefined): string => value || content.notAvailableText
    const sentenceEndDate = formatIsoDateOrNull(offenceSentenceInfo.sentenceEndDate)
    const expectedReleaseDate = formatIsoDateOrNull(offenceSentenceInfo.expectedReleaseDate)
    const dateRows = buildDateRows(content, sentenceEndDate, expectedReleaseDate)
    const heading = formatFullName(this.data.firstName, this.data.lastName)

    return {
      pageTitle: content.pageTitle,
      heading,
      crnLabel: content.crnLabel,
      crn: valueOrDefault(this.data.crn),
      dateOfBirthLabel: content.dateOfBirthLabel,
      dateOfBirth: valueOrDefault(this.data.dateOfBirth),
      pageSubHeader: content.pageSubHeader,
      bodyText: content.bodyText,
      backLink: {
        href: this.canChangeSentence
          ? pageRoutes.draftReferral.selectSentence.url()
          : pageRoutes.draftReferral.serviceDays.url(),
      },
      submitHref: pageRoutes.draftReferral.offenceSentence.url(),
      sentenceId: this.sentenceId,
      canChangeSentence: this.canChangeSentence,
      button: {
        text: content.continueButton,
      },
      offenceSentenceCardHeading: content.offenceSentenceCard.heading,
      offenceSentenceSummary: ViewUtils.summaryList([
        ViewUtils.summaryListRow(content.offenceSentenceCard.offenceLabel, valueOrDefault(offenceSentenceInfo.offence)),
        ViewUtils.summaryListRow(
          content.offenceSentenceCard.offenceSubCategoryLabel,
          valueOrDefault(offenceSentenceInfo.offenceSubCategory),
        ),
        ViewUtils.summaryListRow(content.offenceSentenceCard.outcomeLabel, valueOrDefault(offenceSentenceInfo.outcome)),
        ...dateRows,
      ]),
      radios: buildRadios(content, offenceSentenceInfo, this.formData, this.validationErrors.messages),
    }
  }

  getTemplatePath(): string {
    return 'referral/offenceSentence'
  }
}

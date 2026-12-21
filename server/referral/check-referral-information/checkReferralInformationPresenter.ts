import {
  CheckDraftReferralDetailsDto,
  DraftAdditionalReferralInformationTableDataDto,
  DraftMainPOCDetailsTableDataDto,
} from '@community-support-api'
import { GovukFrontendSummaryList } from '@govuk-frontend'
import { format, differenceInYears, formatDate } from 'date-fns'
import PresenterBase from '../../presenter/presenterBase'
import formatFullName from '../../utils/presenterFormatters'
import ViewUtils, { escapeSpecialHtmlCharacters, govFrontendSummaryListRow } from '../../utils/viewUtils'
import { components } from '../../@types/communitySupportApi/imported'
import {
  CheckReferralInformationViewModel,
  EqualityMonitoringCard,
  PersonalDetailsCard,
  RiskInformationCard,
  AdditionalSupportNeedsCard,
  PersonsNeedsCard,
  ContactDetailsCard,
  AdditionalReferralInformationCard,
  ProbationPractitionerDetailsCard,
} from './checkReferralInformationViewModel'
import { booleanToTriState, showTriState, yesOrNo } from '../../utils/utils'
import pageRoutes from '../../routes/pageRoutes'

type IdentifierRow = {
  label: string
  value: string
}

const labelWithLastUpdated = (label: string, lastUpdatedLabel: string, lastUpdated: string): string =>
  `<b>${label}</b>\n<div class="govuk-hint govuk-!-font-size-16">${lastUpdatedLabel}: ${lastUpdated}</div>`

const getLatestUpdatedAt = (list: { updatedAt?: string }[], notAvailable: string): string => {
  try {
    return format(new Date(Math.max(...list.map(e => new Date(e.updatedAt)).map(Number))), 'd MMMM yyyy')
  } catch {
    return notAvailable
  }
}

const formatPersonalCircumstances = (
  list: components['schemas']['PersonalCircumstance'][],
  notAvailable: string,
): string => {
  const circumstanceOrder = ['Relationship', 'Employment', 'Dependents']

  return circumstanceOrder
    .map(description => {
      const matches = list.filter(circumstance => circumstance.description === description)
      if (matches.length === 0) return `<div>${ViewUtils.escape(description)}: ${notAvailable}</div>`

      const values = matches.map(m => (m.subDescription ? ViewUtils.escape(m.subDescription) : '')).filter(Boolean)

      if (values.length === 0) return `<div>${ViewUtils.escape(description)}: ${notAvailable}</div>`

      return `<div>${ViewUtils.escape(description)}: ${values.join(', ')}</div>`
    })
    .join('')
}

const formatDisabilities = (list: components['schemas']['Disability'][], notAvailable: string): string => {
  if (list && list.length > 0) return list.map(d => `<div>${ViewUtils.escape(d.description)}</div>`).join('')
  return notAvailable
}

const formatAddress = (
  addressData: {
    noFixedAbode?: boolean
    noFixedAbodeText?: string
    address?: string | null
    addressType?: string | null
    startDate?: string | null
    notes?: string | null
  },
  typeLabel: string,
  startDateLabel: string,
  notesLabel: string,
  notAvailable: string,
): string => {
  const address = addressData.noFixedAbode ? addressData.noFixedAbodeText : addressData.address
  return `<div>${escapeSpecialHtmlCharacters(address) || notAvailable}</div>
<br/>
<div class="govuk-summary-list__key">${typeLabel}</div>
<div>${escapeSpecialHtmlCharacters(addressData.addressType) || notAvailable}</div>
<br/>
<div class="govuk-summary-list__key">${startDateLabel}</div>
<div>${addressData.startDate || notAvailable}</div>
<br/>
<div class="govuk-summary-list__key">${notesLabel}</div>
<div>${escapeSpecialHtmlCharacters(addressData.notes) || notAvailable}</div>`
}

const resolveName = (name: { firstName: string; middleName?: string | null; lastName: string }): string =>
  formatFullName(name.firstName, name.lastName, name.middleName)

const formatDateOfBirth = (dateOfBirth: string, notAvailable: string): string => {
  if (!dateOfBirth) return notAvailable
  const dobDate = new Date(dateOfBirth)
  const age = differenceInYears(new Date(), dobDate)
  return `${format(dobDate, 'd MMM yyyy')} (${age} years old)`
}

const formatHomeOfficeInterest = (notes?: string): string => {
  if (notes) {
    return `<div>Yes</div><br/><div>${escapeSpecialHtmlCharacters(notes)}</div>`
  }
  return 'Yes'
}

const formatNeed = (need?: string): string => {
  if (need) {
    return `<div>Yes</div><br/><div>${escapeSpecialHtmlCharacters(need)}</div>`
  }
  return 'No'
}

const buildReferralDetailsSummary = (area: string): GovukFrontendSummaryList => ({
  card: {
    title: {
      text: 'Referral details',
    },
    attributes: { 'data-testid': 'referral-details' },
  },
  rows: [govFrontendSummaryListRow('Area the referral is being made to', area || '')],
})

export default class CheckReferralInformationPresenter extends PresenterBase<CheckReferralInformationViewModel> {
  constructor(private readonly draftReferralDetails: CheckDraftReferralDetailsDto) {
    super()
  }

  buildViewModel(): CheckReferralInformationViewModel {
    const content = this.globalContent().referral.checkReferralInformation
    return {
      pageTitle: content.pageTitle,
      pageHeader: resolveName(this.draftReferralDetails.personDetailsTableData.name),
      pageSubHeader: content.pageSubHeader,
      personalDetailsHeader: `About ${this.draftReferralDetails.personDetailsTableData.name.firstName}`,
      personalDetailsSummary: this.buildPersonalDetailsSummary(
        content.personalDetailsCard,
        content.notAvailable,
        content.lastUpdatedLabel,
      ),
      equalityMonitoringSummary: this.buildEqualityMonitoringSummary(
        content.equalityMonitoringCard,
        content.notAvailable,
      ),
      additionalInformationSummary: this.buildAdditionalInformationSummary(content.additionalInformationCard),
      contactDetailsSummary: this.buildContactDetailsSummary(
        content.contactDetailsCard,
        content.notAvailable,
        content.lastUpdatedLabel,
      ),
      riskInformationSummary: this.buildRiskInformationSummary(content.riskInformationCard, content.notAvailable),
      additionalSupportNeedsSummary: this.buildAdditionalSupportNeedsSummary(content.additionalSupportNeedsCard),
      personsNeedsSummary: this.buildPersonsNeedsSummary(content.personsNeedsCard),
      referralDetailsHeader: content.referralDetailsHeader,
      referralDetailsSummary: buildReferralDetailsSummary(this.draftReferralDetails.referralAreaTableData?.area || ''),
      referralContactDetailsHeader: content.referralContactDetailsHeader,
      additionalReferralInformationSummary: buildAdditionalReferralInformationSummary(
        this.draftReferralDetails.personDetailsTableData.name.firstName,
        this.draftReferralDetails.additionalReferralInformationTableData,
        content.additionalReferralInformationCard,
        content.notAvailable,
      ),
      probationPractitionersDetailsSummary: buildProbationPractitionersDetailsSummary(
        this.draftReferralDetails.mainPocDetailsTableData,
        content.probationPractitionerDetailsCard,
        content.notAvailable,
      ),
      backLink: { href: pageRoutes.draftReferral.taskList.url() },
      submitButton: { text: content.submitButtonText, classes: 'govuk-!-margin-top-6' },
      submitHref: pageRoutes.draftReferral.submitReferralInformation.url({ referralId: this.draftReferralDetails.id }),
    }
  }

  getTemplatePath(): string {
    return `referral/checkReferralInformation`
  }

  private buildPersonalDetailsSummary(
    cardContent: PersonalDetailsCard,
    notAvailable: string,
    lastUpdatedLabel: string,
  ): GovukFrontendSummaryList {
    const { personDetailsTableData } = this.draftReferralDetails
    let identifierRow: IdentifierRow | null = null
    if (personDetailsTableData.crn) {
      identifierRow = { label: cardContent.crnLabel, value: personDetailsTableData.crn }
    } else if (personDetailsTableData.prisonNumber) {
      identifierRow = { label: cardContent.prisonNumberLabel, value: personDetailsTableData.prisonNumber }
    }

    const rows = [
      govFrontendSummaryListRow(cardContent.nameLabel, resolveName(personDetailsTableData.name)),
      ...(identifierRow ? [govFrontendSummaryListRow(identifierRow.label, identifierRow.value)] : []),
      govFrontendSummaryListRow(cardContent.locationLabel, notAvailable),
      govFrontendSummaryListRow(
        cardContent.dobLabel,
        formatDateOfBirth(personDetailsTableData.dateOfBirth, notAvailable),
      ),
      govFrontendSummaryListRow(cardContent.languageLabel, personDetailsTableData.preferredLanguage || notAvailable),
      govFrontendSummaryListRow(
        {
          html: labelWithLastUpdated(
            cardContent.currentCircumstancesLabel,
            lastUpdatedLabel,
            getLatestUpdatedAt(personDetailsTableData.personalCircumstances, notAvailable),
          ),
        },
        { html: formatPersonalCircumstances(personDetailsTableData.personalCircumstances, notAvailable) },
      ),
      govFrontendSummaryListRow(
        {
          html: labelWithLastUpdated(
            cardContent.disabilitiesLabel,
            lastUpdatedLabel,
            getLatestUpdatedAt(personDetailsTableData.disabilities, notAvailable),
          ),
        },
        { html: formatDisabilities(personDetailsTableData.disabilities, notAvailable) },
      ),
    ]
    return {
      card: {
        title: {
          text: cardContent.heading,
        },
        attributes: { 'data-testid': 'personal-details' },
      },
      rows,
    }
  }

  private buildRiskInformationSummary(
    cardContent: RiskInformationCard,
    notAvailable: string,
  ): GovukFrontendSummaryList {
    const data = this.draftReferralDetails.riskInformationDetailsTableData || {}

    const rows = [
      govFrontendSummaryListRow(cardContent.whoIsAtRiskLabel, data.whoIsAtRisk || notAvailable),
      govFrontendSummaryListRow(cardContent.riskNatureLabel, data.natureOfRisk || notAvailable),
      govFrontendSummaryListRow(cardContent.riskCircumstancesLabel, data.riskImminence || notAvailable),
      govFrontendSummaryListRow(cardContent.riskOfSelfHarmLabel, data.riskOfSelfHarm || notAvailable),
      govFrontendSummaryListRow(cardContent.riskOfSuicideLabel, data.riskOfSuicide || notAvailable),
      govFrontendSummaryListRow(
        cardContent.concernsCopingInApprovedPremisesLabel,
        data.riskToSelfHostelSetting || notAvailable,
      ),
      govFrontendSummaryListRow(cardContent.concernsVulnerabilityLabel, data.riskToSelfVulnerability || notAvailable),
      govFrontendSummaryListRow(
        cardContent.additionalInformationLabel,
        data.additionalInformation || cardContent.noAdditionalInformationText,
      ),
    ]

    return {
      card: {
        title: {
          text: cardContent.heading,
        },
        attributes: { 'data-testid': 'risk-information' },
      },
      rows,
    }
  }

  private buildEqualityMonitoringSummary(
    cardContent: EqualityMonitoringCard,
    notAvailable: string,
  ): GovukFrontendSummaryList {
    const equality = this.draftReferralDetails.equalityDetailsTableData

    const rows = [
      govFrontendSummaryListRow(cardContent.nationalityLabel, equality.nationality || notAvailable),
      govFrontendSummaryListRow(cardContent.ethnicityLabel, equality.ethnicity || notAvailable),
      govFrontendSummaryListRow(cardContent.religionOrBeliefLabel, equality.religionOrBelief || notAvailable),
      govFrontendSummaryListRow(cardContent.sexLabel, equality.sex || notAvailable),
    ]

    return {
      card: {
        title: {
          text: cardContent.heading,
        },
        attributes: { 'data-testid': 'equality-monitoring' },
      },
      rows,
    }
  }

  private buildContactDetailsSummary(
    cardContent: ContactDetailsCard,
    notAvailable: string,
    lastUpdatedLabel: string,
  ): GovukFrontendSummaryList {
    const data = this.draftReferralDetails.contactDetailsTableData

    const formattedAddress = formatAddress(
      {
        noFixedAbode: data.noFixedAddress,
        noFixedAbodeText: cardContent.noFixedAbode,
        address: data.address,
        addressType: data.addressType,
        startDate: data.addressStartDate,
        notes: data.addressNotes,
      },
      cardContent.addressTypeLabel,
      cardContent.addressStartDateLabel,
      cardContent.addressNotesLabel,
      notAvailable,
    )
    const addressLabel = data.inCustody ? cardContent.lastKnownAddressLabel : cardContent.mainAddressLabel
    const rows = [
      govFrontendSummaryListRow(cardContent.phoneNumberLabel, data.phoneNumber || notAvailable),
      govFrontendSummaryListRow(cardContent.mobileNumberLabel, data.mobileNumber || notAvailable),
      govFrontendSummaryListRow(cardContent.emailAddressLabel, data.email || notAvailable),
      govFrontendSummaryListRow(
        { html: labelWithLastUpdated(addressLabel, lastUpdatedLabel, data.addressUpdatedAt || notAvailable) },
        { html: formattedAddress },
      ),
    ]

    return {
      card: {
        title: {
          text: cardContent.heading,
        },
        attributes: { 'data-testid': 'contact-details' },
      },
      rows,
    }
  }

  private buildAdditionalInformationSummary(cardContent: {
    heading?: string
    homeOfficeInterestLabel: string
    opdPathwayLabel: string
  }): GovukFrontendSummaryList {
    const data = this.draftReferralDetails.additionalInformationDetailsTableData

    const rows = [
      data.ofHomeOfficeInterest
        ? govFrontendSummaryListRow(cardContent.homeOfficeInterestLabel, {
            html: formatHomeOfficeInterest(data.homeOfficeInterestNotes),
          })
        : null,
      data.offenderPersonalityDisorderPathway
        ? govFrontendSummaryListRow(cardContent.opdPathwayLabel, data.offenderPersonalityDisorderPathway)
        : null,
    ].filter(row => row !== null)
    return {
      card: {
        title: {
          text: cardContent.heading,
        },
        attributes: { 'data-testid': 'additional-information' },
      },
      rows,
    }
  }

  private buildAdditionalSupportNeedsSummary(cardContent: AdditionalSupportNeedsCard): GovukFrontendSummaryList {
    const data = this.draftReferralDetails.additionalSupportNeedsDetailsTableData
    const { firstName } = this.draftReferralDetails.personDetailsTableData.name

    const rows = [
      govFrontendSummaryListRow(cardContent.physicalHealthLabel, {
        html: formatNeed(data.physicalHealth),
      }),
      govFrontendSummaryListRow(cardContent.mentalOrEmotionalHealthLabel, {
        html: formatNeed(data.mentalOrEmotionalHealth),
      }),
      govFrontendSummaryListRow(cardContent.neurodiversityLabel, {
        html: formatNeed(data.neurodiversity),
      }),
      govFrontendSummaryListRow(cardContent.locationAndTravelLabel, {
        html: formatNeed(data.locationAndTravel),
      }),
      govFrontendSummaryListRow(cardContent.caringResponsibilitiesLabel, {
        html: formatNeed(data.caringResponsibilities),
      }),
      govFrontendSummaryListRow(cardContent.employmentResponsibilitiesLabel, {
        html: formatNeed(data.employmentResponsibilities),
      }),
      govFrontendSummaryListRow(cardContent.diversityLabel, { html: formatNeed(data.diversity) }),
      govFrontendSummaryListRow(cardContent.anyOtherNeedsLabel, {
        html: formatNeed(data.anyOtherNeeds),
      }),
      govFrontendSummaryListRow(
        {
          html: `<div>${cardContent.interpreterLabel.replace('{{ firstName }}', escapeSpecialHtmlCharacters(firstName))}</div><br/><div>${cardContent.interpreterLanguageLabel.replace('{{ firstName }}', escapeSpecialHtmlCharacters(firstName))}</div>`,
        },
        { html: formatNeed(data.interpreterLanguage) },
      ),
    ]

    return {
      card: {
        title: {
          text: cardContent.heading,
        },
        attributes: { 'data-testid': 'additional-support-needs' },
      },
      rows,
    }
  }

  private buildPersonsNeedsSummary(cardContent: PersonsNeedsCard): GovukFrontendSummaryList {
    const data = this.draftReferralDetails.personNeedsDetailsTableData || {}

    const rows = [
      govFrontendSummaryListRow(cardContent.accommodationLabel, { html: formatNeed(data.accommodationDetails) }),
      govFrontendSummaryListRow(cardContent.employmentAndEducationLabel, {
        html: formatNeed(data.employmentAndEducation),
      }),
      govFrontendSummaryListRow(cardContent.financesLabel, { html: formatNeed(data.financialDetails) }),
      govFrontendSummaryListRow(cardContent.personalRelationshipsAndCommunityLabel, {
        html: formatNeed(data.personalRelationshipsCommunityDetails),
      }),
      govFrontendSummaryListRow(cardContent.drugUseLabel, { html: formatNeed(data.drugUseDetails) }),
      govFrontendSummaryListRow(cardContent.alcoholUseLabel, { html: formatNeed(data.alcoholUseDetails) }),
      govFrontendSummaryListRow(cardContent.healthAndWellbeingLabel, { html: formatNeed(data.healthWellbeingDetails) }),
      govFrontendSummaryListRow(cardContent.thinkingBehaviourAndAttitudesLabel, {
        html: formatNeed(data.thinkingBehavioursAttitudeDetails),
      }),
    ]

    return {
      card: {
        title: {
          text: cardContent.heading,
        },
        attributes: { 'data-testid': 'persons-needs' },
      },
      rows,
    }
  }
}

const buildAdditionalReferralInformationSummary = (
  name: string,
  data: DraftAdditionalReferralInformationTableDataDto,
  card: AdditionalReferralInformationCard,
  unknownValue: string,
): GovukFrontendSummaryList => ({
  card: {
    title: {
      text: card.heading,
    },
    attributes: { 'data-testid': 'additional-referral-information' },
  },
  rows: [
    govFrontendSummaryListRow(
      card.completedBy,
      data.serviceCompletionDate ? formatDate(data.serviceCompletionDate, 'dd/LL/uuuu') : unknownValue,
    ),
    govFrontendSummaryListRow(card.reason, data.serviceCompletionDateReason || unknownValue),
    govFrontendSummaryListRow(card.days, data.serviceDays?.toString() || unknownValue),
    govFrontendSummaryListRow(card.offence, data.offence || unknownValue),
    govFrontendSummaryListRow(card.offenceSubCatagory, data.offenceSubCategory || unknownValue),
    govFrontendSummaryListRow(card.outcome, data.outcome || unknownValue),
    govFrontendSummaryListRow(
      card.endDate,
      data.sentenceEndDate ? formatDate(data.sentenceEndDate, 'd LLLL uuuu') : unknownValue,
    ),
    govFrontendSummaryListRow(
      card.conditions,
      data.licenceConditions
        ? {
            html: formatNeed(data.licenceConditions),
          }
        : unknownValue,
    ),
    govFrontendSummaryListRow(
      card.anythingElse.replace('{{ name }}', name),
      data.anythingElse ? { html: formatNeed(data.anythingElse) } : unknownValue,
    ),
  ],
})

const buildProbationPractitionersDetailsSummary = (
  data: DraftMainPOCDetailsTableDataDto,
  card: ProbationPractitionerDetailsCard,
  unknownValue: string,
): GovukFrontendSummaryList => {
  const isInformionCorrectValue = showTriState(booleanToTriState(data.areTheseDetailsCorrect), {
    ...yesOrNo,
    nullValue: unknownValue,
  })
  const isInformionCorrectRow = data.areTheseDetailsCorrect
    ? [govFrontendSummaryListRow(card.correct, isInformionCorrectValue)]
    : []
  const phoneNumberRow = data.areTheseDetailsCorrect
    ? []
    : [govFrontendSummaryListRow(card.phone, data.phoneNumber || unknownValue)]
  const rows = isInformionCorrectRow
    .concat([
      govFrontendSummaryListRow(card.name, data.name || unknownValue),
      govFrontendSummaryListRow(card.role, data.jobRole?.toString() || unknownValue),
      govFrontendSummaryListRow(card.email, data.email || unknownValue),
    ])
    .concat(phoneNumberRow)
    .concat([
      govFrontendSummaryListRow(card.pdu, data.pdu || unknownValue),
      govFrontendSummaryListRow(card.office, data.office || unknownValue),
      govFrontendSummaryListRow(card.teamPhone, data.teamPhoneNumber || unknownValue),
    ])
  return {
    card: {
      title: {
        text: data.areTheseDetailsCorrect ? card.headingProbationPractitioner : card.headingMainPointOfContact,
      },
      attributes: { 'data-testid': 'probation-practitioner-details' },
    },
    rows,
  }
}

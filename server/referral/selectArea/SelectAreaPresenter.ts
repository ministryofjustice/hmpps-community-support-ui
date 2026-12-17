import { CommunitySupportServicesProvider, Person } from '@community-support-api'
import {
  GovukFrontendBackLink,
  GovukFrontendButton,
  GovukFrontendRadios,
  GovukFrontendRadiosItem,
} from '@govuk-frontend'
import PresenterBase from '../../presenter/presenterBase'
import { ErrorMiddlewareErrors } from '../../@types/express'
import { SelectAreaContent, SelectAreaViewModel } from './SelectAreaViewModel'
import formatFullName from '../../utils/presenterFormatters'
import pageRoutes from '../../routes/pageRoutes'

export default class SelectAreaPresenter extends PresenterBase<SelectAreaViewModel> {
  buildViewModel() {
    const content = this.globalContent().referral.taskList.selectAnAreaForReferral
    return {
      pageTitle: content.pageTitle,
      heading: content.heading.replace(
        '{{ personName }}',
        formatFullName(this.personalDetails.firstName, this.personalDetails.lastName),
      ),
      pageCaption: content.pageCaption
        .replace('{{ CRN }}', this.personalDetails.personIdentifier)
        .replace('{{ DOB }}', this.personalDetails.dateOfBirth),
      radioArgs: this.buildRadios(content),
      backLinkArgs: this.generateBackLink(content),
      buttonArgs: this.generateButton(content),
    }
  }

  getTemplatePath(): string {
    return 'referral/selectArea'
  }

  constructor(
    private readonly personalDetails: Person,
    private readonly locations: CommunitySupportServicesProvider,
    private readonly validationErrors?: ErrorMiddlewareErrors,
    private readonly selectedProviderId?: string,
  ) {
    super()
  }

  generateBackLink(content: SelectAreaContent): GovukFrontendBackLink {
    return {
      text: content.backLinkText,
      href: pageRoutes.draftReferral.taskList.url(),
    }
  }

  generateButton(content: SelectAreaContent): GovukFrontendButton {
    return { text: content.buttonText, preventDoubleClick: true }
  }

  generateRadioItems() {
    const radioItems: GovukFrontendRadiosItem[] = []
    Object.entries(this.locations.communitySupportServices).forEach(([region, areas]) => {
      radioItems.push({
        divider: region,
        value: '',
      })
      areas.forEach(area => {
        radioItems.push({
          value: `${area.id}`,
          text: `${area.area}`,
          hint: {
            text: `${area.pdus.join(', ')}`,
          },
        })
      })
    })
    return radioItems
  }

  buildRadios(content: SelectAreaContent): GovukFrontendRadios {
    return {
      name: 'selectArea',
      fieldset: {
        legend: {
          text: content.areaLabel,
          isPageHeading: false,
          classes: 'govuk-fieldset__legend--l',
        },
      },
      items: this.generateRadioItems(),
      value: this.selectedProviderId ?? null,
      classes: 'area-radio',
      errorMessage: this.validationErrors?.messages.selectArea ?? null,
    }
  }
}

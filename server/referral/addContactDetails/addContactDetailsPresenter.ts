import {
  GovukFrontendBackLink,
  GovukFrontendButton,
  GovukFrontendInput,
  GovukFrontendSelect,
  GovukFrontendSelectItem,
} from '@govuk-frontend'
import { PDU, Person, type ProbationOffice } from '@community-support-api'
import PresenterBase from '../../presenter/presenterBase'
import { AddContactDetailsContent, AddContactDetailsViewModel } from './addContactDetailsViewModel'
import { ErrorMiddlewareErrors } from '../../@types/express'
import pageRoutes from '../../routes/pageRoutes'

export default class AddContactDetailsPresenter extends PresenterBase<AddContactDetailsViewModel> {
  buildViewModel() {
    const content = this.globalContent().referral.new.addContactDetails
    return {
      pageTitle: content.pageTitle,
      heading: content.heading.replace(
        '{{ personName }}',
        `${this.personalDetails.firstName} ${this.personalDetails.lastName}`,
      ),
      pageCaption: content.pageCaption
        .replace('{{ CRN }}', this.personalDetails.personIdentifier)
        .replace('{{ DOB }}', this.personalDetails.dateOfBirth),
      backLinkArgs: this.generateBackLink(content),
      buttonArgs: this.generateButton(content),
      subHeading: content.subHeading,
      nameInputArgs: this.generateInputArgs(content.nameInputLabel, 'name'),
      emailInputArgs: this.generateInputArgs(content.emailAddressInputLabel, 'emailAddress'),
      jobRoleInputArgs: this.generateInputArgs(content.jobRoleInputLabel, 'jobRole'),
      phoneNumberInputArgs: this.generateInputArgs(content.phoneNumberInputLabel, 'phoneNumber'),
      pduSelectArgs: this.generateSelectArgs(content.pduInputLabel, content.hintText, 'pdu', this.generatePDUOptions()),
      probationOfficeSelectArgs: this.generateSelectArgs(
        content.probationOfficeInputLabel,
        content.hintText,
        'probationOffice',
        this.generateProbationOfficeOptions(),
      ),
      teamPhoneNumberInputArgs: this.generateInputArgs(content.teamPhoneNumberInputLabel, 'teamPhoneNumber'),
      insetText: content.insetText,
    }
  }

  getTemplatePath(): string {
    return 'referral/addContactDetails'
  }

  constructor(
    private readonly personalDetails: Person,
    private readonly probationOffices: ProbationOffice[],
    private readonly pdus: PDU[],
    readonly isFromPP: boolean | null = false,
    private readonly validationErrors?: ErrorMiddlewareErrors,
    private readonly userInputData?: Record<string, string>,
  ) {
    super()
  }

  generateBackLink(content: AddContactDetailsContent): GovukFrontendBackLink {
    return {
      text: content.backLinkText,
      href: this.isFromPP
        ? pageRoutes.draftReferral.checkProbationPractitionerDetails.url()
        : pageRoutes.draftReferral.taskList.url(),
    }
  }

  generateButton(content: AddContactDetailsContent): GovukFrontendButton {
    return { text: content.buttonText, preventDoubleClick: true }
  }

  generateProbationOfficeOptions(): GovukFrontendSelectItem[] {
    return [
      { text: '', value: '' },
      ...this.probationOffices.map(office => ({
        text: office.name,
        value: JSON.stringify({ id: office.probationOfficeId, name: office.name }),
      })),
    ]
  }

  generatePDUOptions(): GovukFrontendSelectItem[] {
    return [
      { text: '', value: '' },
      ...this.pdus.map(pdu => ({
        text: pdu.name,
        value: JSON.stringify({ id: pdu.id, name: pdu.name }),
      })),
    ]
  }

  generateInputArgs(labelText: string, id: string): GovukFrontendInput {
    return {
      label: {
        text: labelText,
        classes: 'govuk-label--m ',
        isPageHeading: false,
      },
      id,
      name: id,
      classes: 'govuk-input--width-20',
      errorMessage: this.validationErrors?.messages[id] ?? null,
      value: this.userInputData?.[id] ?? '',
    }
  }

  generateSelectArgs(
    labelText: string,
    hintText: string,
    id: string,
    items: GovukFrontendSelectItem[],
  ): GovukFrontendSelect {
    return {
      id,
      name: id,
      label: {
        text: labelText,
        classes: 'govuk-label--m govuk-!-margin-bottom-0',
        isPageHeading: false,
      },
      hint: { text: hintText },
      items,
      errorMessage: this.validationErrors?.messages[id] ?? null,
      value: this.userInputData?.[id] ?? '',
    }
  }
}

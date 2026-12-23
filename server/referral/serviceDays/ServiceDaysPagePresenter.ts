import { ServiceDaysPageDto } from '@community-support-api'
import PresenterBase from '../../presenter/presenterBase'
import { ServiceDaysPageViewModel } from './ServiceDaysPageModel'
import { ErrorMiddlewareErrors } from '../../@types/express'
import pageRoutes from '../../routes/pageRoutes'

export default class ServiceDaysPagePresenter extends PresenterBase<ServiceDaysPageViewModel> {
  constructor(
    private readonly data: ServiceDaysPageDto,
    private readonly validationErrors: ErrorMiddlewareErrors,
    private readonly formData?: { serviceDays?: string },
  ) {
    super()
  }

  getTemplatePath(): string {
    return 'referral/service-days'
  }

  buildViewModel(): ServiceDaysPageViewModel {
    const content = this.globalContent().referral.taskList.serviceDays
    const serviceDays = this.formData?.serviceDays ?? this.data.service_days

    return {
      pageTitle: content.pageTitle,
      pageHeader: content.pageHeader,
      bodyText1: content.bodyText1,
      backLink: {
        href: pageRoutes.draftReferral.serviceEndDate.url(),
      },
      button: {
        text: content.continueButton,
      },
      input: {
        id: 'serviceDays',
        name: 'serviceDays',
        type: 'text',
        classes: 'govuk-input--width-2',
        value: serviceDays ? serviceDays.toString() : '',
        label: {
          text: content.bodyText2,
        },
        errorMessage: this.validationErrors.messages.serviceDays ?? null,
        attributes: {
          'data-testid': 'service-days-input',
        },
      },
    }
  }
}

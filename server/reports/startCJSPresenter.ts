import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'
import { StartCJSContent, StartCJSViewModel } from './startCJSViewModel'

export default class StartCJSPresenter extends ReferralLayoutPresenter<StartCJSViewModel> {
  constructor(
    caseReference: string,
    private readonly firstName: string,
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
  }

  getTemplatePath(): string {
    return 'referral/reports/cjsStart'
  }

  buildViewModel(): StartCJSViewModel {
    const content: StartCJSContent = this.globalContent().referral.id.report.add['justice-capital-survey']
    return {
      pageTitle: content.pageTitle,
      navBar: this.getMojSubNavigationArgs(),
      title: content.title,
      introduction: content.introduction.replace('{{ name }}', this.firstName),
      whatHappensNext: {
        heading: content.whatHappensNext.heading,
        description: content.whatHappensNext.description,
        items: content.whatHappensNext.items,
      },
      button: {
        text: content.buttonText,
        href: '#',
        isStartButton: true,
      },
    }
  }
}

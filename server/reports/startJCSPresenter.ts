import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referral/referralLayout/referralLayoutPresenter'
import { StartJCSContent, StartJCSViewModel } from './startJCSViewModel'

export default class StartJCSPresenter extends ReferralLayoutPresenter<StartJCSViewModel> {
  constructor(
    private readonly caseReference: string,
    private readonly firstName: string,
    private readonly notice?: string,
  ) {
    super(ReferralNavigationValues.reportsTab, caseReference)
  }

  getTemplatePath(): string {
    return 'referral/reports/jcsStart'
  }

  buildViewModel(): StartJCSViewModel {
    const content: StartJCSContent = this.globalContent().referral.id.report.add['justice-capital-survey']
    return {
      pageTitle: content.pageTitle,
      notice: this.notice,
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
        href: content.links.start
          .replace('{{ caseReference }}', this.caseReference)
          .replace('{{ survey }}', 'jcs')
          .replace('{{ group }}', '1'),
        isStartButton: true,
      },
    }
  }
}

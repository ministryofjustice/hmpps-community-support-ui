import { MojSubNavigation } from '@moj-frontend'
import PresenterBase from '../../presenter/presenterBase'
import { ViewSessionSideNavContent } from './sessionViewModel'

export enum ViewSessionNavigationValues {
  sessionDetails = 'sessionDetails',
  feedback = 'feedback',
}

export default abstract class ViewSessionLayoutPresenter<ViewModel> extends PresenterBase<ViewModel> {
  protected constructor(
    readonly activeTab: ViewSessionNavigationValues,
    readonly sessionId: string,
    readonly caseId: string,
    readonly feedbackId?: string,
  ) {
    super()
  }

  getSubNavArgs(content: ViewSessionSideNavContent): MojSubNavigation {
    return {
      label: content.sideNavigationLabel,
      items: [
        {
          href: content.sessionDetailsSideTabHref
            .replace('{{ sessionId }}', this.sessionId)
            .replace('{{ caseId }}', this.caseId),
          text: content.sessionDetailsSideTabText,
          active: this.activeTab === ViewSessionNavigationValues.sessionDetails,
        },
        ...(this.feedbackId
          ? [
              {
                href: content.feedbackSideTabHref
                  .replace('{{ feedbackId }}', this.feedbackId)
                  .replace('{{ caseId }}', this.caseId),
                text: content.feedbackSideTabText,
                active: this.activeTab === ViewSessionNavigationValues.feedback,
              },
            ]
          : []),
      ],
    }
  }
}

import { MojSubNavigation } from '@moj-frontend'
import PresenterBase from '../../presenter/presenterBase'
import { ViewSessionSideNavContent } from './sessionViewModel'
import pageRoutes from '../../routes/pageRoutes'

export enum ViewSessionNavigationValues {
  sessionDetails = 'sessionDetails',
  feedback = 'feedback',
}

export type ViewSessionReturnTo = 'appointments'

export const RETURN_TO_QUERY_PARAM = 'from'

export const parseViewSessionReturnTo = (value: unknown): ViewSessionReturnTo | undefined =>
  value === 'appointments' ? 'appointments' : undefined

export default abstract class ViewSessionLayoutPresenter<ViewModel> extends PresenterBase<ViewModel> {
  protected constructor(
    readonly activeTab: ViewSessionNavigationValues,
    readonly sessionId: string,
    readonly caseId: string,
    readonly feedbackId?: string,
    readonly returnTo?: ViewSessionReturnTo,
  ) {
    super()
  }

  getBackLinkHref(progressBackLink: string): string {
    return this.returnTo === 'appointments'
      ? pageRoutes.referral.appointments.pattern.replace(':caseReference', encodeURIComponent(this.caseId))
      : progressBackLink.replace('{{ id }}', this.caseId)
  }

  withReturnTo(href: string): string {
    return this.returnTo ? `${href}?${RETURN_TO_QUERY_PARAM}=${this.returnTo}` : href
  }

  getSubNavArgs(content: ViewSessionSideNavContent): MojSubNavigation {
    return {
      label: content.sideNavigationLabel,
      items: [
        {
          href: this.withReturnTo(
            content.sessionDetailsSideTabHref
              .replace('{{ sessionId }}', this.sessionId)
              .replace('{{ caseId }}', this.caseId),
          ),
          text: content.sessionDetailsSideTabText,
          active: this.activeTab === ViewSessionNavigationValues.sessionDetails,
        },
        ...(this.feedbackId
          ? [
              {
                href: this.withReturnTo(
                  content.feedbackSideTabHref
                    .replace('{{ feedbackId }}', this.feedbackId)
                    .replace('{{ caseId }}', this.caseId),
                ),
                text: content.feedbackSideTabText,
                active: this.activeTab === ViewSessionNavigationValues.feedback,
              },
            ]
          : []),
      ],
    }
  }
}

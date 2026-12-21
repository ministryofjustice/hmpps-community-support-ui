import { MojSubNavigation } from '@moj-frontend'
import PresenterBase from '../../presenter/presenterBase'
import { ReferralLayoutContent } from './referralLayoutViewModel'
import { globalContent } from '../../../assets/content/GlobalContent'
import pageRoutes from '../../routes/pageRoutes'
import buildPageUrlAllowingMissingParams from '../buildPageUrlAllowingMissingParams'

export enum ReferralNavigationValues {
  caseDetailsTab = 'caseDetails',
  progressTab = 'progress',
  actionPlanTab = 'actionPlan',
  appointmentsTab = 'appointments',
  notesTab = 'notes',
  reportsTab = 'reports',
  changeLogTab = 'changeLog',
}

export default abstract class ReferralLayoutPresenter<ViewModel> extends PresenterBase<ViewModel> {
  protected constructor(
    readonly activePage: ReferralNavigationValues,
    readonly referralId: string,
  ) {
    super()
  }

  getMojSubNavigationArgs(
    content: ReferralLayoutContent = globalContent.referral.id.page,
    isAssigned = true,
  ): MojSubNavigation {
    const useDefaultRoutes = content.subNavItems === globalContent.referral.id.page.subNavItems
    return {
      label: content.subNavigationLabel,
      items: content.subNavItems
        .filter(item => isAssigned || ['caseDetails', 'changeLog'].includes(item.id))
        .map(item => ({
          href: this.navigationHref(item, useDefaultRoutes),
          text: item.text,
          active: item.id === this.activePage,
        })),
    }
  }

  private navigationHref(item: ReferralLayoutContent['subNavItems'][number], useDefaultRoutes: boolean): string {
    const customHref = () => item.href.replace('{{ id }}', () => this.referralId)
    const routes: Record<string, { pattern: string; url: () => string }> = {
      caseDetails: {
        pattern: pageRoutes.referral.details.pattern,
        url: () => buildPageUrlAllowingMissingParams(pageRoutes.referral.details, { id: this.referralId }),
      },
      progress: {
        pattern: pageRoutes.referral.progress.pattern,
        url: () => buildPageUrlAllowingMissingParams(pageRoutes.referral.progress, { caseReference: this.referralId }),
      },
      actionPlan: {
        pattern: pageRoutes.actionPlan.show.pattern,
        url: () => buildPageUrlAllowingMissingParams(pageRoutes.actionPlan.show, { id: this.referralId }),
      },
      appointments: {
        pattern: pageRoutes.referral.appointments.pattern,
        url: () =>
          buildPageUrlAllowingMissingParams(pageRoutes.referral.appointments, { caseReference: this.referralId }),
      },
      notes: {
        pattern: pageRoutes.notes.list.pattern,
        url: () => buildPageUrlAllowingMissingParams(pageRoutes.notes.list, { caseReference: this.referralId }),
      },
      reports: {
        pattern: pageRoutes.reports.landing.pattern,
        url: () => buildPageUrlAllowingMissingParams(pageRoutes.reports.landing, { caseReference: this.referralId }),
      },
    }
    const route = routes[item.id]
    const defaultTemplate = route?.pattern.replace(/:[^/]+/g, '{{ id }}')
    return route && (useDefaultRoutes || item.href === defaultTemplate) ? route.url() : customHref()
  }
}

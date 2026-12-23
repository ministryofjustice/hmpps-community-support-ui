import { GlobalContent } from '../../../assets/content/GlobalContent'

export type ViewSessionSideNavContent = Pick<
  GlobalContent['icsFeedback']['id']['session']['layout'],
  | 'sideNavigationLabel'
  | 'sessionDetailsSideTabText'
  | 'sessionDetailsSideTabHref'
  | 'feedbackSideTabText'
  | 'feedbackSideTabHref'
>

export type ViewSession = GlobalContent['icsFeedback']['id']['session']['layout']

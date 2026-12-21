import { GovukFrontendButton } from '@govuk-frontend'
import { MojSubNavigation } from '@moj-frontend'
import { GlobalContent } from '../../assets/content/GlobalContent'

export type StartJCSContent = GlobalContent['referral']['id']['report']['add']['justice-capital-survey']

export interface StartJCSViewModel {
  notice?: string
  pageTitle: string
  navBar: MojSubNavigation
  title: string
  introduction: string
  whatHappensNext: {
    heading: string
    description: string
    items: string[]
  }
  button: GovukFrontendButton
}

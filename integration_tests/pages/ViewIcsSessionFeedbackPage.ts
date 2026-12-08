import { expect, Locator, Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class ViewIcsSessionFeedbackPage extends AbstractPage {
  readonly header: Locator

  readonly backLink: Locator

  readonly sessionFeedbackSummary: Locator

  static url(caseRefId: string, icsFeedbackId: string): string {
    return `/ics-feedback/${caseRefId}/session/${icsFeedbackId}`
  }

  private constructor(page: Page) {
    super(page)

    this.header = page.locator('h1', { hasText: 'View session feedback' })
    this.backLink = page.getByRole('link', { name: 'Back', exact: true })
    this.sessionFeedbackSummary = page.getByRole('heading', { name: 'Session feedback' })
  }

  static async verifyOnPage(page: Page): Promise<ViewIcsSessionFeedbackPage> {
    const pageObject = new ViewIcsSessionFeedbackPage(page)

    await expect(pageObject.header).toBeVisible()
    await expect(pageObject.backLink).toBeVisible()

    return pageObject
  }
}

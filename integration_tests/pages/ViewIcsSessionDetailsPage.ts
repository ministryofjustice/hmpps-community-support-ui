import { expect, Locator, Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class ViewIcsSessionDetailsPage extends AbstractPage {
  readonly header: Locator

  readonly appointmentDetailsSummary: Locator

  static url(caseRefId: string, icsFeedbackId: string): string {
    return `/ics-feedback/${caseRefId}/session/${icsFeedbackId}/details`
  }

  private constructor(page: Page) {
    super(page)

    this.header = page.locator('h1', { hasText: 'Session details' })
    this.appointmentDetailsSummary = page.locator('.govuk-summary-card', {
      has: page.getByRole('heading', { name: 'Appointment details' }),
    })
  }

  static async verifyOnPage(page: Page): Promise<ViewIcsSessionDetailsPage> {
    const pageObject = new ViewIcsSessionDetailsPage(page)

    await expect(pageObject.header).toBeVisible()

    return pageObject
  }
}

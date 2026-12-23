import { expect, Page } from '@playwright/test'
import AbstractPage from './abstractPage'
import pageRoutes from '../../server/routes/pageRoutes'

export default class DttCheckYourAnswersPage extends AbstractPage {
  static url(caseReference: string) {
    return pageRoutes.reports.checkYourAnswers.url({ caseReference })
  }

  constructor(private readonly browserPage: Page) {
    super(browserPage)
  }

  async verifyOnPage() {
    await expect(this.browserPage.getByRole('heading', { name: 'Check your answers', exact: true })).toBeVisible()
    await expect(this.browserPage.locator('.govuk-summary-card')).toHaveCount(2)
  }

  summaryValue(label: string) {
    return this.browserPage
      .locator('.govuk-summary-list__row', { hasText: label })
      .locator('.govuk-summary-list__value')
  }

  async change(section: string) {
    await this.browserPage.getByRole('link', { name: `Change (${section})`, exact: true }).click()
  }

  async submit() {
    await this.browserPage.getByRole('button', { name: 'Submit answers', exact: true }).click()
  }
}

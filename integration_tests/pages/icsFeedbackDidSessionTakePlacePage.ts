import { expect, type Locator, type Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class IcsFeedbackDidSessionTakePlacePage extends AbstractPage {
  readonly header: Locator

  readonly questionHeading: Locator

  readonly sessionMethodSummary: Locator

  readonly errorHeader: Locator

  readonly didSessionTakePlaceAsPlannedYesRadio: Locator

  readonly didSessionTakePlaceAsPlannedNoRadio: Locator

  readonly continueButton: Locator

  static url(caseRefId: string) {
    return `/ics-feedback/${caseRefId}/did-session-take-place`
  }

  static sessionDetailsUrl(caseRefId: string) {
    return `/ics-feedback/${caseRefId}/session-details`
  }

  static howSessionTookPlaceUrl(caseRefId: string) {
    return `/ics-feedback/${caseRefId}/how-session-took-place`
  }

  private constructor(page: Page) {
    super(page)
    this.header = page.locator('h1')
    this.questionHeading = page.locator('h2.govuk-heading-m')
    this.sessionMethodSummary = page.locator('[data-testid="session-method-summary"]')
    this.errorHeader = page.locator('h2', { hasText: 'There is a problem' })
    this.didSessionTakePlaceAsPlannedYesRadio = page.locator(
      'input[type="radio"][name="didSessionTakePlaceAsPlanned"][value="yes"]',
    )
    this.didSessionTakePlaceAsPlannedNoRadio = page.locator(
      'input[type="radio"][name="didSessionTakePlaceAsPlanned"][value="no"]',
    )
    this.continueButton = page.locator('[data-qa="continue-button"]')
  }

  static async verifyOnPage(page: Page): Promise<IcsFeedbackDidSessionTakePlacePage> {
    const icsFeedbackPage = new IcsFeedbackDidSessionTakePlacePage(page)
    await expect(icsFeedbackPage.header).toBeVisible()
    await expect(icsFeedbackPage.didSessionTakePlaceAsPlannedYesRadio).toBeVisible()
    await expect(icsFeedbackPage.didSessionTakePlaceAsPlannedNoRadio).toBeVisible()
    await expect(icsFeedbackPage.continueButton).toBeVisible()
    return icsFeedbackPage
  }

  static async verifyFieldErrorOnPage(
    page: Page,
    fieldName: string,
    expectedErrorMessage: string,
  ): Promise<IcsFeedbackDidSessionTakePlacePage> {
    const icsFeedbackPage = new IcsFeedbackDidSessionTakePlacePage(page)
    await expect(icsFeedbackPage.header).toBeVisible()
    await expect(icsFeedbackPage.errorHeader).toBeVisible()
    const errorLink = page
      .locator(`[data-testid="error-messages"] a[href*="#${fieldName}"]`)
      .filter({ hasText: expectedErrorMessage })
    await expect(errorLink).toBeVisible()
    return icsFeedbackPage
  }
}

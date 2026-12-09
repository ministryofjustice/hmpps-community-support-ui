import { type Locator, type Page, expect } from '@playwright/test'
import AbstractPage from './abstractPage'

export interface ActivityFormData {
  date: string
  hour: string
  minute: string
  title: string
  details: string
}

export default class NotesNonContactActivityDetailsPage extends AbstractPage {
  static url(caseReference: string): string {
    return `/referral/${caseReference}/notes/non-contact-session-details`
  }

  private readonly dateInput: Locator

  private readonly hourInput: Locator

  private readonly minuteInput: Locator

  private readonly titleInput: Locator

  private readonly detailsInput: Locator

  private readonly backLink: Locator

  private readonly continue: Locator

  constructor(page: Page) {
    super(page)
    this.dateInput = page.getByRole('textbox', { name: 'When did this activity take' })
    this.hourInput = page.getByRole('textbox', { name: 'Hour' })
    this.minuteInput = page.getByRole('textbox', { name: 'Minute' })
    this.titleInput = page.getByRole('textbox', { name: 'Activity title' })
    this.detailsInput = page.getByRole('textbox', { name: 'Activity details' })

    this.backLink = page.getByRole('link', { name: 'Back', exact: true })
    this.continue = page.getByRole('button', { name: 'Continue' })
  }

  async verifyOnPage(): Promise<void> {
    await expect(this.dateInput).toBeVisible()
    await expect(this.hourInput).toBeVisible()
    await expect(this.minuteInput).toBeVisible()
    await expect(this.titleInput).toBeVisible()
    await expect(this.detailsInput).toBeVisible()
    await expect(this.continue).toBeVisible()
  }

  enterDate(date: string): Promise<void> {
    return this.dateInput.fill(date)
  }

  enterHour(hour: string): Promise<void> {
    return this.hourInput.fill(hour)
  }

  enterMinute(minute: string): Promise<void> {
    return this.minuteInput.fill(minute)
  }

  enterTitle(title: string): Promise<void> {
    return this.titleInput.fill(title)
  }

  enterDetails(details: string): Promise<void> {
    return this.detailsInput.fill(details)
  }

  clickBack(): Promise<void> {
    return this.backLink.click()
  }

  clickContinue(): Promise<void> {
    return this.continue.click()
  }

  async completeForm(data: ActivityFormData): Promise<void> {
    await this.enterDate(data.date)
    await this.enterHour(data.hour)
    await this.enterMinute(data.minute)
    await this.enterTitle(data.title)
    await this.enterDetails(data.details)
  }
}

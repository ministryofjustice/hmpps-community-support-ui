import { expect, type Locator, type Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class HowSessionTookPlacePage extends AbstractPage {
  readonly header: Locator

  readonly pageHeader: Locator

  readonly backLink: Locator

  readonly sessionTakePlaceFieldset: Locator

  readonly phoneCallRadio: Locator

  readonly phoneCallReasonInput: Locator

  readonly videoCallRadio: Locator

  readonly videoCallReasonInput: Locator

  readonly probationOfficeRadio: Locator

  readonly probationOfficeSelect: Locator

  readonly anotherAddressRadio: Locator

  readonly addressLine1Input: Locator

  readonly addressLine2Input: Locator

  readonly addressTownInput: Locator

  readonly addressCountyInput: Locator

  readonly addressPostcodeInput: Locator

  readonly continueButton: Locator

  static url(caseRefId: string) {
    return `/referral/${caseRefId}/appointment/how-session-took-place`
  }

  static icsFeedbackSessionDetailsUrl(caseRefId: string) {
    return `/ics-feedback/${caseRefId}/session-details`
  }

  private constructor(page: Page) {
    super(page)
    this.header = page.locator('h1')
    this.pageHeader = page.locator('h1')
    this.backLink = page.getByRole('link', { name: 'Back', exact: true })
    this.sessionTakePlaceFieldset = page.locator('[data-testid="sessionTakePlace-fieldset"]')
    this.phoneCallRadio = page.locator('input[type="radio"][name="sessionTakePlace"][value="ByPhone"]')
    this.phoneCallReasonInput = page.locator('input[type="text"][name="ByPhone"]')
    this.videoCallRadio = page.locator('input[type="radio"][name="sessionTakePlace"][value="ByVideo"]')
    this.videoCallReasonInput = page.locator('input[type="text"][name="ByVideo"]')
    this.probationOfficeRadio = page.locator('input[type="radio"][name="sessionTakePlace"][value="InProbationOffice"]')
    this.probationOfficeSelect = page.locator('select[name="probationOffice"]')
    this.anotherAddressRadio = page.locator('input[type="radio"][name="sessionTakePlace"][value="InSomewhereElse"]')
    this.addressLine1Input = page.locator('input[name="addressLine1"]')
    this.addressLine2Input = page.locator('input[name="addressLine2"]')
    this.addressTownInput = page.locator('input[name="addressTown"]')
    this.addressCountyInput = page.locator('input[name="addressCounty"]')
    this.addressPostcodeInput = page.locator('input[name="addressPostcode"]')
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true })
  }

  static async verifyOnPage(page: Page): Promise<HowSessionTookPlacePage> {
    const howSessionTookPlacePage = new HowSessionTookPlacePage(page)
    await expect(howSessionTookPlacePage.header).toBeVisible()
    await expect(howSessionTookPlacePage.sessionTakePlaceFieldset).toBeVisible()
    await expect(howSessionTookPlacePage.continueButton).toBeVisible()
    await expect(howSessionTookPlacePage.backLink).toBeVisible()
    return howSessionTookPlacePage
  }

  static async verifyFieldErrorOnPage(
    page: Page,
    fieldName: string,
    expectedErrorMessage: string,
  ): Promise<HowSessionTookPlacePage> {
    const howSessionTookPlacePage = new HowSessionTookPlacePage(page)
    await expect(howSessionTookPlacePage.header).toBeVisible()
    const errorLink = page
      .locator(`[data-testid="error-messages"] a[href*="#${fieldName}"]`)
      .filter({ hasText: expectedErrorMessage })
    await expect(errorLink).toBeVisible()
    return howSessionTookPlacePage
  }

  async selectPhoneCall() {
    await this.phoneCallRadio.click()
  }

  async selectVideoCall() {
    await this.videoCallRadio.click()
  }

  async selectProbationOffice() {
    await this.probationOfficeRadio.click()
  }

  async selectAnotherAddress() {
    await this.anotherAddressRadio.click()
  }

  async enterPhoneCallReason(reason: string) {
    await this.phoneCallReasonInput.fill(reason)
  }

  async enterVideoCallReason(reason: string) {
    await this.videoCallReasonInput.fill(reason)
  }

  async selectProbationOfficeFromDropdown(officeName: string) {
    await this.probationOfficeSelect.selectOption(officeName)
  }

  async enterAddressLine1(address: string) {
    await this.addressLine1Input.fill(address)
  }

  async enterAddressLine2(address: string) {
    await this.addressLine2Input.fill(address)
  }

  async enterTownOrCity(town: string) {
    await this.addressTownInput.fill(town)
  }

  async enterCounty(addressCounty: string) {
    await this.addressCountyInput.fill(addressCounty)
  }

  async enterPostcode(addressPostcode: string) {
    await this.addressPostcodeInput.fill(addressPostcode)
  }

  async fillPhoneCallDetails(reason: string) {
    await this.selectPhoneCall()
    await this.enterPhoneCallReason(reason)
  }

  async fillVideoCallDetails(reason: string) {
    await this.selectVideoCall()
    await this.enterVideoCallReason(reason)
  }

  async fillProbationOfficeDetails(officeName: string) {
    await this.selectProbationOffice()
    await this.selectProbationOfficeFromDropdown(officeName)
  }

  async fillAnotherAddressDetails(
    addressLine1: string,
    town: string,
    addressPostcode: string,
    addressLine2?: string,
    addressCounty?: string,
  ) {
    await this.selectAnotherAddress()
    await this.enterAddressLine1(addressLine1)
    if (addressLine2) {
      await this.enterAddressLine2(addressLine2)
    }
    await this.enterTownOrCity(town)
    if (addressCounty) {
      await this.enterCounty(addressCounty)
    }
    await this.enterPostcode(addressPostcode)
  }

  async clickContinue() {
    await this.continueButton.click()
  }

  async getPhoneCallReasonValue(): Promise<string> {
    return this.phoneCallReasonInput.inputValue()
  }

  async getVideoCallReasonValue(): Promise<string> {
    return this.videoCallReasonInput.inputValue()
  }

  async getAddressLine1Value(): Promise<string> {
    return this.addressLine1Input.inputValue()
  }

  async getAddressLine2Value(): Promise<string> {
    return this.addressLine2Input.inputValue()
  }

  async getTownOrCityValue(): Promise<string> {
    return this.addressTownInput.inputValue()
  }

  async getCountyValue(): Promise<string> {
    return this.addressCountyInput.inputValue()
  }

  async getPostcodeValue(): Promise<string> {
    return this.addressPostcodeInput.inputValue()
  }

  async getProbationOfficeValue(): Promise<string> {
    return this.probationOfficeSelect.inputValue()
  }

  async isPhoneCallRadioChecked(): Promise<boolean> {
    return this.phoneCallRadio.isChecked()
  }

  async isVideoCallRadioChecked(): Promise<boolean> {
    return this.videoCallRadio.isChecked()
  }

  async isProbationOfficeRadioChecked(): Promise<boolean> {
    return this.probationOfficeRadio.isChecked()
  }

  async isAnotherAddressRadioChecked(): Promise<boolean> {
    return this.anotherAddressRadio.isChecked()
  }

  async clearPhoneCallReason() {
    await this.phoneCallReasonInput.clear()
  }

  async clearVideoCallReason() {
    await this.videoCallReasonInput.clear()
  }

  async clearAddressFields() {
    await this.addressLine1Input.clear()
    await this.addressLine2Input.clear()
    await this.addressTownInput.clear()
    await this.addressCountyInput.clear()
    await this.addressPostcodeInput.clear()
  }

  async getPageHeader(): Promise<string | null> {
    return this.pageHeader.textContent()
  }

  async verifyPhoneCallOptionVisible() {
    await expect(this.phoneCallRadio).toBeVisible()
  }

  async verifyVideoCallOptionVisible() {
    await expect(this.videoCallRadio).toBeVisible()
  }

  async verifyProbationOfficeOptionVisible() {
    await expect(this.probationOfficeRadio).toBeVisible()
  }

  async verifyAnotherAddressOptionVisible() {
    await expect(this.anotherAddressRadio).toBeVisible()
  }

  async verifyConditionalPhoneCallReasonVisible() {
    await this.selectPhoneCall()
    await expect(this.phoneCallReasonInput).toBeVisible()
  }

  async verifyConditionalVideoCallReasonVisible() {
    await this.selectVideoCall()
    await expect(this.videoCallReasonInput).toBeVisible()
  }

  async verifyConditionalProbationOfficeSelectVisible() {
    await this.selectProbationOffice()
    await expect(this.probationOfficeSelect).toBeVisible()
  }

  async verifyConditionalAddressFieldsVisible() {
    await this.selectAnotherAddress()
    await expect(this.addressLine1Input).toBeVisible()
    await expect(this.addressTownInput).toBeVisible()
    await expect(this.addressPostcodeInput).toBeVisible()
  }

  async verifyErrorMessageForField(fieldName: string, expectedMessage: string) {
    const errorLink = this.page
      .locator(`[data-testid="error-messages"] a[href*="#${fieldName}"]`)
      .filter({ hasText: expectedMessage })
    await expect(errorLink).toBeVisible()
  }

  async verifyPageHeaderContains(expectedText: string) {
    await expect(this.pageHeader).toContainText(expectedText)
  }

  async navigateBack() {
    await this.backLink.click()
  }
}

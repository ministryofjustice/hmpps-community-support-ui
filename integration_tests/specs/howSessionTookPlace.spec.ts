import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { login, resetStubs, seedSessionFeedbackSession } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import prisonApi from '../mockApis/prisonApi'
import HowSessionTookPlacePage from '../pages/HowSessionTookPlacePage'
import IcsFeedbackPage from '../pages/icsFeedbackDidSessionTakePlacePage'
import SessionDetailsPage from '../pages/SessionDetailsPage'
import { probationOfficesData } from '../mockData/referenceData'

test.describe('ICS Feedback - How did the ICS take place', () => {
  const caseRefId = randomUUID()
  const appointmentId = randomUUID()

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)
    await prisonApi.stubGetPrisons()
    await communitySupport.stubGetProbationOffices(probationOfficesData)
    await communitySupport.stubGetIcsFeedbackHowSessionTookPlace(caseRefId, appointmentId, probationOfficesData)
    await seedSessionFeedbackSession(page, {
      caseReferenceId: caseRefId,
      appointmentId,
      record: { didSessionHappen: false },
    })
    await page.goto(HowSessionTookPlacePage.url(caseRefId))
  })

  test('displays the heading, grouped options and continue button', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.verifyPageHeaderContains('How did the ICS take place?')
    await expect(page.getByText('In person', { exact: true })).toBeVisible()
    await expect(page.getByText('Remote', { exact: true })).toBeVisible()
    await howPage.verifyPhoneCallOptionVisible()
    await howPage.verifyVideoCallOptionVisible()
    await howPage.verifyProbationOfficeOptionVisible()
    await howPage.verifyAnotherAddressOptionVisible()
  })

  test('back link returns to the did session take place page', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await expect(howPage.backLink).toHaveAttribute('href', IcsFeedbackPage.url(caseRefId))
  })

  test('reveals the conditional inputs for each option', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.verifyConditionalPhoneCallReasonVisible()
    await howPage.verifyConditionalVideoCallReasonVisible()
    await howPage.verifyConditionalProbationOfficeSelectVisible()
    await howPage.verifyConditionalAddressFieldsVisible()
  })

  test('phone call with a reason continues to session details', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillPhoneCallDetails('Person has no transport')
    await howPage.clickContinue()
    await expect(page).toHaveURL(HowSessionTookPlacePage.icsFeedbackSessionDetailsUrl(caseRefId))
  })

  test('video call with a reason continues to session details', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillVideoCallDetails('Person is unwell')
    await howPage.clickContinue()
    await expect(page).toHaveURL(HowSessionTookPlacePage.icsFeedbackSessionDetailsUrl(caseRefId))
  })

  test('probation office continues to session details', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillProbationOfficeDetails(probationOfficesData[0].name)
    await howPage.clickContinue()
    await expect(page).toHaveURL(HowSessionTookPlacePage.icsFeedbackSessionDetailsUrl(caseRefId))
  })

  test('another address continues to session details', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillAnotherAddressDetails('1 High Street', 'Derby', 'DE1 2EQ', undefined, 'Derbyshire')
    await howPage.clickContinue()
    await expect(page).toHaveURL(HowSessionTookPlacePage.icsFeedbackSessionDetailsUrl(caseRefId))
  })

  test('shows an error when no option is selected', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.clickContinue()
    await HowSessionTookPlacePage.verifyFieldErrorOnPage(page, 'sessionTakePlace', 'Select how the session took place')
  })

  test('shows an error when the phone call reason is missing', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.selectPhoneCall()
    await howPage.clickContinue()
    await howPage.verifyErrorMessageForField('ByPhone', 'Enter the reason the session is not in person')
  })

  test('accepts a video call reason containing special characters', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillVideoCallDetails('Person is unwell (flu) & cannot travel!')
    await howPage.clickContinue()
    await expect(page).toHaveURL(HowSessionTookPlacePage.icsFeedbackSessionDetailsUrl(caseRefId))
  })

  test('shows an error when no probation office is selected', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillProbationOfficeDetails('')
    await howPage.clickContinue()
    await howPage.verifyErrorMessageForField('probationOffice', 'Select a probation office')
  })

  test('shows errors for missing address fields', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.selectAnotherAddress()
    await howPage.clickContinue()
    await howPage.verifyErrorMessageForField('addressLine1', 'Enter address line 1')
    await howPage.verifyErrorMessageForField('addressTown', 'Enter a town or city')
    await howPage.verifyErrorMessageForField('addressPostcode', 'Enter a postcode')
  })

  test('shows an error for an invalid postcode and keeps the entered values', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillAnotherAddressDetails('1 High Street', 'Derby', 'ZZZ')
    await howPage.clickContinue()
    await howPage.verifyErrorMessageForField('addressPostcode', 'Enter a real postcode')
    expect(await howPage.isAnotherAddressRadioChecked()).toBe(true)
    expect(await howPage.getAddressLine1Value()).toBe('1 High Street')
    expect(await howPage.getPostcodeValue()).toBe('ZZZ')
  })

  test('accepts a town and county containing special characters', async ({ page }) => {
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillAnotherAddressDetails(
      '1 High Street',
      "St. John's (North)",
      'DE1 2EQ',
      undefined,
      'a'.repeat(150),
    )
    await howPage.clickContinue()
    await expect(page).toHaveURL(HowSessionTookPlacePage.icsFeedbackSessionDetailsUrl(caseRefId))
  })

  test('session details page is shown after a successful submission', async ({ page }) => {
    await communitySupport.stubGetIcsFeedbackSessionDetails(caseRefId, {
      appointmentIcsId: appointmentId,
      appointmentId,
      referralId: randomUUID(),
      appointmentType: 'ICS',
      appointmentDate: '2026-04-21',
      appointmentTime: { hour: 10, minute: 0, amPm: 'AM' },
      appointmentStatus: 'NEEDS_FEEDBACK',
      sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL' },
      sessionCommunications: [],
      referralFirstName: 'John',
      referralLastName: 'Doe',
      createdAt: '2026-04-21T10:00:00Z',
    })
    const howPage = await HowSessionTookPlacePage.verifyOnPage(page)
    await howPage.fillPhoneCallDetails('Person has no transport')
    await howPage.clickContinue()
    await SessionDetailsPage.verifyOnPage(page)
  })
})

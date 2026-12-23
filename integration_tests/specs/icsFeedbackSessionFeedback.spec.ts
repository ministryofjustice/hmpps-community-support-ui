import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { AppointmentIcsResponse, IcsFeedbackSubmission } from '@community-support-api'
import { login, resetStubs, seedSessionWithIcsFeedback } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import IcsFeedbackSessionFeedbackPage from '../pages/IcsFeedbackSessionFeedbackPage'
import IcsFeedbackSessionDetailsPage from '../pages/IcsFeedbackSessionDetailsPage'

const CASE_REFERENCE = 'AB1234CD'
const SESSION_FEEDBACK_URL = `/ics-feedback/${CASE_REFERENCE}/session-feedback`
const SESSION_DETAILS_URL = IcsFeedbackSessionDetailsPage.url(CASE_REFERENCE)
const ISSUES_OR_CONCERNS_URL = `/ics-feedback/${CASE_REFERENCE}/issues-or-concerns`

const REFERRAL_ID = randomUUID()
const ICS_ID = randomUUID()

const mockIcsFeedbackSubmission: IcsFeedbackSubmission & { caseReferenceId: string; appointmentId: string } = {
  caseReferenceId: CASE_REFERENCE,
  appointmentId: ICS_ID,
  record: { didSessionHappen: true },
}
const mockAppointment: AppointmentIcsResponse = {
  appointmentIcsId: ICS_ID,
  appointmentId: randomUUID(),
  referralId: REFERRAL_ID,
  appointmentType: 'ICS',
  appointmentDate: '2026-04-21',
  appointmentTime: { hour: 10, minute: 0, amPm: 'AM' },
  appointmentStatus: 'NEEDS_FEEDBACK',
  sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL' },
  sessionCommunications: [],
  referralFirstName: 'John',
  referralLastName: 'Doe',
  createdAt: '2026-04-21T10:00:00Z',
}

test.describe('Session Feedback Page', () => {
  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)
    await communitySupport.stubGetIcsFeedbackPage(CASE_REFERENCE, 'session-feedback', {
      referralFirstName: mockAppointment.referralFirstName,
    })
    await communitySupport.stubGetIcsFeedbackSessionDetails(CASE_REFERENCE, mockAppointment)
  })

  test('AC1 - Session feedback', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, mockIcsFeedbackSubmission)
    await page.goto(SESSION_FEEDBACK_URL)
    await expect(page).toHaveTitle('Session feedback – ICS feedback – Community Support')
  })

  test('AC2 - Providing details of what happened in the session', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, mockIcsFeedbackSubmission)
    await page.goto(SESSION_FEEDBACK_URL)
    await IcsFeedbackSessionFeedbackPage.verifyOnPage(page)
  })

  test('AC3 - Validation error messages', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, mockIcsFeedbackSubmission)
    await page.goto(SESSION_FEEDBACK_URL)
    const sessionFeedbackPage = await IcsFeedbackSessionFeedbackPage.verifyOnPage(page)

    await test.step('submit empty fields', async () => {
      await sessionFeedbackPage.whatDidYouDoInput.fill('')
      await sessionFeedbackPage.behaviourInput.fill('')
      await sessionFeedbackPage.strengthsIdentifiedInput.fill('')
      await sessionFeedbackPage.continueButton.click()
    })
    await IcsFeedbackSessionFeedbackPage.verifyFieldErrorOnPage(
      page,
      'whatDidYouDo',
      'Enter what you did in the session',
    )
    await IcsFeedbackSessionFeedbackPage.verifyFieldErrorOnPage(
      page,
      'behaviour',
      'Enter what their engagement was like during the session',
    )
    await IcsFeedbackSessionFeedbackPage.verifyFieldErrorOnPage(
      page,
      'strengthsIdentified',
      'Enter what strengths you identified',
    )

    const tooLongText = 'x'.repeat(3001)
    await test.step('submit fields over character limit', async () => {
      await sessionFeedbackPage.whatDidYouDoInput.fill(tooLongText)
      await sessionFeedbackPage.behaviourInput.fill(tooLongText)
      await sessionFeedbackPage.strengthsIdentifiedInput.fill(tooLongText)
      await sessionFeedbackPage.continueButton.click()
    })
    await IcsFeedbackSessionFeedbackPage.verifyFieldErrorOnPage(
      page,
      'whatDidYouDo',
      'What you did in the session must be 3000 characters or less ',
    )
    await IcsFeedbackSessionFeedbackPage.verifyFieldErrorOnPage(
      page,
      'behaviour',
      'Details about John’s engagement during the session must be 3000 characters or less ',
    )
    await IcsFeedbackSessionFeedbackPage.verifyFieldErrorOnPage(
      page,
      'strengthsIdentified',
      'Strengths you identified must be 3000 characters or less ',
    )
  })

  test('AC5: Back link navigation', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, mockIcsFeedbackSubmission)
    await page.goto(SESSION_FEEDBACK_URL)
    const sessionFeedbackPage = await IcsFeedbackSessionFeedbackPage.verifyOnPage(page)
    await test.step('click back link', async () => {
      await sessionFeedbackPage.backLink.click()
    })
    await test.step('should be on session details screen', async () => {
      await expect(page).toHaveURL(SESSION_DETAILS_URL)
    })
  })

  test('AC6: Successful submission of ICS details', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, mockIcsFeedbackSubmission)
    await page.goto(SESSION_FEEDBACK_URL)
    const sessionFeedbackPage = await IcsFeedbackSessionFeedbackPage.verifyOnPage(page)
    await test.step('submit', async () => {
      await sessionFeedbackPage.whatDidYouDoInput.fill('Some feedback information')
      await sessionFeedbackPage.behaviourInput.fill('Engaged well throughout the session')
      await sessionFeedbackPage.strengthsIdentifiedInput.fill('Strong family support')
      await sessionFeedbackPage.continueButton.click()
    })
    await test.step('should be on issues or concerns page', async () => {
      await expect(page).toHaveURL(ISSUES_OR_CONCERNS_URL)
    })
  })
})

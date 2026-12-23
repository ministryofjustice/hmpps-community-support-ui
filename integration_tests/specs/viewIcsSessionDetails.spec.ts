import { test, expect } from '@playwright/test'
import { randomUUID } from 'crypto'
import { IcsAppointmentDetailsBffDto } from '@community-support-api'
import { login, resetStubs } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import ViewIcsSessionDetailsPage from '../pages/ViewIcsSessionDetailsPage'
import ViewIcsSessionFeedbackPage from '../pages/ViewIcsSessionFeedbackPage'

test.describe('View ICS Session Details', () => {
  const caseRefId = 'DC2964SE'
  const icsId = randomUUID()
  const earlierIcsId = randomUUID()
  const icsFeedbackId = randomUUID()

  const buildDetails = (overrides: Partial<IcsAppointmentDetailsBffDto> = {}): IcsAppointmentDetailsBffDto => ({
    icsFeedbackId,
    referralFirstName: 'Alex',
    bookedByName: 'Sam Booker',
    bookedByEmailAddress: 'sam.booker@example.com',
    date: '2026-03-25',
    startTime: { hour: 9, minute: 5, amPm: 'am' },
    sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL', whyNotInPersonReason: 'Alex has no transport' },
    sessionCommunications: ['Phone', 'Email'],
    icsHistory: [
      { appointmentIcsId: icsId, dateAndTime: '2026-03-25T09:05:00', status: 'COMPLETED' },
      { appointmentIcsId: earlierIcsId, dateAndTime: '2026-03-20T14:30:00', status: 'CHANGED' },
    ],
    ...overrides,
  })

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)
  })

  test('shows the appointment details', async ({ page }) => {
    await communitySupport.stubGetIcsSessionDetails(caseRefId, icsId, buildDetails())

    await page.goto(ViewIcsSessionDetailsPage.url(caseRefId, icsId))
    const detailsPage = await ViewIcsSessionDetailsPage.verifyOnPage(page)

    const card = detailsPage.appointmentDetailsSummary
    await expect(card).toContainText('Sam Booker')
    await expect(card.getByRole('link', { name: 'sam.booker@example.com' })).toHaveAttribute(
      'href',
      'mailto:sam.booker@example.com',
    )
    await expect(card).toContainText('25 Mar 2026')
    await expect(card).toContainText('9:05 am')
    await expect(card).toContainText('Phone call')
    await expect(card).toContainText('Reason session was not in-person')
    await expect(card).toContainText('Alex has no transport')
    await expect(card).toContainText('How was Alex informed about the session')
    await expect(card).toContainText('Phone, Email')
  })

  test('hides the reason row when there is no reason', async ({ page }) => {
    await communitySupport.stubGetIcsSessionDetails(
      caseRefId,
      icsId,
      buildDetails({ sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL', whyNotInPersonReason: null } }),
    )

    await page.goto(ViewIcsSessionDetailsPage.url(caseRefId, icsId))
    const detailsPage = await ViewIcsSessionDetailsPage.verifyOnPage(page)

    await expect(detailsPage.appointmentDetailsSummary).not.toContainText('Reason session was not in-person')
  })

  test('shows the history with a link to each appointment', async ({ page }) => {
    await communitySupport.stubGetIcsSessionDetails(caseRefId, icsId, buildDetails())

    await page.goto(ViewIcsSessionDetailsPage.url(caseRefId, icsId))
    await ViewIcsSessionDetailsPage.verifyOnPage(page)

    await page.getByText('View ICS history').click()
    const table = page.locator('[data-testid="appointment-history-table"]')
    await expect(table.getByRole('row')).toHaveCount(3)
    await expect(table).toContainText('Completed')
    await expect(table).toContainText('Changed')
    await expect(table.getByRole('link', { name: 'View session details' }).nth(1)).toHaveAttribute(
      'href',
      ViewIcsSessionDetailsPage.url(caseRefId, earlierIcsId),
    )
  })

  test('hides the history when there is none', async ({ page }) => {
    await communitySupport.stubGetIcsSessionDetails(caseRefId, icsId, buildDetails({ icsHistory: [] }))

    await page.goto(ViewIcsSessionDetailsPage.url(caseRefId, icsId))
    await ViewIcsSessionDetailsPage.verifyOnPage(page)

    await expect(page.getByText('View ICS history')).toHaveCount(0)
  })

  test('side navigation links to the feedback when it exists', async ({ page }) => {
    await communitySupport.stubGetIcsSessionDetails(caseRefId, icsId, buildDetails())

    await page.goto(ViewIcsSessionDetailsPage.url(caseRefId, icsId))
    await ViewIcsSessionDetailsPage.verifyOnPage(page)

    const sideNavigation = page.getByRole('navigation', { name: 'Session information side navigation' })
    await expect(sideNavigation.getByRole('link', { name: 'Session details' })).toHaveAttribute(
      'aria-current',
      'location',
    )
    await expect(sideNavigation.getByRole('link', { name: 'Feedback' })).toHaveAttribute(
      'href',
      ViewIcsSessionFeedbackPage.url(caseRefId, icsFeedbackId),
    )
  })

  test('hides the feedback tab when no feedback exists', async ({ page }) => {
    await communitySupport.stubGetIcsSessionDetails(caseRefId, icsId, buildDetails({ icsFeedbackId: null }))

    await page.goto(ViewIcsSessionDetailsPage.url(caseRefId, icsId))
    await ViewIcsSessionDetailsPage.verifyOnPage(page)

    const sideNavigation = page.getByRole('navigation', { name: 'Session information side navigation' })
    await expect(sideNavigation.getByRole('link', { name: 'Session details' })).toBeVisible()
    await expect(sideNavigation.getByRole('link', { name: 'Feedback' })).toHaveCount(0)
  })
})

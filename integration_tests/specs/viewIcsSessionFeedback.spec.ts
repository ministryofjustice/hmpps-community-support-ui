import { test, expect } from '@playwright/test'
import { randomUUID } from 'crypto'
import { ReferralProgress } from '@community-support-api'
import buildReferralProgress from '../../server/testutils/buildReferralProgress'
import { daysAfter, login, resetStubs } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import ViewIcsSessionFeedbackPage from '../pages/ViewIcsSessionFeedbackPage'
import ViewIcsSessionDetailsPage from '../pages/ViewIcsSessionDetailsPage'
import IcsFeedbackResponseFactory from '../../server/testutils/factories/IcsFeedbackSubmissionResponse'

test.describe('View ICS Session Feedback', () => {
  const caseRefId = 'DC2964SE'
  const icsFeedbackId = randomUUID()
  const baseDate = new Date('2026-03-25T10:00:00')

  const didNotHappenReferralProgress: ReferralProgress = buildReferralProgress([
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'DID_NOT_HAPPEN', dateTime: daysAfter(baseDate, 3), icsFeedbackId },
    },
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'NEEDS_FEEDBACK', dateTime: daysAfter(baseDate, 2), icsFeedbackId },
    },
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'CHANGED', dateTime: daysAfter(baseDate, 1), icsFeedbackId },
    },
  ])

  const didNotAttendReferralProgress: ReferralProgress = buildReferralProgress([
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'DID_NOT_ATTEND', dateTime: daysAfter(baseDate, 3, 13), icsFeedbackId },
    },
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'NEEDS_FEEDBACK', dateTime: daysAfter(baseDate, 2), icsFeedbackId },
    },
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'CHANGED', dateTime: daysAfter(baseDate, 1), icsFeedbackId },
    },
  ])

  const completedReferralProgress: ReferralProgress = buildReferralProgress([
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'COMPLETED', dateTime: daysAfter(baseDate, 3, 12), icsFeedbackId },
    },
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'NEEDS_FEEDBACK', dateTime: daysAfter(baseDate, 1), icsFeedbackId },
    },
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'SCHEDULED', dateTime: daysAfter(baseDate, 0), icsFeedbackId },
    },
  ])

  const sessionDidHappenFeedback = IcsFeedbackResponseFactory.build({
    id: icsFeedbackId,
    recordSessionDidSessionHappen: true,
    recordSessionDidPersonAttend: true,
    sessionDetailsWasPersonLate: false,
    sessionDetailsLateReason: 'No reason provided',
    sessionFeedbackWhatHappened: 'Alex discussed his current situation and was open to new possibilities',
    sessionFeedbackBehaviour: 'Engaged and positive',
    sessionFeedbackStrengthsIdentified: 'Strong family support',
    issuesOrConcernsIdentified: 'No immediate concerns identified',
    additionalSupportNeeds: 'Needs a quiet room for sessions',
    nextStepsPlannedForNextSession: 'Continue with action plan',
    nextStepsActionsBeforeNextSession: 'Complete CV template',
  })

  const sessionDidNotHappenFeedback = IcsFeedbackResponseFactory.build({
    recordSessionDidSessionHappen: false,
    recordSessionDidPersonAttend: true,
    recordSessionNotHappenReason: 'SERVICE_PROVIDER_ISSUE',
    recordSessionNotHappenReasonDetails: 'Room booking was cancelled due to a fire alarm.',
    issuesOrConcernsIdentified: 'Alex was distressed by the cancellation',
    additionalSupportNeeds: 'Needs reassurance before the rescheduled session',
  })

  const sessionDidNotAttendFeedback = IcsFeedbackResponseFactory.build({
    recordSessionDidSessionHappen: false,
    recordSessionDidPersonAttend: false,
    recordSessionNotHappenReason: 'REFERRAL_COULD_NOT_TAKE_PART',
    recordSessionHowTheyTriedToContactThePerson: 'Called Alex twice but no answer, left voicemail',
    recordSessionReasonsTheyDidNotAttend: 'They were unavailable',
    issuesOrConcernsIdentified: 'Unable to contact Alex after the missed appointment',
    additionalSupportNeeds: 'Needs a reminder before the next appointment',
  })

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)
  })

  test('back link returns user to referral progress page', async ({ page }) => {
    await communitySupport.stubGetReferralProgress(completedReferralProgress, caseRefId)
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, sessionDidHappenFeedback, 200)

    await page.goto(`/progress/${caseRefId}`)
    await page.getByRole('link', { name: 'View feedback' }).click()

    const viewPage = await ViewIcsSessionFeedbackPage.verifyOnPage(page)

    await viewPage.backLink.click()
    await expect(page).toHaveURL(`/progress/${caseRefId}`)
  })

  test('session navigation opens feedback pages', async ({ page }) => {
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, sessionDidHappenFeedback, 200)

    await page.goto(ViewIcsSessionFeedbackPage.url(caseRefId, icsFeedbackId))

    const sideNavigation = page.getByRole('navigation', { name: 'Session information side navigation' })
    const sessionDetailsLink = sideNavigation.getByRole('link', { name: 'Session details' })
    const feedbackLink = sideNavigation.getByRole('link', { name: 'Feedback' })

    await expect(feedbackLink).toHaveAttribute('href', ViewIcsSessionFeedbackPage.url(caseRefId, icsFeedbackId))
    await expect(feedbackLink).toHaveAttribute('aria-current', 'location')
    await expect(sessionDetailsLink).toHaveAttribute(
      'href',
      ViewIcsSessionDetailsPage.url(caseRefId, sessionDidHappenFeedback.appointmentIcsId),
    )
    await expect(sessionDetailsLink).not.toHaveAttribute('aria-current')

    await feedbackLink.click()
    await expect(page).toHaveURL(ViewIcsSessionFeedbackPage.url(caseRefId, icsFeedbackId))
    await expect(page.getByRole('heading', { name: 'View ICS feedback' })).toBeVisible()
    await expect(page.locator('.govuk-summary-card', { hasText: 'Appointment details' })).toHaveCount(0)
    const sessionDetailsSummary = page.locator('.govuk-summary-card', { hasText: 'ICS details' })
    await expect(sessionDetailsSummary).toContainText('Session duration')
    await expect(sessionDetailsSummary).toContainText('1 hour and 45 minutes')
    await expect(page.locator('.govuk-summary-card', { hasText: 'ICS feedback' })).toBeVisible()
    await expect(feedbackLink).toHaveAttribute('aria-current', 'location')
    await expect(sessionDetailsLink).not.toHaveAttribute('aria-current')
  })

  test('shows issues and support needs for a remote session', async ({ page }) => {
    const remoteSessionFeedback = IcsFeedbackResponseFactory.build({
      recordSessionHowSessionTookPlace: 'Phone call',
      recordSessionNotInPersonReason: 'Alex requested a remote session',
      recordSessionPdu: 'Location that must not be displayed',
      recordSessionAddressLine1: 'Address that must not be displayed',
      issuesOrConcernsIdentified: 'Alex had difficulty hearing during the call',
      additionalSupportNeeds: 'Needs a headset for remote sessions',
      sessionFeedbackAppointmentDetails: {
        sessionCommunications: ['informedByPhone', 'informedByTextMessage', 'informedByEmail'],
      },
    })

    await communitySupport.stubGetReferralProgress(completedReferralProgress, caseRefId)
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, remoteSessionFeedback, 200)

    await page.goto(`/progress/${caseRefId}`)
    await page.getByRole('link', { name: 'View feedback' }).click()
    await ViewIcsSessionFeedbackPage.verifyOnPage(page)

    const issuesCard = page.locator('.govuk-summary-card', { hasText: 'Issues or concerns' })
    await expect(issuesCard).toContainText('Alex had difficulty hearing during the call')

    const supportCard = page.locator('.govuk-summary-card', { hasText: 'Additional support needs' })
    await expect(supportCard).toContainText('Needs a headset for remote sessions')
  })

  test('shows session feedback when session did happen', async ({ page }) => {
    await communitySupport.stubGetReferralProgress(completedReferralProgress, caseRefId)
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, sessionDidHappenFeedback, 200)

    await page.goto(`/progress/${caseRefId}`)
    await page.getByRole('link', { name: 'View feedback' }).click()

    const pageObject = await ViewIcsSessionFeedbackPage.verifyOnPage(page)

    await expect(pageObject.header).toHaveText('View ICS feedback')
    await expect(page).toHaveURL(ViewIcsSessionFeedbackPage.url(caseRefId, icsFeedbackId))

    const submissionDetailsCard = page.locator('.govuk-summary-card').first()
    await expect(submissionDetailsCard.getByRole('heading', { level: 2 })).toHaveText('Feedback submission details')
    await expect(submissionDetailsCard.locator('.govuk-summary-list__row')).toHaveCount(1)
    await expect(submissionDetailsCard.locator('.govuk-summary-list__key')).toHaveText('Submitted by')
    const submittedBy = submissionDetailsCard.locator('.govuk-summary-list__value')
    await expect(submittedBy).toContainText('CaseWorker Two')
    await expect(submittedBy.getByRole('heading', { level: 3 })).toHaveText('Email address')
    await expect(submittedBy.getByRole('link', { name: 'two@example.com' })).toHaveAttribute(
      'href',
      'mailto:two@example.com',
    )

    const sessionDetailsCard = page.locator('.govuk-summary-card', { hasText: 'ICS details' })

    await expect(sessionDetailsCard).toBeVisible()
    await expect(sessionDetailsCard).toContainText('Session duration')
    await expect(sessionDetailsCard).toContainText('1 hour and 45 minutes')
    await expect(sessionDetailsCard).toContainText('Was Alex late?')
    await expect(sessionDetailsCard).not.toContainText('Why Alex was late')
    await expect(sessionDetailsCard).not.toContainText('No reason provided')

    const sessionFeedbackCard = page.locator('.govuk-summary-card', { hasText: 'ICS feedback' })

    await expect(sessionFeedbackCard).toContainText('What happened in the session')
    await expect(sessionFeedbackCard).toContainText(
      'Alex discussed his current situation and was open to new possibilities',
    )
    await expect(sessionFeedbackCard).toContainText('How Alex behaved')
    await expect(sessionFeedbackCard).toContainText('Engaged and positive')
    await expect(sessionFeedbackCard).toContainText('Strengths identified')
    await expect(sessionFeedbackCard).toContainText('Strong family support')
    await expect(sessionFeedbackCard).not.toContainText('Why the session did not happen')
    await expect(sessionFeedbackCard).not.toContainText('How did you try to contact Alex?')
    await expect(sessionFeedbackCard).not.toContainText('Reason they did not attend')

    const attendanceCard = page.locator('.govuk-summary-card', { hasText: 'ICS attendance' })
    await expect(attendanceCard).toBeVisible()
    await expect(attendanceCard.locator('.govuk-summary-list__key')).toHaveText([
      'Did the session happen?',
      'Did Alex come to the appointment?',
    ])
    await expect(attendanceCard.locator('.govuk-summary-list__value')).toHaveText(['Yes', 'Yes'])

    const issuesCard = page.locator('.govuk-summary-card', { hasText: 'Issues or concerns' })
    await expect(issuesCard).toContainText('Issues or concerns identified')
    await expect(issuesCard).toContainText('No immediate concerns identified')

    const additionalSupportNeedsCard = page.locator('.govuk-summary-card', {
      hasText: 'Additional support needs',
    })
    await expect(additionalSupportNeedsCard).toContainText('Did you identify anything else they need support with?')
    await expect(additionalSupportNeedsCard).toContainText('Yes')
    await expect(additionalSupportNeedsCard).toContainText('Needs a quiet room for sessions')

    const nextStepsCard = page.locator('.govuk-summary-card', { hasText: 'Next steps' })
    await expect(nextStepsCard).toContainText('Planned for the next session')
    await expect(nextStepsCard).toContainText('Actions before the next session')
    await expect(nextStepsCard).toContainText('Continue with action plan')
    await expect(nextStepsCard).toContainText('Complete CV template')
  })

  test('shows late reason and probation practitioner email choice in their summary cards', async ({ page }) => {
    const feedback = IcsFeedbackResponseFactory.build({
      id: icsFeedbackId,
      recordSessionDidSessionHappen: true,
      sessionDetailsWasPersonLate: true,
      sessionDetailsLateReason: 'Missed the bus',
      issuesOrConcernsNotifyProbationPractitioner: true,
    })
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, feedback, 200)

    await page.goto(ViewIcsSessionFeedbackPage.url(caseRefId, icsFeedbackId))

    const sessionDetailsCard = page.locator('.govuk-summary-card', { hasText: 'ICS details' })
    await expect(sessionDetailsCard.getByText('Reason they were late', { exact: true })).toBeVisible()
    await expect(sessionDetailsCard).toContainText('Missed the bus')

    const issuesCard = page.locator('.govuk-summary-card', { hasText: 'Issues or concerns' })
    await expect(
      issuesCard.getByText(
        'Do you want us to send an email to the probation practitioner about the issues or concerns?',
        { exact: true },
      ),
    ).toBeVisible()
    await expect(issuesCard).toContainText('Yes')
  })

  test('shows No without details in the additional support needs card', async ({ page }) => {
    const feedback = IcsFeedbackResponseFactory.build({
      id: icsFeedbackId,
      recordSessionDidSessionHappen: true,
      additionalSupportNeeds: null,
    })
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, feedback, 200)

    await page.goto(ViewIcsSessionFeedbackPage.url(caseRefId, icsFeedbackId))

    const supportCard = page.locator('.govuk-summary-card', { hasText: 'Additional support needs' })
    await expect(supportCard).toBeVisible()
    await expect(supportCard).toContainText('Did you identify anything else they need support with?')
    await expect(supportCard).toContainText('No')
    await expect(supportCard).not.toContainText('Needs help')
  })

  test('shows the reason when the person attended but the session did not happen', async ({ page }) => {
    await communitySupport.stubGetReferralProgress(didNotHappenReferralProgress, caseRefId)
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, sessionDidNotHappenFeedback, 200)

    await page.goto(`/progress/${caseRefId}`)
    await page.getByRole('link', { name: 'View feedback' }).click()

    const sessionDetailsCard = page.locator('.govuk-summary-card', { hasText: 'ICS details' })
    await expect(sessionDetailsCard).toHaveCount(0)

    const sessionFeedbackCard = page.locator('.govuk-summary-card', { hasText: 'ICS feedback' })

    await expect(sessionFeedbackCard).toContainText('Why the session did not happen')
    await expect(sessionFeedbackCard).toContainText('Service provider issue')
    await expect(sessionFeedbackCard).toContainText('Room booking was cancelled due to a fire alarm.')
    await expect(sessionFeedbackCard.locator('.govuk-summary-list__row')).toHaveCount(1)

    const attendanceCard = page.locator('.govuk-summary-card', { hasText: 'ICS attendance' })
    await expect(attendanceCard).toContainText('Did the session happen?')
    await expect(attendanceCard).toContainText('Did Alex come to the appointment?')
    await expect(attendanceCard).toContainText('Yes')

    const additionalSupportNeedsCard = page.locator('.govuk-summary-card', { hasText: 'Needs and additional support' })
    await expect(additionalSupportNeedsCard).toHaveCount(0)

    const issuesCard = page.locator('.govuk-summary-card', { hasText: 'Issues or concerns' })
    await expect(issuesCard).toHaveCount(0)

    const nextStepsCard = page.locator('.govuk-summary-card', { hasText: 'Next steps' })
    await expect(nextStepsCard).toHaveCount(0)
  })

  test('shows session feedback when the user did not attend', async ({ page }) => {
    await communitySupport.stubGetReferralProgress(didNotAttendReferralProgress, caseRefId)
    await communitySupport.stubGetIcsSessionFeedback(icsFeedbackId, sessionDidNotAttendFeedback, 200)

    await page.goto(`/progress/${caseRefId}`)
    await page.getByRole('link', { name: 'View feedback' }).click()

    const sessionFeedbackCard = page.locator('.govuk-summary-card', { hasText: 'ICS feedback' })

    await expect(sessionFeedbackCard).toContainText('How did you try to contact Alex?')
    await expect(sessionFeedbackCard).toContainText('Called Alex twice but no answer, left voicemail')
    await expect(sessionFeedbackCard).toContainText('Reason they did not attend')
    await expect(sessionFeedbackCard).toContainText('They were unavailable')
    await expect(sessionFeedbackCard.locator('.govuk-summary-list__row')).toHaveCount(2)
    await expect(sessionFeedbackCard).not.toContainText('Why the session did not happen')

    const attendanceCard = page.locator('.govuk-summary-card', { hasText: 'ICS attendance' })
    await expect(attendanceCard).toContainText('Did the session happen?')
    await expect(attendanceCard).toContainText('Did Alex come to the appointment?')
    await expect(attendanceCard).toContainText('No')

    const issuesCard = page.locator('.govuk-summary-card', { hasText: 'Issues or concerns' })
    await expect(issuesCard).toHaveCount(0)

    const supportCard = page.locator('.govuk-summary-card', { hasText: 'Needs and additional support' })
    await expect(supportCard).toHaveCount(0)

    const sessionDetailsCard = page.locator('.govuk-summary-card', { hasText: 'ICS details' })
    await expect(sessionDetailsCard).toHaveCount(0)

    const nextStepsCard = page.locator('.govuk-summary-card', { hasText: 'Next steps' })
    await expect(nextStepsCard).toHaveCount(0)
  })
})

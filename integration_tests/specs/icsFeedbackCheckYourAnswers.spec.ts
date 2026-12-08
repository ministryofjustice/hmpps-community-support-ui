import { expect, test } from '@playwright/test'
import { ReferralProgress } from '@community-support-api'
import { randomUUID } from 'crypto'
import { daysAfter, login, resetStubs, seedSessionWithIcsFeedback } from '../testUtils'
import IcsFeedbackCheckYourAnswersPage from '../pages/IcsFeedbackCheckYourAnswersPage'
import ReferralAppointmentsPage from '../pages/referralAppointmentsPage'
import buildReferralProgress from '../../server/testutils/buildReferralProgress'
import communitySupport from '../mockApis/communitySupport'

test.describe('Ics Feedback CYA Page', () => {
  const caseRefId = 'DC2964SE'
  const appointmentIcsId = '123e4567-e89b-12d3-a456-426614174000'
  const REFERRAL_PROGRESS_URL = `/progress/${caseRefId}`
  const baseDate = new Date('2026-03-25T10:00:00')
  const icsFeedbackSubmissionNoAddress = {
    record: {
      didSessionHappen: true,
      howSessionTookPlace: {
        type: 'PHONE' as const,
      },
    },
    sessionDetails: {
      wasPersonLate: false,
      lateReason: null,
      duration: { hours: 1 },
    },
    sessionFeedback: {
      whatHappened: 'Session took place.',
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const icsFeedbackSubmissionPdu = {
    record: {
      didSessionHappen: true,
      howSessionTookPlace: {
        type: 'IN_PERSON_PROBATION_OFFICE' as const,
        pdu: 'Newcastle',
      },
    },
    sessionDetails: {
      wasPersonLate: false,
      lateReason: null,
      duration: { hours: 1 },
    },
    sessionFeedback: {
      whatHappened: 'Session took place.',
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const icsFeedbackSubmissionOtherAddress = {
    record: {
      didSessionHappen: true,
      howSessionTookPlace: {
        type: 'IN_PERSON_OTHER_LOCATION' as const,
        addressLine1: '123 Main Street',
        addressLine2: 'Flat 4',
        townOrCity: 'Leeds',
        county: 'West Yorkshire',
        postcode: 'LS1 1AA',
      },
    },
    sessionDetails: {
      wasPersonLate: false,
      lateReason: null,
      duration: { hours: 1 },
    },
    sessionFeedback: {
      whatHappened: 'Session took place.',
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const icsFeedbackSubmissionDidNotComply = {
    record: {
      didSessionHappen: false,
      didPersonAttend: true,
      sessionNotHappenReason: {
        reason: 'REFERRAL_DID_NOT_COMPLY' as const,
        details: 'A reason',
      },
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const icsFeedbackSubmissionDidNotAttend = {
    record: {
      didSessionHappen: false,
      didPersonAttend: false,
      howTheyTriedToContactThePerson: 'No contact was made with the person',
      reasonsTheyDidNotAttend: 'They were unavailable',
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const icsFeedbackSubmissionWithLateReason = {
    record: {
      didSessionHappen: true,
      howSessionTookPlace: {
        type: 'PHONE' as const,
      },
    },
    sessionDetails: {
      wasPersonLate: true,
      lateReason: 'Missed the bus',
      duration: { hours: 1 },
    },
    sessionFeedback: {
      whatHappened: 'Session took place.',
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const icsFeedbackSubmissionServiceProviderIssue = {
    record: {
      didSessionHappen: false,
      didPersonAttend: true,
      sessionNotHappenReason: {
        reason: 'SERVICE_PROVIDER_ISSUE' as const,
        details: 'Fire alarm went off',
      },
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const icsFeedbackSubmissionCouldNotTakePart = {
    record: {
      didSessionHappen: false,
      didPersonAttend: true,
      sessionNotHappenReason: {
        reason: 'REFERRAL_COULD_NOT_TAKE_PART' as const,
        details: 'Person was ill',
      },
    },
    caseReferenceId: caseRefId,
    appointmentId: appointmentIcsId,
  }
  const appointmentScheduled: ReferralProgress = buildReferralProgress([
    {
      appointmentIcsId: randomUUID(),
      event: { status: 'SCHEDULED', dateTime: daysAfter(baseDate, 1) },
    },
  ])
  const mockAppointmentIcsResponse = {
    appointmentIcsId,
    appointmentId: '987fcdeb-51a2-43e8-9f9b-123456789abc',
    referralId: randomUUID(),
    appointmentType: 'ICS' as const,
    appointmentDate: '2026-05-15',
    appointmentTime: {
      hour: 14,
      minute: 30,
      amPm: 'PM',
    },
    appointmentStatus: 'SCHEDULED' as const,
    sessionMethod: {
      type: 'IN_PERSON' as const,
      appointmentCategory: 'IN_PERSON' as const,
    } as const,
    sessionCommunications: ['informedByEmail', 'informedByPhone'],
    referralFirstName: 'John',
    referralLastName: 'Smith',
    createdAt: '2026-04-22T10:15:30Z',
  }
  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await communitySupport.stubGetIcsFeedbackPage(caseRefId, 'check-answers', {
      referralFirstName: mockAppointmentIcsResponse.referralFirstName,
      appointmentIcsId: mockAppointmentIcsResponse.appointmentIcsId,
    })
    await communitySupport.stubGetIcsFeedbackPage(caseRefId, 'did-session-take-place', {
      appointmentType: mockAppointmentIcsResponse.appointmentType,
      sessionMethod: mockAppointmentIcsResponse.sessionMethod,
    })
    await page.goto('/')
    await login(page)
  })

  test('should display the ics feedback check your answers page if we have session data for the case', async ({
    page,
  }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionNoAddress)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(icsFeedbackCheckYourAnswersPage.attendanceSummary).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute('href', `/ics-feedback/${caseRefId}/next-steps`)
  })

  test('when we dont have valid session data should redirect to referral progress page', async ({ page }) => {
    await communitySupport.stubGetReferralProgress(appointmentScheduled, caseRefId)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    await test.step('should navigate to the progress screen', async () => {
      await expect(page).toHaveURL(REFERRAL_PROGRESS_URL)
      await expect(page.locator('h2')).toHaveText('Referral progress')
    })
  })

  // AC2.1
  test('when we have valid session data should always display the attendance summary', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionNoAddress)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(icsFeedbackCheckYourAnswersPage.attendanceSummary).toBeVisible()
  })

  // AC2.2
  test('when the ICS has taken place we should see the session details section', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionNoAddress)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(icsFeedbackCheckYourAnswersPage.sessionDetailsSummary).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute('href', `/ics-feedback/${caseRefId}/next-steps`)
  })

  // AC2.3
  test('when the ICS has taken place we should see the session feedback section', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionNoAddress)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(icsFeedbackCheckYourAnswersPage.sessionFeedbackSummary).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute('href', `/ics-feedback/${caseRefId}/next-steps`)
  })

  test('when the ICS has taken place in a PDU display the PDU', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionPdu)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(icsFeedbackCheckYourAnswersPage.locationRowTitle).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.sessionFeedbackSummary).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute('href', `/ics-feedback/${caseRefId}/next-steps`)
  })

  test('when the ICS has taken place in a custom location display the address', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionOtherAddress)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(icsFeedbackCheckYourAnswersPage.locationRowTitle).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.sessionFeedbackSummary).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute('href', `/ics-feedback/${caseRefId}/next-steps`)
  })

  test('when the ICS has taken place display persons first name in was late question', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionOtherAddress)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(page.getByText(`Was ${mockAppointmentIcsResponse.referralFirstName} late`)).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.sessionDetailsSummary).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute('href', `/ics-feedback/${caseRefId}/next-steps`)
  })

  test('when the ICS was attended but person did not comply, display did not comply with reason in session details', async ({
    page,
  }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionDidNotComply)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    expect(page.getByText(`${mockAppointmentIcsResponse.referralFirstName} did not comply`)).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.attendanceSummary).toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.sessionFeedbackSummary).not.toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute(
      'href',
      `/ics-feedback/${caseRefId}/why-did-the-session-not-happen`,
    )
  })

  test('when the ICS was not attended, display contact attempts and reason', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionDidNotAttend)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    const icsFeedbackCheckYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    await expect(
      page.locator('dt.govuk-summary-list__key', {
        hasText: `How did you try to contact ${mockAppointmentIcsResponse.referralFirstName}?`,
      }),
    ).toBeVisible()
    await expect(page.locator('dt.govuk-summary-list__key', { hasText: 'Reason they did not attend' })).toBeVisible()
    await expect(page.getByText('No contact was made with the person')).toBeVisible()
    await expect(page.getByText('They were unavailable')).toBeVisible()
    await expect(icsFeedbackCheckYourAnswersPage.attendanceSummary).toBeVisible()
    await expect(icsFeedbackCheckYourAnswersPage.sessionFeedbackSummary).not.toBeVisible()
    expect(icsFeedbackCheckYourAnswersPage.backLink).toHaveAttribute(
      'href',
      `/ics-feedback/${caseRefId}/how-they-tried-to-contact-the-person`,
    )
  })

  test('when the session happened and person was late, show reason they were late label', async ({ page }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionWithLateReason)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    await expect(page.locator('dt', { hasText: 'Reason they were late' })).toBeVisible()
  })

  test('when the session did not happen due to a service provider issue, display the correct reason', async ({
    page,
  }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionServiceProviderIssue)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    await expect(page.getByText('Service provider issue')).toBeVisible()
  })

  test('when the session did not happen because person could not take part, display the correct reason', async ({
    page,
  }) => {
    await seedSessionWithIcsFeedback(page, icsFeedbackSubmissionCouldNotTakePart)
    await page.goto(`ics-feedback/${caseRefId}/check-answers`)
    await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
    await expect(page.getByText(`${mockAppointmentIcsResponse.referralFirstName} could not take part`)).toBeVisible()
  })

  ;[
    { description: 'the session happened', submission: icsFeedbackSubmissionNoAddress },
    { description: 'the session did not happen', submission: icsFeedbackSubmissionDidNotComply },
    { description: 'the person did not attend', submission: icsFeedbackSubmissionDidNotAttend },
  ].forEach(({ description, submission }) => {
    test(`shows a dismissible notification on appointments after feedback when ${description}`, async ({ page }) => {
      await seedSessionWithIcsFeedback(page, submission)
      await communitySupport.stubIcsFeedbackSubmission(
        submission,
        mockAppointmentIcsResponse.appointmentIcsId,
        caseRefId,
      )
      await communitySupport.stubGetReferralAppointments(
        {
          personDetails: { firstName: 'John', lastName: 'Smith', dateOfBirth: '1980-01-01', crn: 'X123456' },
          upcomingAppointments: [],
          pastAppointments: [],
        },
        caseRefId,
      )
      await page.goto(`ics-feedback/${caseRefId}/check-answers`)
      const checkYourAnswersPage = await IcsFeedbackCheckYourAnswersPage.verifyOnPage(page)
      await checkYourAnswersPage.submitButton.click()

      await expect(page).toHaveURL(ReferralAppointmentsPage.url(caseRefId))
      const appointmentsPage = new ReferralAppointmentsPage(page)
      await appointmentsPage.verifyOnPage()
      await expect(appointmentsPage.successAlert).toContainText('ICS feedback added')
      await appointmentsPage.successAlert.getByRole('button', { name: 'Dismiss' }).click()
      await expect(appointmentsPage.successAlert).toHaveCount(0)
      await page.reload()
      await expect(appointmentsPage.successAlert).toHaveCount(0)
    })
  })
})

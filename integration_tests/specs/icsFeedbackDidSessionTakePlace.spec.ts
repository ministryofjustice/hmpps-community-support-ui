import { test, expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { AppointmentIcsResponse } from '@community-support-api'
import { login, resetStubs, seedSessionFeedbackSession } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import prisonApi from '../mockApis/prisonApi'
import IcsFeedbackPage from '../pages/icsFeedbackDidSessionTakePlacePage'
import HowSessionTookPlacePage from '../pages/HowSessionTookPlacePage'
import SessionDetailsPage from '../pages/SessionDetailsPage'
import { probationOfficesData } from '../mockData/referenceData'

const buildAppointment = (
  overrides: Partial<AppointmentIcsResponse> | undefined,
  sessionMethod: AppointmentIcsResponse['sessionMethod'],
): AppointmentIcsResponse => ({
  appointmentIcsId: randomUUID(),
  appointmentId: randomUUID(),
  referralId: randomUUID(),
  appointmentType: 'ICS',
  appointmentDate: '2026-04-21',
  appointmentTime: { hour: 10, minute: 0, amPm: 'AM' },
  appointmentStatus: 'NEEDS_FEEDBACK',
  sessionMethod,
  sessionCommunications: [],
  referralFirstName: 'John',
  referralLastName: 'Doe',
  createdAt: '2026-04-21T10:00:00Z',
  ...(overrides ?? {}),
})

const selectAppointmentForFeedback = async (
  page: Page,
  caseReferenceId: string,
  appointment: AppointmentIcsResponse,
) => {
  await communitySupport.stubGetIcsFeedbackDidSessionTakePlace(caseReferenceId, appointment)
  await communitySupport.stubGetIcsFeedbackSessionDetails(caseReferenceId, appointment)
  await seedSessionFeedbackSession(page, {
    caseReferenceId,
    appointmentId: appointment.appointmentIcsId,
    record: { didSessionHappen: true },
  })
}

test.describe('ICS Feedback - Did session take place (virtual)', () => {
  const icsId = randomUUID()
  const appointment = buildAppointment({ appointmentIcsId: icsId }, { type: 'PHONE', appointmentCategory: 'VIRTUAL' })

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)
    await prisonApi.stubGetPrisons()
    await communitySupport.stubGetProbationOffices(probationOfficesData)
    await selectAppointmentForFeedback(page, icsId, appointment)
  })

  test('shows only yes/no and no nested options', async ({ page }) => {
    await page.goto(IcsFeedbackPage.url(icsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)

    await expect(icsFeedbackPage.header).toHaveText('Did the ICS take place by phone call?')
    await expect(icsFeedbackPage.sessionMethodSummary).not.toBeVisible()
  })

  test('selecting yes continues to session details', async ({ page }) => {
    await page.goto(IcsFeedbackPage.url(icsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)
    await icsFeedbackPage.didSessionTakePlaceAsPlannedYesRadio.click()
    await icsFeedbackPage.continueButton.click()
    await expect(page).toHaveURL(IcsFeedbackPage.sessionDetailsUrl(icsId))
    await SessionDetailsPage.verifyOnPage(page)
  })

  test('selecting no continues to how the session took place', async ({ page }) => {
    await communitySupport.stubGetIcsFeedbackHowSessionTookPlace(icsId, icsId, probationOfficesData)
    await page.goto(IcsFeedbackPage.url(icsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)
    await icsFeedbackPage.didSessionTakePlaceAsPlannedNoRadio.click()
    await icsFeedbackPage.continueButton.click()
    await expect(page).toHaveURL(IcsFeedbackPage.howSessionTookPlaceUrl(icsId))
    await HowSessionTookPlacePage.verifyOnPage(page)
  })

  test('shows validation error when no option selected', async ({ page }) => {
    await page.goto(IcsFeedbackPage.url(icsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)
    await icsFeedbackPage.continueButton.click()
    await IcsFeedbackPage.verifyFieldErrorOnPage(
      page,
      'didSessionTakePlaceAsPlanned',
      'Select yes if the session took place by phone call',
    )
  })

  test('shows video-call header and validation message for video session', async ({ page }) => {
    const videoIcsId = randomUUID()
    const videoAppointment = buildAppointment(
      { appointmentIcsId: videoIcsId },
      { type: 'VIDEO', appointmentCategory: 'VIRTUAL' },
    )
    await selectAppointmentForFeedback(page, videoIcsId, videoAppointment)

    await page.goto(IcsFeedbackPage.url(videoIcsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)

    await expect(icsFeedbackPage.header).toHaveText('Did the ICS take place by video call?')
    await icsFeedbackPage.continueButton.click()
    await IcsFeedbackPage.verifyFieldErrorOnPage(
      page,
      'didSessionTakePlaceAsPlanned',
      'Select yes if the session took place by video call',
    )
  })
})

test.describe('ICS Feedback - Did session take place (In person)', () => {
  const inPersonReferralId = randomUUID()
  const inPersonIcsId = randomUUID()

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)
    await prisonApi.stubGetPrisons()
    await communitySupport.stubGetProbationOffices(probationOfficesData)
  })

  test('shows method-page probation office details for IN_PERSON_PROBATION_OFFICE', async ({ page }) => {
    const appointment = buildAppointment(
      {
        appointmentIcsId: inPersonIcsId,
        referralId: inPersonReferralId,
      },
      {
        type: 'IN_PERSON_PROBATION_OFFICE',
        appointmentCategory: 'IN_PERSON',
        probationOfficeName: 'Manchester Probation Office',
      },
    )
    await selectAppointmentForFeedback(page, inPersonIcsId, appointment)

    await page.goto(IcsFeedbackPage.url(inPersonIcsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)

    await expect(page).toHaveTitle('Community Support - ICS method')
    await expect(icsFeedbackPage.header).toHaveText('ICS method')
    await expect(icsFeedbackPage.sessionMethodSummary).toBeVisible()
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Method')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('In person: probation office')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Probation address')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Manchester Probation Office')
    await expect(icsFeedbackPage.questionHeading).toHaveText(
      'Did the ICS take place in person at this probation office?',
    )
  })

  test('shows method-page appointment address details for IN_PERSON_OTHER_LOCATION', async ({ page }) => {
    const appointment = buildAppointment(
      {
        appointmentIcsId: inPersonIcsId,
        referralId: inPersonReferralId,
      },
      {
        type: 'IN_PERSON_OTHER_LOCATION',
        appointmentCategory: 'IN_PERSON',
        addressLine1: '46 High St',
        townOrCity: 'St Neots',
        county: 'Cambridgeshire',
        postcode: 'PE19 1JG',
      },
    )
    await selectAppointmentForFeedback(page, inPersonIcsId, appointment)

    await page.goto(IcsFeedbackPage.url(inPersonIcsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)

    await expect(page).toHaveTitle('Community Support - ICS method')
    await expect(icsFeedbackPage.header).toHaveText('ICS method')
    await expect(icsFeedbackPage.sessionMethodSummary).toBeVisible()
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Method')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('In person: another address')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Appointment address')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('46 High St')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('St Neots')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Cambridgeshire')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('PE19 1JG')
    await expect(icsFeedbackPage.questionHeading).toHaveText('Did the ICS take place in person at this address?')
  })

  test('shows method-page prison details for IN_PERSON_PRISON', async ({ page }) => {
    const appointment = buildAppointment(
      {
        appointmentIcsId: inPersonIcsId,
        referralId: inPersonReferralId,
      },
      {
        type: 'IN_PERSON_PRISON',
        appointmentCategory: 'IN_PERSON',
        prisonName: 'HMP Lewes',
      },
    )
    await selectAppointmentForFeedback(page, inPersonIcsId, appointment)

    await page.goto(IcsFeedbackPage.url(inPersonIcsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)

    await expect(page).toHaveTitle('Community Support - ICS method')
    await expect(icsFeedbackPage.header).toHaveText('ICS method')
    await expect(icsFeedbackPage.sessionMethodSummary).toBeVisible()
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Method')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('In person: prison')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Prison')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('HMP Lewes')
    await expect(icsFeedbackPage.questionHeading).toHaveText('Did the ICS take place in person at this prison?')
  })

  test('shows validation error for in-person probation office when no option selected', async ({ page }) => {
    const appointment = buildAppointment(
      {
        appointmentIcsId: inPersonIcsId,
        referralId: inPersonReferralId,
      },
      {
        type: 'IN_PERSON_PROBATION_OFFICE',
        appointmentCategory: 'IN_PERSON',
        probationOfficeName: 'Manchester Probation Office',
      },
    )
    await selectAppointmentForFeedback(page, inPersonIcsId, appointment)

    await page.goto(IcsFeedbackPage.url(inPersonIcsId))
    const icsFeedbackPage = await IcsFeedbackPage.verifyOnPage(page)
    await icsFeedbackPage.continueButton.click()

    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Probation address')
    await expect(icsFeedbackPage.sessionMethodSummary).toContainText('Manchester Probation Office')
    await IcsFeedbackPage.verifyFieldErrorOnPage(
      page,
      'didSessionTakePlaceAsPlanned',
      'Select yes if the session took place in person at this probation office',
    )
  })
})

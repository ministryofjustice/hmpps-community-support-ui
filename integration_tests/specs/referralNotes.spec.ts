import { expect, test } from '@playwright/test'
import type { CaseNoteBffResponseDto } from '@community-support-api'
import { login, loginDeliusUser, resetStubs } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import ReferralNotesPage from '../pages/referralNotesPage'
import ReferralNoteTypePage from '../pages/referralNoteTypePage'
import ReferralPathwaysPage from '../pages/referralPathwaysPage'
import { referralInformationInCommunity } from '../mockData/referralInformationData'
import ReferralCaseNoteDetailsPage from '../pages/referralCaseNoteDetailsPage'
import ReferralCheckYourAnswersPage from '../pages/referralCheckYourAnswersPage'
import DetailsOfNonContactActivityPage from '../pages/DetailsOfNonContactActivityPage'

test.describe('Referral Notes Journey', () => {
  const caseReference = 'AB1234CD'

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)
  })

  const caseNoteId = '11111111-1111-4111-8111-111111111111'
  const activityNoteId = '22222222-2222-4222-8222-222222222222'
  const caseNote: CaseNoteBffResponseDto = {
    pageTitle: 'View case note',
    heading: 'Case note details',
    backLink: { href: ReferralNotesPage.url(caseReference), text: 'Back to notes' },
    summaryList: {
      rows: [
        { key: { text: 'Note type' }, value: { text: 'Case note' } },
        { key: { text: 'Case note title' }, value: { text: 'Housing update' } },
        { key: { text: 'Case note details' }, value: { text: 'Full housing update, including the complete note.' } },
        { key: { text: 'Pathway' }, value: { html: 'Accommodation<br>Finances' } },
      ],
    },
  }
  const activityNote: CaseNoteBffResponseDto = {
    pageTitle: 'View non-contact activity note',
    heading: 'Non-contact activity details',
    backLink: caseNote.backLink,
    summaryList: {
      rows: [
        { key: { text: 'Note type' }, value: { text: 'Non-contact activity note' } },
        { key: { text: 'Activity title' }, value: { text: 'Contacted housing provider' } },
        { key: { text: 'Activity details' }, value: { text: 'Discussed <housing> & next steps.' } },
        { key: { text: 'How long it took' }, value: { text: '1 hour 30 minutes' } },
      ],
    },
  }

  test('opens the selected case note and non-contact activity from their own details links', async ({ page }) => {
    await communitySupport.stubGetReferralNotes(
      {
        fullName: 'John Smith',
        notesAndNonContactSessions: {
          content: [
            {
              id: caseNoteId,
              noteType: 'CASE_NOTE',
              createdAt: '4 December 2026',
              createdBy: 'Jane Smith',
              title: 'Housing update',
              details: 'Full housing update...',
              detailsTruncated: true,
            },
            {
              id: activityNoteId,
              noteType: 'NON_CONTACT_SESSION',
              createdAt: '3 December 2026',
              createdBy: 'Jane Smith',
              title: 'Contacted housing provider',
              details: 'Discussed housing and next steps.',
              detailsTruncated: false,
            },
          ],
          page: 0,
          size: 25,
          totalElements: 2,
          totalPages: 1,
        },
      },
      caseReference,
    )
    await communitySupport.stubGetCaseNote(caseNote, caseReference, caseNoteId)
    await communitySupport.stubGetCaseNote(activityNote, caseReference, activityNoteId)
    await page.goto(ReferralNotesPage.url(caseReference))

    const notesPage = new ReferralNotesPage(page)
    const rows = notesPage.notesTable.locator('tbody tr')
    await expect(rows.nth(0).getByRole('link', { name: 'View details' })).toHaveAttribute(
      'href',
      `${ReferralNotesPage.url(caseReference)}/${caseNoteId}`,
    )
    await rows.nth(0).getByRole('link', { name: 'View details' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(caseNote.heading)
    await expect(page).toHaveTitle(/View case note/)
    await expect(page.locator('.govuk-summary-list__value')).toHaveText([
      'Case note',
      'Housing update',
      'Full housing update, including the complete note.',
      'AccommodationFinances',
    ])
    await expect(page.getByRole('link', { name: 'Back to notes' })).toHaveAttribute('href', caseNote.backLink.href)
    await page.getByRole('link', { name: 'Back to notes' }).click()

    await rows.nth(0).getByText('Housing update', { exact: true }).click()
    await rows.nth(0).getByRole('link', { name: 'Read full note' }).click()
    await expect(page).toHaveURL(`${ReferralNotesPage.url(caseReference)}/${caseNoteId}`)
    await expect(page.locator('.govuk-summary-list')).toContainText('including the complete note.')
    await page.getByRole('link', { name: 'Back to notes' }).click()

    await expect(rows.nth(1).getByRole('link', { name: 'Read full note' })).toHaveCount(0)
    await rows.nth(1).getByRole('link', { name: 'View details' }).click()
    await expect(page).toHaveURL(`${ReferralNotesPage.url(caseReference)}/${activityNoteId}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(activityNote.heading)
    await expect(page.locator('.govuk-summary-list__value')).toHaveText([
      'Non-contact activity note',
      'Contacted housing provider',
      'Discussed <housing> & next steps.',
      '1 hour 30 minutes',
    ])
  })

  test('opens a note directly without starting the note-creation journey', async ({ page }) => {
    await communitySupport.stubGetCaseNote(caseNote, caseReference, caseNoteId)

    const response = await page.goto(`${ReferralNotesPage.url(caseReference)}/${caseNoteId}`)

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(caseNote.heading)
    await expect(page.getByRole('link', { name: 'Back to notes' })).toBeVisible()
  })

  for (const httpStatus of [404, 500]) {
    test(`uses standard error handling when the note endpoint returns ${httpStatus}`, async ({ page }) => {
      await communitySupport.stubGetCaseNote(caseNote, caseReference, caseNoteId, httpStatus)

      const response = await page.goto(`${ReferralNotesPage.url(caseReference)}/${caseNoteId}`)

      expect(response?.status()).toBe(httpStatus)
      await expect(page.locator('.govuk-summary-list')).toHaveCount(0)
    })
  }

  test('creates a case note through the notes, note type, pathway and details pages', async ({ page }) => {
    await communitySupport.stubGetReferralNotes(
      {
        fullName: 'John Smith',
        notesAndNonContactSessions: { content: [], page: 0, size: 25, totalElements: 0, totalPages: 0 },
      },
      caseReference,
    )
    await communitySupport.stubGetReferralInformation(200, caseReference, referralInformationInCommunity)
    await communitySupport.stubGetReferralPathways(
      {
        pathways: [
          { id: '8f0d6a2e-1b7c-4c4e-9a53-3c1f2b9e0a11', title: 'Accommodation' },
          { id: '2c9e4b7a-5d3f-4e8a-8b21-7a6f0c1d2e22', title: 'Employment' },
        ],
      },
      caseReference,
    )
    await page.goto(ReferralNotesPage.url(caseReference))

    await test.step('Start creating Note', async () => {
      const notesPage = new ReferralNotesPage(page)
      await notesPage.verifyOnPage()
      await notesPage.addNoteButton.click()
    })

    await test.step('Select Case Note', async () => {
      const noteTypePage = new ReferralNoteTypePage(page)
      await noteTypePage.verifyOnPage()
      await noteTypePage.selectCaseNote()
      await noteTypePage.continue()
    })

    await test.step('Select pathway', async () => {
      const pathwaysPage = new ReferralPathwaysPage(page)
      await pathwaysPage.verifyCaseNoteOnPage()
      await expect(pathwaysPage.pathwayCheckbox('Accommodation')).toBeVisible()
      await expect(pathwaysPage.pathwayCheckbox('Employment')).toBeVisible()
      await pathwaysPage.pathwayCheckbox('Accommodation').check()
      await pathwaysPage.continue()
    })

    await test.step('Add details', async () => {
      const caseNoteDetailsPage = new ReferralCaseNoteDetailsPage(page)
      await caseNoteDetailsPage.verifyOnPage()
      await expect(caseNoteDetailsPage.backLink).toHaveAttribute('href', ReferralPathwaysPage.url(caseReference))
      await caseNoteDetailsPage.titleInput.fill('Case note title')
      await caseNoteDetailsPage.detailsInput.fill('Case note details')
      await caseNoteDetailsPage.shouldNotify()
      await caseNoteDetailsPage.continue()
    })

    await test.step('Check your answers', async () => {
      const checkYourAnswersPage = new ReferralCheckYourAnswersPage(page)
      await checkYourAnswersPage.verifyOnPage()
      await expect(checkYourAnswersPage.summaryValue('Pathway')).toHaveText('Accommodation')
      await expect(checkYourAnswersPage.summaryValue('Send an email')).toHaveText('Yes')
      await expect(checkYourAnswersPage.backLink).toHaveAttribute(
        'href',
        ReferralCaseNoteDetailsPage.url(caseReference),
      )

      await communitySupport.stubSubmitCaseNote(caseReference, {
        title: 'Case note title',
        details: 'Case note details',
        shouldNotify: true,
        pathways: ['8f0d6a2e-1b7c-4c4e-9a53-3c1f2b9e0a11'],
      })
      await checkYourAnswersPage.submit()
    })

    await test.step('Notes page shows success banner', async () => {
      await expect(page).toHaveURL(ReferralNotesPage.url(caseReference))
      const notesPage = new ReferralNotesPage(page)
      await expect(notesPage.caseNoteSubmittedBanner).toBeVisible()
    })
  })

  test('creates a non-contact activity note through the notes, note type, pathway, details and check your answers pages', async ({
    page,
  }) => {
    await communitySupport.stubGetReferralNotes(
      {
        fullName: 'John Smith',
        notesAndNonContactSessions: { content: [], page: 0, size: 25, totalElements: 0, totalPages: 0 },
      },
      caseReference,
    )
    await communitySupport.stubGetReferralInformation(200, caseReference, referralInformationInCommunity)
    await communitySupport.stubGetReferralPathways(
      {
        pathways: [
          { id: '8f0d6a2e-1b7c-4c4e-9a53-3c1f2b9e0a11', title: 'Accommodation' },
          { id: '2c9e4b7a-5d3f-4e8a-8b21-7a6f0c1d2e22', title: 'Employment' },
        ],
      },
      caseReference,
    )
    await page.goto(ReferralNotesPage.url(caseReference))

    await test.step('Start creating Note', async () => {
      const notesPage = new ReferralNotesPage(page)
      await notesPage.verifyOnPage()
      await notesPage.addNoteButton.click()
    })

    await test.step('Select non-contact activity', async () => {
      const noteTypePage = new ReferralNoteTypePage(page)
      await noteTypePage.verifyOnPage()
      await noteTypePage.selectNonContactActivity()
      await noteTypePage.continue()
    })

    await test.step('Select pathway', async () => {
      const pathwaysPage = new ReferralPathwaysPage(page)
      await pathwaysPage.verifyNonContactSessionOnPage()
      await expect(pathwaysPage.pathwayCheckbox('Accommodation')).toBeVisible()
      await expect(pathwaysPage.pathwayCheckbox('Employment')).toBeVisible()
      await pathwaysPage.selectOption('Employment')
      await pathwaysPage.continue()
    })

    await test.step('Complete activity details', async () => {
      const pom = new DetailsOfNonContactActivityPage(page)
      await pom.verifyOnPage()
      await pom.clickContinue()
      await expect(pom.getErrorBanner()).toBeVisible()
      await expect(pom.getErrorBanner().getByRole('link', { name: 'Enter how long it took', exact: true })).toHaveCount(
        1,
      )

      await pom.completeForm({
        date: '30/11/2026',
        hour: '1',
        minute: '30',
        title: 'Activity Title',
        details: 'Aenean ut faucibus ante. Integer faucibus dolor vel eleifend volutpat.',
      })
      await pom.clickContinue()
    })

    await test.step('Check your answers', async () => {
      const checkYourAnswersPage = new ReferralCheckYourAnswersPage(page)
      await checkYourAnswersPage.verifyOnPage()
      await expect(checkYourAnswersPage.summaryValue('Note type')).toHaveText('Non-contact activity note')
      await expect(checkYourAnswersPage.summaryValue('Pathway')).toHaveText('Employment')
      await expect(checkYourAnswersPage.summaryValue('Date')).toHaveText('Monday 30 November 2026')
      await expect(checkYourAnswersPage.summaryValue('How long it took')).toHaveText('1 hour 30 minutes')
      await expect(checkYourAnswersPage.summaryValue('Activity title')).toHaveText('Activity Title')
      await expect(checkYourAnswersPage.summaryValue('Activity details')).toHaveText(
        'Aenean ut faucibus ante. Integer faucibus dolor vel eleifend volutpat.',
      )
      await expect(checkYourAnswersPage.backLink).toHaveAttribute(
        'href',
        DetailsOfNonContactActivityPage.url(caseReference),
      )

      await communitySupport.stubSubmitNonContactSession(caseReference, {
        title: 'Activity Title',
        details: 'Aenean ut faucibus ante. Integer faucibus dolor vel eleifend volutpat.',
        startDate: '2026-11-30T00:00:00.000Z',
        durationHours: 1,
        durationMinutes: 30,
        pathways: ['2c9e4b7a-5d3f-4e8a-8b21-7a6f0c1d2e22'],
      })
      await checkYourAnswersPage.submit()
    })

    await test.step('Notes page shows non-contact success banner', async () => {
      await expect(page).toHaveURL(ReferralNotesPage.url(caseReference))
      const notesPage = new ReferralNotesPage(page)
      await expect(notesPage.caseNoteSubmittedBanner).toContainText('You added a non-contact activity note')
    })
  })
})

test.describe('Referral Notes Page as Probation Practitioner', () => {
  const caseReference = 'AB1234CD'

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await loginDeliusUser(page)
  })

  test('creates a case note as a probation practitioner through the notes and details pages', async ({ page }) => {
    await communitySupport.stubGetReferralNotes(
      {
        fullName: 'John Smith',
        notesAndNonContactSessions: { content: [], page: 0, size: 25, totalElements: 0, totalPages: 0 },
      },
      caseReference,
    )
    await communitySupport.stubGetReferralInformation(200, caseReference, referralInformationInCommunity)
    await communitySupport.stubGetReferralPathways(
      {
        pathways: [
          { id: '8f0d6a2e-1b7c-4c4e-9a53-3c1f2b9e0a11', title: 'Accommodation' },
          { id: '2c9e4b7a-5d3f-4e8a-8b21-7a6f0c1d2e22', title: 'Employment' },
        ],
      },
      caseReference,
    )
    await page.goto(ReferralNotesPage.url(caseReference))

    await test.step('Start creating Note', async () => {
      const notesPage = new ReferralNotesPage(page)
      await notesPage.verifyOnPage()
      await notesPage.addNoteButton.click()
    })

    await test.step('Add details', async () => {
      const caseNoteDetailsPage = new ReferralCaseNoteDetailsPage(page)
      await caseNoteDetailsPage.verifyOnPage(true)
      await expect(caseNoteDetailsPage.backLink).toHaveAttribute('href', ReferralNotesPage.url(caseReference))

      await caseNoteDetailsPage.titleInput.fill('Case note title')
      await caseNoteDetailsPage.detailsInput.fill('Case note details')
      await caseNoteDetailsPage.continue()
    })

    await test.step('Check your answers', async () => {
      const checkYourAnswersPage = new ReferralCheckYourAnswersPage(page)
      await checkYourAnswersPage.verifyOnPage()
      await expect(checkYourAnswersPage.backLink).toHaveAttribute(
        'href',
        ReferralCaseNoteDetailsPage.url(caseReference),
      )

      await communitySupport.stubSubmitCaseNote(caseReference, {
        title: 'Case note title',
        details: 'Case note details',
        shouldNotify: false,
        pathways: [],
      })
      await checkYourAnswersPage.submit()
    })

    await test.step('Notes page shows success banner', async () => {
      await expect(page).toHaveURL(ReferralNotesPage.url(caseReference))
      const notesPage = new ReferralNotesPage(page)
      await expect(notesPage.caseNoteSubmittedBanner).toBeVisible()
    })
  })
})

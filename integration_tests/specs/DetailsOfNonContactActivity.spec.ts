import { expect, test } from '@playwright/test'
import { login, resetStubs } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import ReferralNotesPage from '../pages/referralNotesPage'
import ReferralNoteTypePage from '../pages/referralNoteTypePage'
import ReferralPathwaysPage from '../pages/referralPathwaysPage'
import { referralInformationInCommunity } from '../mockData/referralInformationData'
import DetailsOfNonContactActivityPage from '../pages/DetailsOfNonContactActivityPage'

test.describe('Referral Notes Page', () => {
  const caseReference = 'AB1234CD'

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await page.goto('/')
    await login(page)

    test.step('creates a non-contact activity note', async () => {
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
    })
  })

  test('Show error banner', async ({ page }) => {
    await test.step('fill out form incorrectly', async () => {
      const pom = new DetailsOfNonContactActivityPage(page)
      await pom.completeForm({
        date: '',
        hour: '',
        minute: '',
        title: '',
        details: '',
      })
      await pom.clickContinue()
    })
    await test.step('check for banner', async () => {
      const pom = new DetailsOfNonContactActivityPage(page)
      await pom.completeForm({
        date: '',
        hour: '',
        minute: '',
        title: '',
        details: '',
      })
      await pom.clickContinue()
      await await expect(pom.getErrorBanner()).toBeVisible()
    })
  })
})

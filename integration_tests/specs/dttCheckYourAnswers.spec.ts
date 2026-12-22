import { expect, Page, test } from '@playwright/test'
import { login, resetStubs } from '../testUtils'
import communitySupport from '../mockApis/communitySupport'
import { getMatchingRequests } from '../mockApis/wiremock'
import DttCheckYourAnswersPage from '../pages/DttCheckYourAnswersPage'
import {
  caseReference,
  choiceQuestionId,
  dttCheckAnswers,
  dttGroups,
  highAnswerId,
  lowAnswerId,
  textQuestionId,
  versionId,
} from '../../server/testutils/dttData'
import pageRoutes from '../../server/routes/pageRoutes'

const startUrl = pageRoutes.reports.justiceCapitalSurveyStart.url({ caseReference })
const reviewUrl = DttCheckYourAnswersPage.url(caseReference)
const text = '<script>alert("unsafe")</script>\nMore details'
const payload = (possibleAnswerId = highAnswerId) => ({
  versionId,
  answers: [
    { questionId: choiceQuestionId, possibleAnswerId },
    { questionId: textQuestionId, freeText: text.replace(/\n/g, '\r\n') },
  ],
})

async function completeSurvey(page: Page) {
  await page.goto(startUrl)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Select how you feel', exact: true })).toBeVisible()
  await page.getByRole('radio', { name: 'Very good', exact: true }).check()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page).toHaveURL(`/referral/${caseReference}/report/jcs/7`)
  await page.getByRole('textbox', { name: 'Tell us more', exact: true }).fill(text)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page).toHaveURL(reviewUrl)
}

test.describe('DTT check your answers', () => {
  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await communitySupport.stubDttStart(caseReference)
    await communitySupport.stubDttCheckAnswers(caseReference, dttCheckAnswers)
    await Promise.all(dttGroups.map(group => communitySupport.stubDttQuestions(caseReference, group.ordinal, group)))
    await login(page)
  })

  test('reviews, edits a section and submits the exact payload once', async ({ page }) => {
    await completeSurvey(page)
    const reviewPage = new DttCheckYourAnswersPage(page)
    await reviewPage.verifyOnPage()
    await expect(reviewPage.summaryValue('How do you feel?')).toHaveText('Very good')
    await expect(reviewPage.summaryValue('Tell us more')).toHaveText(text, { useInnerText: true })
    await expect(page.locator('main')).not.toContainText(highAnswerId)
    await expect(page.locator('.govuk-summary-list script')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveAttribute(
      'href',
      `/referral/${caseReference}/report/jcs/7?change=true`,
    )
    await page.setViewportSize({ width: 375, height: 812 })
    await expect(reviewPage.summaryValue('Tell us more')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
    await page.setViewportSize({ width: 1280, height: 720 })

    await reviewPage.change('Wellbeing')
    await expect(page.getByRole('radio', { name: 'Very good', exact: true })).toBeChecked()
    await page.getByRole('radio', { name: 'Not good', exact: true }).check()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page).toHaveURL(reviewUrl)
    await expect(reviewPage.summaryValue('How do you feel?')).toHaveText('Not good')
    await expect(reviewPage.summaryValue('Tell us more')).toHaveText(text, { useInnerText: true })

    await reviewPage.change('Personal capital')
    await page.getByRole('textbox', { name: 'Tell us more', exact: true }).fill('')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page).toHaveURL(`/referral/${caseReference}/report/jcs/7?change=true`)
    await expect(page.getByRole('link', { name: 'Enter more details', exact: true })).toBeVisible()
    await page.getByRole('textbox', { name: 'Tell us more', exact: true }).fill(text)
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page).toHaveURL(reviewUrl)

    await communitySupport.stubDttSubmission(caseReference, payload(lowAnswerId))
    await reviewPage.submit()
    await expect(page).toHaveURL(`/referral/${caseReference}/reports`)
    const successBanner = page.getByRole('region', { name: 'success: Justice capital survey submitted', exact: true })
    await expect(successBanner).toBeVisible()
    await successBanner.getByRole('button', { name: 'Dismiss', exact: true }).click()
    await expect(successBanner).toHaveCount(0)
    await page.reload()
    await expect(successBanner).toHaveCount(0)
    await page.goto(reviewUrl)
    await expect(page).toHaveURL(startUrl)
    const requests = await getMatchingRequests({
      method: 'POST',
      urlPath: `/community-support/referral/${caseReference}/dtt/submissions`,
    })
    expect(requests.body.requests).toHaveLength(1)
    expect(JSON.parse(requests.body.requests[0].body)).toEqual(payload(lowAnswerId))
  })

  test('does not expose answers to a different referral and handles expired drafts', async ({ page }) => {
    await page.goto(reviewUrl)
    await expect(page).toHaveURL(startUrl)
    await expect(page.getByText('Your survey session has expired', { exact: false })).toBeVisible()
    await completeSurvey(page)
    await communitySupport.stubDttStart('OTHER')
    await page.goto(DttCheckYourAnswersPage.url('OTHER'))
    await expect(page).toHaveURL(pageRoutes.reports.justiceCapitalSurveyStart.url({ caseReference: 'OTHER' }))
    await expect(page.locator('main')).not.toContainText(text)
    await page.goto(reviewUrl)
    await new DttCheckYourAnswersPage(page).verifyOnPage()
  })

  test('retains the draft after backend rejection and permits a retry', async ({ page }) => {
    await completeSurvey(page)
    await communitySupport.stubDttSubmission(caseReference, payload(), 400)
    await new DttCheckYourAnswersPage(page).submit()
    await expect(page.getByRole('heading', { name: 'Check your answers', exact: true })).toHaveCount(0)
    await page.goto(reviewUrl)
    const reviewPage = new DttCheckYourAnswersPage(page)
    await reviewPage.verifyOnPage()
    await expect(reviewPage.summaryValue('Tell us more')).toHaveText(text, { useInnerText: true })
    await communitySupport.stubDttSubmission(caseReference, payload())
    await reviewPage.submit()
    await expect(
      page.getByRole('region', { name: 'success: Justice capital survey submitted', exact: true }),
    ).toBeVisible()
  })

  test('invalidates an old draft when the survey version changes', async ({ page }) => {
    await completeSurvey(page)
    await communitySupport.stubDttCheckAnswers(caseReference, {
      ...dttCheckAnswers,
      versionId: '77777777-7777-4777-8777-777777777777',
    })
    await page.reload()
    await expect(page).toHaveURL(startUrl)
    await expect(page.getByText('The survey questions have changed.', { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await expect(page.getByRole('radio', { name: 'Very good', exact: true })).not.toBeChecked()
  })
})

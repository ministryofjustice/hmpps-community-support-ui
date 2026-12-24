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
import dttSubmission from '../../server/testutils/dttSubmissionData'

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
    await communitySupport.stubGetReports(caseReference, { reports: [] })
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
    await communitySupport.stubGetDttSubmission(caseReference, dttSubmission.submissionId, dttSubmission)
    await page.getByRole('link', { name: 'View survey results', exact: true }).click()
    await expect(page).toHaveURL(
      pageRoutes.reports.submission.url({ caseReference, submissionId: dttSubmission.submissionId }),
    )
    await expect(page.getByRole('heading', { name: dttSubmission.heading, exact: true })).toBeVisible()
    await expect(page.locator('.govuk-summary-list__value')).toHaveText('8 out of 10')
    await page.getByRole('link', { name: 'Back to reports', exact: true }).click()
    await expect(page.getByRole('link', { name: 'View survey results', exact: true })).toHaveCount(0)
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

  test('lists backend reports after reload and opens the selected submission', async ({ page }) => {
    await communitySupport.stubGetReports(caseReference, {
      reports: [
        {
          id: dttSubmission.submissionId,
          type: 'Justice capital survey',
          createdAt: '2026-12-24T10:00:00Z',
        },
      ],
    })
    await communitySupport.stubGetDttSubmission(caseReference, dttSubmission.submissionId, dttSubmission)
    await page.goto(pageRoutes.reports.landing.url({ caseReference }))
    await page.reload()
    const table = page.getByRole('table', { name: 'Added reports' })
    await expect(table).toBeVisible()
    await expect(table).toContainText('Justice capital survey')
    await expect(table).toContainText('24 Dec 2026')
    await expect(page.getByText('There are no reports or surveys', { exact: true })).toHaveCount(0)
    await table.getByRole('link', { name: 'View report', exact: true }).click()
    await expect(page).toHaveURL(
      pageRoutes.reports.submission.url({ caseReference, submissionId: dttSubmission.submissionId }),
    )
    await expect(page.getByRole('heading', { name: dttSubmission.heading, exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Back to reports', exact: true }).click()
    await expect(table).toBeVisible()
  })

  test('renders an empty reports response without placeholder data', async ({ page }) => {
    await page.goto(pageRoutes.reports.landing.url({ caseReference }))
    await expect(page.getByText('There are no reports or surveys', { exact: true })).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Add report', exact: true })).toBeVisible()
  })

  test('does not silently show an empty list when reports retrieval fails', async ({ page }) => {
    await communitySupport.stubGetReports(caseReference, { reports: [] }, 400)
    await page.goto(pageRoutes.reports.landing.url({ caseReference }))
    await expect(page.getByText('There are no reports or surveys', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('table')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Reports', exact: true })).toHaveCount(0)
  })

  test('the submission success alert can still be dismissed', async ({ page }) => {
    await completeSurvey(page)
    await communitySupport.stubDttSubmission(caseReference, payload())
    await new DttCheckYourAnswersPage(page).submit()
    const successBanner = page.getByRole('region', { name: 'success: Justice capital survey submitted', exact: true })
    await expect(successBanner).toBeVisible()
    await successBanner.getByRole('button', { name: 'Dismiss', exact: true }).click()
    await expect(successBanner).toHaveCount(0)
    await page.reload()
    await expect(successBanner).toHaveCount(0)
    await page.goto(reviewUrl)
    await expect(page).toHaveURL(startUrl)
  })

  test('opens persisted results without a draft and renders safely on mobile', async ({ page }) => {
    const data = structuredClone(dttSubmission)
    data.summaryLists[0].rows[0].value = { text: '<script>unsafe</script>\nNext line' }
    data.summaryLists.push({
      title: 'Personal capital',
      rows: [
        {
          questionId: textQuestionId,
          key: { text: 'Personal score' },
          value: { text: '7 out of 10' },
        },
      ],
    })
    await communitySupport.stubGetDttSubmission(caseReference, data.submissionId, data)
    await page.goto(pageRoutes.reports.submission.url({ caseReference, submissionId: data.submissionId }))
    await expect(page).toHaveTitle(data.pageTitle)
    await expect(page.locator('h1')).toHaveText(data.heading)
    await expect(page.locator('.govuk-summary-card')).toHaveCount(2)
    await expect(page.locator('.govuk-summary-list__value').first()).toHaveText('<script>unsafe</script>\nNext line', {
      useInnerText: true,
    })
    await expect(page.locator('main script')).toHaveCount(0)
    await expect(page.locator('.govuk-summary-card').getByRole('link', { name: /^Change/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Submit answers' })).toHaveCount(0)
    await page.screenshot({ path: 'test_results/dtt-submission-desktop.png', fullPage: true })
    await page.setViewportSize({ width: 375, height: 812 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
    await page.screenshot({ path: 'test_results/dtt-submission-mobile.png', fullPage: true })
    await page.getByRole('link', { name: 'Back to reports', exact: true }).click()
    await expect(page).toHaveURL(pageRoutes.reports.landing.url({ caseReference }))
  })

  test('does not render results when the submission is missing or belongs to another referral', async ({ page }) => {
    await communitySupport.stubGetDttSubmission('OTHER', dttSubmission.submissionId, dttSubmission, 404)
    const response = await page.goto(
      pageRoutes.reports.submission.url({ caseReference: 'OTHER', submissionId: dttSubmission.submissionId }),
    )
    expect(response?.status()).toBe(404)
    await expect(page.locator('.govuk-summary-card')).toHaveCount(0)
    await expect(page.getByText('8 out of 10', { exact: true })).toHaveCount(0)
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

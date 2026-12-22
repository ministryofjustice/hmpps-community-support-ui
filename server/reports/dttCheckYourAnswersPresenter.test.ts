import nunjucks from 'nunjucks'
import DttCheckYourAnswersPresenter from './dttCheckYourAnswersPresenter'
import SurveyQuestionsPresenter from './surveyQuestionsPresenter'
import { buildDttReview } from './dttReview'
import { caseReference, dttCheckAnswers, dttDraft, dttGroups, highAnswerId, textQuestionId } from '../testutils/dttData'

describe('DttCheckYourAnswersPresenter', () => {
  const review = buildDttReview(dttCheckAnswers, dttGroups)
  const presenter = new DttCheckYourAnswersPresenter(caseReference, review, dttDraft.answers)

  it('builds summary cards with readable answers and accessible section change links', () => {
    const model = presenter.buildViewModel()
    expect(model.summaryLists[0].rows[0].value).toEqual({
      text: 'Very good',
      classes: 'dtt-answer govuk-!-width-one-third',
    })
    model.summaryLists.forEach(summary => {
      summary.rows.forEach(row => {
        expect(row.key.classes).toContain('govuk-!-width-two-thirds')
        expect(row.value.classes).toContain('govuk-!-width-one-third')
      })
    })
    expect(model.summaryLists[0].card.actions.items[0]).toEqual({
      href: `/referral/${caseReference}/report/jcs/1?change=true`,
      text: 'Change',
    })
    expect(model.summaryLists[1].card.actions.items[0].href).toBe(`/referral/${caseReference}/report/jcs/7?change=true`)
    expect(model.backLink.href).toBe(`/referral/${caseReference}/report/jcs/7?change=true`)
    expect(model.submitHref).toBe(`/referral/${caseReference}/report/jcs/check-your-answers`)
    expect(model.navBar.items.find(item => item.active).text).toBe('Reports')
  })

  it('renders escaped free text, summary headings, CSRF field and submit action', () => {
    const text = '<script>alert("unsafe")</script>\nNext line'
    const environment = new nunjucks.Environment(
      new nunjucks.FileSystemLoader([
        'server/views',
        'node_modules/govuk-frontend/dist/',
        'node_modules/@ministryofjustice/frontend/',
      ]),
      { autoescape: true },
    )
    environment.addFilter('assetMap', (url: string) => url)
    const model = new DttCheckYourAnswersPresenter(caseReference, review, [
      dttDraft.answers[0],
      { questionId: textQuestionId, response: text },
    ]).buildViewModel()
    const html = environment.render(`${presenter.getTemplatePath()}.njk`, { content: model, csrfToken: 'csrf-token' })
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<script>alert')
    expect(html).not.toContain(highAnswerId)
    expect(html).toContain('Next line')
    expect(html).toContain('<br>Next line</span>')
    expect(html).toContain('value="csrf-token"')
    expect(html).toContain('Submit answers')
    expect(html).toContain('govuk-summary-card__title')
    expect(html).toContain('<h1 class="govuk-heading-l">Now submit the survey</h1>')
    expect(html).toContain('We’ll use these answers to generate a survey report with results and scores.')
  })

  it.each(['\n', '\r\n', '\r'])('preserves answer line breaks (%j) without template whitespace', newline => {
    const model = new DttCheckYourAnswersPresenter(caseReference, review, [
      dttDraft.answers[0],
      { questionId: textQuestionId, response: `First & <second>${newline}Next line` },
    ]).buildViewModel()

    expect(model.summaryLists[1].rows[0].value).toEqual({
      html: '<span>First &amp; &lt;second&gt;<br>Next line</span>',
      classes: 'dtt-answer govuk-!-width-one-third',
    })
  })

  it('preselects saved radio answers and returns from section edits to review', () => {
    const model = new SurveyQuestionsPresenter(
      caseReference,
      dttGroups[0],
      {
        [dttGroups[0].questions[0].id]: highAnswerId,
      },
      {},
      true,
    ).buildViewModel()
    expect(model.questions[0]).toMatchObject({ items: [{ checked: false }, { checked: true }] })
    expect(model.backLink.href).toBe(`/referral/${caseReference}/report/jcs/check-your-answers`)
  })
})

import nunjucks from 'nunjucks'
import DttSubmissionPresenter from './dttSubmissionPresenter'
import submission from '../testutils/dttSubmissionData'

describe('DttSubmissionPresenter', () => {
  it('uses backend headings and summaries without adding change actions', () => {
    const model = new DttSubmissionPresenter('CASE/1', submission).buildViewModel()
    expect(model.pageTitle).toBe(submission.pageTitle)
    expect(model.title).toBe(submission.title)
    expect(model.heading).toBe(submission.heading)
    expect(model.backLink).toEqual({ text: 'Back to reports', href: '/referral/CASE%2F1/reports' })
    expect(model.navBar.items.find(item => item.active).text).toBe('Reports')
    expect(model.subNavigationArgs).toEqual({
      label: submission.title,
      items: [
        {
          href: '/referral/CASE%2F1/report/jcs/submissions/66666666-6666-4666-8666-666666666666',
          text: submission.title,
          active: true,
        },
      ],
    })
    expect(model.summaryLists[0]).toEqual({
      card: { title: { text: 'Wellbeing' } },
      rows: [
        {
          key: { text: 'Wellbeing score', classes: 'govuk-!-width-two-thirds' },
          value: { html: '<span>8 out of 10</span>', classes: 'dtt-answer govuk-!-width-one-third' },
        },
      ],
    })
  })

  it('renders escaped text with line breaks and supports BFF-provided formatted values', () => {
    const data = structuredClone(submission)
    data.summaryLists[0].rows[0].value = { text: '<script>unsafe</script>\r\nNext line' }
    data.summaryLists.push({
      title: 'Details',
      rows: [
        {
          questionId: 'question-2',
          key: { text: 'Interpretation' },
          value: { html: '<strong>High</strong>' },
        },
      ],
    })
    const presenter = new DttSubmissionPresenter('CASE1', data)
    const environment = new nunjucks.Environment(
      new nunjucks.FileSystemLoader([
        'server/views',
        'node_modules/govuk-frontend/dist/',
        'node_modules/@ministryofjustice/frontend/',
      ]),
      { autoescape: true },
    )
    environment.addFilter('assetMap', (url: string) => url)
    const html = environment.render(`${presenter.getTemplatePath()}.njk`, { content: presenter.buildViewModel() })
    expect(html).toContain('<h1 class="govuk-heading-l">Survey results</h1>')
    expect(html).toContain('class="moj-side-navigation"')
    expect(html).toContain('aria-current="location"')
    expect(html).not.toContain('govuk-caption-l')
    expect(html).toContain('&lt;script&gt;unsafe&lt;/script&gt;<br>Next line')
    expect(html).not.toContain('<script>unsafe')
    expect(html).toContain('<strong>High</strong>')
    expect(html).not.toContain('govuk-summary-card__actions')
    expect(html).not.toContain('<form')
  })

  it('supports an empty set of result sections', () => {
    expect(
      new DttSubmissionPresenter('CASE1', { ...submission, summaryLists: [] }).buildViewModel().summaryLists,
    ).toEqual([])
  })
})

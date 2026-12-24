import nunjucks from 'nunjucks'
import ReportsPresenter from './reportsPresenter'

describe('ReportsPresenter', () => {
  const environment = new nunjucks.Environment(
    new nunjucks.FileSystemLoader([
      'server/views',
      'node_modules/govuk-frontend/dist/',
      'node_modules/@ministryofjustice/frontend/',
    ]),
    { autoescape: true },
  )
  environment.addFilter('assetMap', (url: string) => url)

  it('renders actual report types, ISO dates and submission links for a populated response', () => {
    const presenter = new ReportsPresenter('CASE/1', {
      reports: [
        { id: 'submission?1', type: 'Justice capital survey', createdAt: '2026-12-24T10:00:00Z' },
        { id: 'submission-2', type: 'Another survey', createdAt: '2026-12-23T12:00:00Z' },
      ],
    })
    const model = presenter.buildViewModel()
    expect(model.hasReports).toBe(true)
    if (!model.hasReports) throw new Error('Expected report table')
    expect(model.table.rows).toHaveLength(2)
    expect(model.table.rows[0][1]).toEqual({ text: '24 Dec 2026' })
    expect(model.table.rows[0][2]).toEqual({
      html: '<a class="govuk-link" href="/referral/CASE%2F1/report/jcs/submissions/submission%3F1">View report</a>',
    })
    const html = environment.render(`${presenter.getTemplatePath()}.njk`, { content: model })
    expect(html).toContain('Justice capital survey')
    expect(html).toContain('Another survey')
    expect(html).toContain('24 Dec 2026')
    expect(html).toContain('/referral/CASE%2F1/report/jcs/submissions/submission%3F1')
    expect(html).not.toContain('There are no reports or surveys')
  })

  it('renders the empty state only when the backend returns no reports', () => {
    const presenter = new ReportsPresenter('EX1234CD', { reports: [] })
    expect(presenter.buildViewModel()).toMatchObject({
      hasReports: false,
      noReportsMessage: 'There are no reports or surveys',
    })
    const html = environment.render(`${presenter.getTemplatePath()}.njk`, { content: presenter.buildViewModel() })
    expect(html).toContain('There are no reports or surveys')
    expect(html).not.toContain('<table')
  })

  it('escapes report types rather than interpreting them as HTML', () => {
    const presenter = new ReportsPresenter('CASE1', {
      reports: [{ id: 'id', type: '<script>unsafe</script>', createdAt: '2026-12-24T10:00:00Z' }],
    })
    const html = environment.render(`${presenter.getTemplatePath()}.njk`, { content: presenter.buildViewModel() })
    expect(html).toContain('&lt;script&gt;unsafe&lt;/script&gt;')
    expect(html).not.toContain('<script>unsafe')
  })
})

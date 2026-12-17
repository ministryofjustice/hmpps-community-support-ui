import SentenceSelectionPresenter from './SentenceSelectionPresenter'

describe('SentenceSelectionPresenter', () => {
  it('uses the service days page as its back link', () => {
    const presenter = new SentenceSelectionPresenter(null, { list: [], messages: {} })

    expect(presenter.buildViewModel().backLink).toEqual({ href: '/referral/task-list/service-days' })
  })
})

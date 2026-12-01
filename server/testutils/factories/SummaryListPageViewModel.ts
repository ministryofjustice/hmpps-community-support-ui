import { Factory } from 'fishery'
import { SummaryListPageViewModel } from '../../presenter/summaryListPagePresenter'

class SummaryListPageViewModelFactory extends Factory<SummaryListPageViewModel> {}

export default SummaryListPageViewModelFactory.define(() => ({
  pageTitle: 'Example details',
  heading: 'Example details',
  backLink: { href: '/previous-page' },
  summaryList: {
    rows: [{ key: { text: 'Name' }, value: { text: 'Some Guy' } }],
  },
}))

import { Response } from 'express'
import { globalContent } from '../../../assets/content/GlobalContent'
import ReferralLayoutPresenter, { ReferralNavigationValues } from './referralLayoutPresenter'

class TestReferralLayoutPresenter extends ReferralLayoutPresenter<{ title: string }> {
  constructor(activePage: ReferralNavigationValues, referralId: string) {
    super(activePage, referralId)
  }

  protected buildViewModel(): { title: string } {
    return { title: this.globalContent().landing.pageHeader }
  }

  protected getTemplatePath(): string {
    return 'referral/test'
  }
}

describe('ReferralLayoutPresenter', () => {
  const content = globalContent.referral.id.page

  describe('getMojSubNavigationArgs', () => {
    it('builds the shared navigation with Action Plan immediately after Progress', () => {
      const presenter = new TestReferralLayoutPresenter(ReferralNavigationValues.actionPlanTab, 'AB1234CD')

      expect(presenter.getMojSubNavigationArgs(content)).toEqual({
        label: 'Sub navigation',
        items: [
          { href: '/referral-details/AB1234CD', text: 'Case details', active: false },
          { href: '/progress/AB1234CD', text: 'Progress', active: false },
          { href: '/referral/AB1234CD/action-plan', text: 'Action Plan', active: true },
          { href: '/referral/AB1234CD/appointments', text: 'Appointments', active: false },
          { href: '/referral/AB1234CD/notes', text: 'Notes', active: false },
          { href: `/referral/AB1234CD/reports`, text: 'Reports', active: false },
          { href: '#', text: 'Change log', active: false },
        ],
      })
    })

    it('takes the label and tab text from the content', () => {
      const presenter = new TestReferralLayoutPresenter(ReferralNavigationValues.actionPlanTab, 'AB1234CD')

      const args = presenter.getMojSubNavigationArgs({
        subNavigationLabel: 'Custom label',
        subNavItems: [{ id: 'actionPlan', text: 'Custom tab', href: '/custom/{{ id }}/path' }],
      })

      expect(args.label).toBe('Custom label')
      expect(args.items[0].text).toBe('Custom tab')
      expect(args.items[0].href).toBe('/custom/AB1234CD/path')
    })

    it('encodes reserved characters, preserves empty identifiers and does not mutate shared navigation', () => {
      const before = structuredClone(content)
      const raw = new TestReferralLayoutPresenter(ReferralNavigationValues.progressTab, 'ref /%$&')
      const empty = new TestReferralLayoutPresenter(ReferralNavigationValues.progressTab, '')

      expect(raw.getMojSubNavigationArgs().items.map(item => item.href)).toEqual([
        '/referral-details/ref%20%2F%25%24%26',
        '/progress/ref%20%2F%25%24%26',
        '/referral/ref%20%2F%25%24%26/action-plan',
        '/referral/ref%20%2F%25%24%26/appointments',
        '/referral/ref%20%2F%25%24%26/notes',
        '/referral/ref%20%2F%25%24%26/reports',
        '#',
      ])
      expect(empty.getMojSubNavigationArgs().items[1].href).toBe('/progress/')
      expect(
        new TestReferralLayoutPresenter(ReferralNavigationValues.progressTab, 'OTHER').getMojSubNavigationArgs()
          .items[1].href,
      ).toBe('/progress/OTHER')
      expect(content).toEqual(before)
    })

    it('uses registry routes for copied default items but preserves explicit customized items', () => {
      const presenter = new TestReferralLayoutPresenter(ReferralNavigationValues.progressTab, 'CASE/1')
      const customContent = structuredClone(content)
      customContent.subNavItems[2].href = '/custom/{{ id }}/path'

      const { items } = presenter.getMojSubNavigationArgs(customContent)

      expect(items[1].href).toBe('/progress/CASE%2F1')
      expect(items[2].href).toBe('/custom/CASE/1/path')
      expect(content.subNavItems[2].href).toBe('/referral/{{ id }}/action-plan')
    })

    it('marks the action plan item as inactive when another page is active', () => {
      const presenter = new TestReferralLayoutPresenter('somethingElse' as ReferralNavigationValues, 'AB1234CD')

      expect(presenter.getMojSubNavigationArgs(content).items.every(item => !item.active)).toBe(true)
    })

    it.each(Object.values(ReferralNavigationValues))('marks only %s as active', activePage => {
      const presenter = new TestReferralLayoutPresenter(activePage, 'AB1234CD')
      const { items } = presenter.getMojSubNavigationArgs()

      expect(items.filter(item => item.active)).toHaveLength(1)
      expect(items.findIndex(item => item.active)).toBe(content.subNavItems.findIndex(item => item.id === activePage))
    })

    it('hides Progress, Action Plan and Appointments for unassigned referrals', () => {
      const presenter = new TestReferralLayoutPresenter(ReferralNavigationValues.caseDetailsTab, 'AB1234CD')

      expect(presenter.getMojSubNavigationArgs(content, false).items).toEqual([
        { href: '/referral-details/AB1234CD', text: 'Case details', active: true },
        { href: '#', text: 'Change log', active: false },
      ])
    })
  })

  it('exposes the constructor arguments', () => {
    const presenter = new TestReferralLayoutPresenter(ReferralNavigationValues.actionPlanTab, 'AB1234CD')

    expect(presenter.activePage).toBe(ReferralNavigationValues.actionPlanTab)
    expect(presenter.referralId).toBe('AB1234CD')
  })

  it('renders through PresenterBase using the subclass template and view model', () => {
    const res = { render: jest.fn() } as unknown as Response

    new TestReferralLayoutPresenter(ReferralNavigationValues.actionPlanTab, 'AB1234CD').renderPage(res)

    expect(res.render).toHaveBeenCalledWith('referral/test', { content: { title: globalContent.landing.pageHeader } })
  })
})

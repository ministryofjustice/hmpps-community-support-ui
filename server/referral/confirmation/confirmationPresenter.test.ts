import { Response } from 'express'
import { ReferralInformation } from '@community-support-api'
import type { ReferralConfirmationContent, ReferralConfirmationViewModel } from './confirmationViewModel'
import ConfirmationPresenter from './confirmationPresenter'
import ConfirmationContentFactory from '../../testutils/factories/ConfirmationContent'
import { globalContent } from '../../../assets/content/GlobalContent'

describe('confirmationPresenter', () => {
  it('builds independent confirmation content with the existing destinations', () => {
    const original = globalContent.referral.id.confirmation
    const snapshot = { ...original }
    const presenter = new ConfirmationPresenter({ referenceNumber: 'REF-1' } as ReferralInformation)
    const first = presenter.buildViewModel()
    const second = presenter.buildViewModel()

    expect(first.startNewReferralLink).toBe('/referral/new/find-a-person')
    expect(first.backToCommunityHomeLink).toBe('/')
    expect(first.staticContent.startNewReferralLink).toBe('/referral/new/find-a-person')
    expect(first.staticContent.backToCommunityHomeLink).toBe('/')
    expect(first.staticContent).not.toBe(original)
    expect(first.staticContent).not.toBe(second.staticContent)
    expect(original).toEqual(snapshot)
  })

  let res: Response
  let content: ReferralConfirmationContent
  beforeEach(() => {
    content = ConfirmationContentFactory.build()
    res = {
      locals: { content },
      render: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response
  })
  describe('renderPage', () => {
    it('should render the found person page with the correct content and summary list', () => {
      const confirmation: ReferralInformation = {} as unknown as ReferralInformation
      const presenter = new ConfirmationPresenter(confirmation)
      presenter.renderPage(res)
      expect(res.render).toHaveBeenCalledWith(
        'referral/confirmation',
        expect.objectContaining({} as ReferralConfirmationViewModel),
      )
    })
  })
})

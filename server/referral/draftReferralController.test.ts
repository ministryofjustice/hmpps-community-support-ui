import { Request, Response } from 'express'
import { CheckDraftReferralDetailsDto, SentenceCandidate } from '@community-support-api'
import nunjucks from 'nunjucks'
import DraftReferralController from './draftReferralController'
import ReferralService from '../services/referralService'
import CheckReferralInformationPresenter from './check-referral-information/checkReferralInformationPresenter'
import SentenceSelectionPresenter from './OffenceSentence/SentenceSelectionPresenter'
import { ErrorMiddlewareErrors } from '../@types/express'

jest.mock('../services/referralService')
jest.mock('./check-referral-information/checkReferralInformationPresenter')

describe('DraftReferralController', () => {
  let referralService: jest.Mocked<ReferralService>
  let draftReferralController: DraftReferralController
  let req: Request
  let res: Response

  beforeEach(() => {
    referralService = {
      getCheckDraftReferralDetails: jest.fn(),
      submitReferralById: jest.fn(),
      updateServiceDaysPage: jest.fn(),
      updateOffenceSentencePage: jest.fn(),
      getSentenceCandidates: jest.fn(),
      selectSentence: jest.fn(),
      getOffenceSentencePage: jest.fn(),
    } as unknown as jest.Mocked<ReferralService>
    draftReferralController = new DraftReferralController(referralService)

    CheckReferralInformationPresenter.prototype.renderPage = jest.fn()

    req = {
      params: { referralId: 'referral123' },
      body: {},
      flash: jest.fn().mockReturnValue([]),
      url: '/referral/task-list/service-days',
      session: {},
    } as unknown as Request
    res = {
      locals: { user: { username: 'user1' }, errors: { list: [], messages: {} } },
      render: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response
  })

  describe('checkReferralInformation', () => {
    it('should redirect to find a person when there is no draft referral in session', async () => {
      await draftReferralController.checkReferralInformation(req, res)

      expect(res.redirect).toHaveBeenCalledWith('/referral/new/find-a-person')
      expect(referralService.getCheckDraftReferralDetails).not.toHaveBeenCalled()
    })

    it('should retrieve the draft referral details and render the page', async () => {
      req.session.draftReferralId = 'referral123'
      const draftReferralDetails = {} as CheckDraftReferralDetailsDto
      referralService.getCheckDraftReferralDetails.mockResolvedValue(draftReferralDetails)

      await draftReferralController.checkReferralInformation(req, res)

      expect(referralService.getCheckDraftReferralDetails).toHaveBeenCalledWith('referral123', 'user1')
      expect(CheckReferralInformationPresenter).toHaveBeenCalledWith(draftReferralDetails)
      expect(CheckReferralInformationPresenter.prototype.renderPage).toHaveBeenCalledWith(res)
    })
  })

  describe('submitReferralInformation', () => {
    it('should redirect to the confirmation page after submitting the referral', async () => {
      referralService.submitReferralById.mockResolvedValue({ referralId: 'submitted123', personId: 'person123' })

      await draftReferralController.submitReferralInformation(req, res)

      expect(referralService.submitReferralById).toHaveBeenCalledWith('referral123', 'user1')
      expect(res.redirect).toHaveBeenCalledWith('/referral/submitted123/confirmation')
    })

    it('should redirect to confirmation when the referral has already been submitted', async () => {
      referralService.submitReferralById.mockRejectedValue({ responseStatus: 409 })

      await draftReferralController.submitReferralInformation(req, res)

      expect(res.redirect).toHaveBeenCalledWith('/referral/referral123/confirmation')
    })
  })

  describe('updateServiceDaysPage', () => {
    it('should redirect to sentence selection after saving service days', async () => {
      req.body = { serviceDays: '12' }
      req.session.draftReferralId = 'referral123'
      referralService.updateServiceDaysPage.mockResolvedValue({ service_days: 12 })

      await draftReferralController.updateServiceDaysPage(req, res)

      expect(referralService.updateServiceDaysPage).toHaveBeenCalledWith('referral123', { service_days: 12 }, 'user1')
      expect(res.redirect).toHaveBeenCalledWith('/referral/task-list/select-sentence')
    })
  })

  describe('sentence selection', () => {
    const environment = new nunjucks.Environment(
      new nunjucks.FileSystemLoader([
        'server/views',
        'node_modules/govuk-frontend/dist/',
        'node_modules/@ministryofjustice/frontend/',
      ]),
      { autoescape: true },
    )
    environment.addFilter('assetMap', (url: string) => url)

    const candidate: SentenceCandidate = {
      sentenceId: '9007199254740993',
      offence: 'Theft',
      offenceSubCategory: 'Shoplifting',
      outcome: 'Community order',
      sentenceEndDate: null,
    }

    beforeEach(() => {
      req.session.draftReferralId = 'referral123'
    })

    it('skips the selection page for a single candidate without saving', async () => {
      referralService.getSentenceCandidates.mockResolvedValue({ candidates: [candidate], selectedSentenceId: null })
      await draftReferralController.showSelectSentence(req, res)
      expect(res.redirect).toHaveBeenCalledWith('/referral/task-list/offence-sentence')
      expect(referralService.selectSentence).not.toHaveBeenCalled()
    })

    it('shows multiple candidates without selecting one', async () => {
      referralService.getSentenceCandidates.mockResolvedValue({
        candidates: [candidate, { ...candidate, sentenceId: '2', offence: null }],
        selectedSentenceId: null,
      })
      await draftReferralController.showSelectSentence(req, res)
      expect(res.render).toHaveBeenCalledWith(
        'referral/selectSentence',
        expect.objectContaining({
          content: expect.objectContaining({
            hasCandidates: true,
            radios: expect.objectContaining({
              items: [
                { value: candidate.sentenceId, text: 'Theft' },
                { value: '2', text: 'Not available' },
              ],
            }),
          }),
        }),
      )
      expect(referralService.selectSentence).not.toHaveBeenCalled()
    })

    it('shows an empty state when no candidates are returned', async () => {
      referralService.getSentenceCandidates.mockResolvedValue({ candidates: [], selectedSentenceId: null })
      await draftReferralController.showSelectSentence(req, res)
      expect(res.render).toHaveBeenCalledWith(
        'referral/selectSentence',
        expect.objectContaining({ content: expect.objectContaining({ hasCandidates: false }) }),
      )
    })

    it('renders the empty state without retrying when there are no sentences', () => {
      const errors: ErrorMiddlewareErrors = { list: [], messages: {} }
      const content = new SentenceSelectionPresenter(
        { candidates: [], selectedSentenceId: null },
        errors,
      ).buildViewModel()
      const html = environment.render('referral/selectSentence.njk', { content, errors })

      expect(html).toContain('<h1 class="govuk-heading-l">There are no sentences for this person</h1>')
      expect(html).not.toContain('Try again')
      expect(html).toContain('Return to the task list')
    })

    it('keeps retry available when sentence retrieval fails', () => {
      const errors: ErrorMiddlewareErrors = { list: [], messages: {} }
      const content = new SentenceSelectionPresenter(null, errors, undefined, 'Retrieval failed').buildViewModel()
      const html = environment.render('referral/selectSentence.njk', { content, errors })

      expect(html).toContain('<h1 class="govuk-heading-l">Select the sentence for this referral</h1>')
      expect(html).toContain('Retrieval failed')
      expect(html).toContain('Try again')
    })

    it('requires selection before directly opening the offence page with multiple candidates', async () => {
      referralService.getSentenceCandidates.mockResolvedValue({
        candidates: [candidate, { ...candidate, sentenceId: '2' }],
        selectedSentenceId: null,
      })
      await draftReferralController.showOffenceSentencePage(req, res)
      expect(res.redirect).toHaveBeenCalledWith('/referral/task-list/select-sentence')
      expect(referralService.getOffenceSentencePage).not.toHaveBeenCalled()
    })

    it('saves the selected ID without losing precision', async () => {
      req.body = { sentenceId: candidate.sentenceId }
      referralService.selectSentence.mockResolvedValue({} as never)
      await draftReferralController.selectSentence(req, res)
      expect(referralService.selectSentence).toHaveBeenCalledWith('referral123', candidate.sentenceId, 'user1')
      expect(res.redirect).toHaveBeenCalledWith('/referral/task-list/offence-sentence')
    })

    it('asks the user to review sentences when a selection is rejected', async () => {
      req.body = { sentenceId: candidate.sentenceId }
      referralService.selectSentence.mockRejectedValue({ responseStatus: 400 })
      await draftReferralController.selectSentence(req, res)
      expect(req.flash).toHaveBeenCalledWith(
        'sentenceSelectionError',
        'The sentence could not be selected. Review the available sentences and try again.',
      )
    })
  })

  describe('updateOffenceSentencePage', () => {
    it('preserves licence answers when saving the sentence fails', async () => {
      req.body = {
        sentenceId: '42',
        hasLicenceConditionsOrZones: 'Yes',
        licenceConditionsOrZonesDetails: 'No contact with victim',
      }
      req.session.draftReferralId = 'referral123'
      req.url = '/referral/task-list/offence-sentence'
      referralService.updateOffenceSentencePage.mockRejectedValue(new Error('Sentence changed'))

      await draftReferralController.updateOffenceSentencePage(req, res)

      expect(req.session.offenceSentenceForm).toEqual({
        hasLicenceConditionsOrZones: 'Yes',
        licenceConditionsOrZonesDetails: 'No contact with victim',
      })
      expect(req.flash).toHaveBeenCalledWith(
        'sentenceSelectionError',
        'There was a problem saving the sentence. Try again.',
      )
      expect(res.redirect).toHaveBeenCalledWith('/referral/task-list/select-sentence')
    })

    it('should redirect to additional information after saving offence sentence', async () => {
      req.body = {
        hasLicenceConditionsOrZones: 'Yes',
        licenceConditionsOrZonesDetails: 'No contact with victim',
      }
      req.session.draftReferralId = 'referral123'
      req.url = '/referral/task-list/offence-sentence'
      referralService.updateOffenceSentencePage.mockResolvedValue({} as never)

      await draftReferralController.updateOffenceSentencePage(req, res)

      expect(referralService.updateOffenceSentencePage).toHaveBeenCalledWith(
        'referral123',
        {
          hasLicenceConditionsOrZones: true,
          licenceConditionsOrZonesDetails: 'No contact with victim',
        },
        'user1',
      )
      expect(res.redirect).toHaveBeenCalledWith('/referral/task-list/additional-information-for-the-delivery-partner')
    })
  })
})

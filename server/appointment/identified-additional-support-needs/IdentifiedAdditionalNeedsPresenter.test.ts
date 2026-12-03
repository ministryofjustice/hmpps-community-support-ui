import { Response } from 'express'
import { IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto } from '@community-support-api'
import contentJson from '../../../assets/content/content.json'
import IdentifiedAdditionalNeedsPresenter from './IdentifiedAdditionalNeedsPresenter'

describe('IdentifiedAdditionalNeedsPresenter', () => {
  const caseRefId = 'ics-test-123'
  const firstName = 'Alex'
  const content = contentJson.icsFeedback.id.identifiedAdditionalNeeds
  let res: Response
  let dto: IcsFeedbackIdentifiedAdditionalSupportNeedsBffResponseDto

  beforeEach(() => {
    res = {
      locals: { content },
      render: jest.fn(),
    } as unknown as Response
    dto = {
      referralFirstName: '',
      referralSupportNeeds: {},
    }
  })

  describe('renderPage', () => {
    it('renders the identified-additional-needs template with the view model', () => {
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, {})

      presenter.renderPage(res)

      expect(res.render).toHaveBeenCalledTimes(1)
      expect(res.render).toHaveBeenCalledWith('appointment/identifiedAdditionalNeeds', {
        content: expect.objectContaining({ pageHeader: content.pageHeader }),
      })
    })
  })

  describe('buildViewModel', () => {
    it('includes page content, personalised text and navigation links', () => {
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, {})

      const viewModel = presenter.buildViewModel()

      expect(viewModel).toMatchObject({
        pageTitle: content.pageTitle,
        pageHeader: content.pageHeader,
        pageSubHeader: content.pageSubHeader.replace('{{ firstname }}', firstName),
        firstname: firstName,
        submitButton: { text: content.submitButtonText },
        backLink: { href: `/ics-feedback/${caseRefId}/issues-or-concerns` },
      })
      expect(viewModel.didYouIdentifyRadio('<p>conditional</p>')).toMatchObject({
        name: 'didYouIdentify',
        fieldset: {
          attributes: { 'data-testid': 'fieldset-didYouIdentify' },
          legend: {
            text: content.didYouIdentifyRadio.title.replace('{{ firstname }}', firstName),
            isPageHeading: false,
            classes: 'govuk-fieldset__legend govuk-fieldset__legend--m',
          },
        },
        attributes: { 'data-testid': 'didYouIdentify' },
      })
    })

    it('leaves both radio options unselected when form data is missing', () => {
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, undefined)

      const viewModel = presenter.buildViewModel()

      expect(viewModel.formData).toEqual({})
      expect(viewModel.didYouIdentifyRadio('<p>conditional</p>').items).toEqual([
        {
          id: 'YesRadio',
          value: 'Yes',
          text: 'Yes',
          checked: false,
          conditional: { html: '<p>conditional</p>' },
        },
        { id: 'NoRadio', value: 'No', text: 'No', checked: false },
      ])
      expect(viewModel.identifyDetailsTextBoxArgs.value).toBe('')
    })

    it.each([true, false])('restores a previously selected answer of %s', didYouIdentify => {
      const formData = { didYouIdentify, identifyDetails: 'Help with reading' }
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, formData)

      const viewModel = presenter.buildViewModel()
      const { items } = viewModel.didYouIdentifyRadio('')

      expect(viewModel.formData).toEqual(formData)
      expect(items[0].checked).toBe(didYouIdentify)
      expect(items[1].checked).toBe(!didYouIdentify)
      expect(viewModel.identifyDetailsTextBoxArgs.value).toBe('Help with reading')
    })

    it('personalises the conditional textarea label and sets its field identifiers', () => {
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, {})

      expect(presenter.buildViewModel().identifyDetailsTextBoxArgs).toMatchObject({
        id: 'identifyDetails',
        name: 'identifyDetails',
        label: {
          text: content.didYouIdentifyRadio.items.identifyDetailsLabel.replace('{{ firstname }}', firstName),
        },
        rows: '5',
        formGroup: { attributes: { 'data-testid': 'identifyDetails' } },
        errorMessage: null,
      })
    })

    it('shows radio and textarea validation errors while retaining form values', () => {
      const radioError = { text: 'Select yes or no' }
      const detailsError = { text: 'Enter details of the additional support needs' }
      const presenter = new IdentifiedAdditionalNeedsPresenter(
        caseRefId,
        firstName,
        dto,
        { didYouIdentify: true, identifyDetails: 'Existing details' },
        {
          list: [
            { href: '#didYouIdentify', text: radioError.text },
            { href: '#identifyDetails', text: detailsError.text },
          ],
          messages: { didYouIdentify: radioError, identifyDetails: detailsError },
        },
      )

      const viewModel = presenter.buildViewModel()
      const radio = viewModel.didYouIdentifyRadio('')

      expect(radio.errorMessage).toEqual(radioError)
      expect(radio.items[0].checked).toBe(true)
      expect(viewModel.identifyDetailsTextBoxArgs.errorMessage).toEqual(detailsError)
      expect(viewModel.identifyDetailsTextBoxArgs.value).toBe('Existing details')
    })

    it.each([undefined, { list: [], messages: {} }])('does not show validation errors when errors are %j', errors => {
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, {}, errors)

      const viewModel = presenter.buildViewModel()

      expect(viewModel.didYouIdentifyRadio('').errorMessage).toBeUndefined()
      expect(viewModel.identifyDetailsTextBoxArgs.errorMessage).toBeNull()
    })
  })

  describe('existing support needs', () => {
    it('renders all populated support needs in order with the card title', () => {
      dto = {
        referralFirstName: 'Firstname',
        referralSupportNeeds: {
          physicalHealthDetails: 'Physical health support',
          mentalEmotionalHealthDetails: 'Mental health support',
          neurodiversityDetails: 'Neurodiversity support',
          locationTravelDetails: 'Travel support',
          caringResponsibilitiesDetails: 'Caring support',
          employmentResponsibilitiesDetails: 'Employment support',
          diversityDetails: 'Diversity support',
          anythingElseDetails: 'Other support',
        },
      }
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, {})

      const { existingSupportNeedsDetails } = presenter.buildViewModel()

      expect(existingSupportNeedsDetails).toEqual({
        card: { title: { text: content.cardTitle } },
        rows: [
          {
            key: { text: content.supportNeedsTitle.physicalHealth },
            value: { text: 'Physical health support' },
            actions: null,
          },
          {
            key: { text: content.supportNeedsTitle.mentalEmotionalHealth },
            value: { text: 'Mental health support' },
            actions: null,
          },
          {
            key: { text: content.supportNeedsTitle.neurodiversity },
            value: { text: 'Neurodiversity support' },
            actions: null,
          },
          { key: { text: content.supportNeedsTitle.locationTravel }, value: { text: 'Travel support' }, actions: null },
          {
            key: { text: content.supportNeedsTitle.caringResponsibilities },
            value: { text: 'Caring support' },
            actions: null,
          },
          {
            key: { text: content.supportNeedsTitle.employmentResponsibilities },
            value: { text: 'Employment support' },
            actions: null,
          },
          { key: { text: content.supportNeedsTitle.diversity }, value: { text: 'Diversity support' }, actions: null },
          { key: { text: content.supportNeedsTitle.anythingElse }, value: { text: 'Other support' }, actions: null },
        ],
        attributes: { 'data-testid': 'exisiting-support-needs-details' },
      })
    })

    it('omits empty, null and missing support needs', () => {
      dto = {
        referralFirstName: 'Firstname',
        referralSupportNeeds: {
          physicalHealthDetails: '',
          mentalEmotionalHealthDetails: null,
          neurodiversityDetails: 'Use plain language',
        },
      }
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, {})

      expect(presenter.buildViewModel().existingSupportNeedsDetails.rows).toEqual([
        {
          key: { text: content.supportNeedsTitle.neurodiversity },
          value: { text: 'Use plain language' },
          actions: null,
        },
      ])
    })

    it('returns an empty list of rows when no support needs are populated', () => {
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, dto, {})

      expect(presenter.buildViewModel().existingSupportNeedsDetails).toBeUndefined()
    })

    it('omits the summary list when existing support needs data is missing', () => {
      const presenter = new IdentifiedAdditionalNeedsPresenter(caseRefId, firstName, undefined, {})

      expect(presenter.buildViewModel().existingSupportNeedsDetails).toBeUndefined()
    })
  })
})

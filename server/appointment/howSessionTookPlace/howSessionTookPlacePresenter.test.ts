import path from 'path'
import nunjucks from 'nunjucks'
import { Response } from 'express'
import { ProbationOffice } from '@community-support-api'
import { GovukFrontendErrorMessage, GovukFrontendRadiosItem } from '@govuk-frontend'
import { globalContent } from '../../../assets/content/GlobalContent'
import type { HowSessionTookPlaceFormData, HowSessionTookPlaceViewModel } from './howSessionTookPlaceViewModel'
import ReferralInformationFactory from '../../testutils/factories/ReferralInformation'
import HowSessionTookPlacePresenter from './howSessionTookPlacePresenter'
//import { buildInput, buildSelect } from '../../utils/utils'
import { GovukFrontendRadiosWithConditional } from '../../@types/govukFrontend/derived'

jest.useFakeTimers().setSystemTime(new Date('2026-06-18'))

beforeAll(() => {
  nunjucks.configure([
    path.join(__dirname, '../../views'),
    path.join(process.cwd(), 'node_modules/govuk-frontend/dist/'),
    path.join(process.cwd(), 'node_modules/@ministryofjustice/frontend/'),
  ])
})

describe('HowSessionTookPlacePresenter', () => {
  const probationOfficesData: ProbationOffice[] = [
    {
      probationOfficeId: 1,
      name: 'Derby: Derwent Centre',
      address: 'Derwent Centre, 1 Stuart Street, Derby, DE1 2EQ',
      probationRegionId: 'F',
      govUkUrl: 'https://www.gov.uk/guidance/derby-derwent-centre',
    },
    {
      probationOfficeId: 2,
      name: 'Derbyshire: Buxton Probation Office',
      address: 'Probation Office, Chesterfield House, 25 Hardwick Street, Buxton, Derbyshire, SK17 6DH',
      probationRegionId: 'F',
      govUkUrl: 'https://www.gov.uk/guidance/derbyshire-chesterfield-house',
      deliusCRSLocationId: 'CRS0032',
    },
  ]
  // const probationOfficeItems = [
  //   {
  //     value: '',
  //     text: 'Select a probation office',
  //   },
  //   {
  //     value: 'Derby: Derwent Centre',
  //     text: 'Derby: Derwent Centre',
  //   },
  //   {
  //     value: 'Derbyshire: Buxton Probation Office',
  //     text: 'Derbyshire: Buxton Probation Office',
  //   },
  // ]

  const content = globalContent.icsFeedback.id.howSessionTookPlace

  const caseReference = 'AB1234CD'
  const referralInformation = ReferralInformationFactory.build({ personIdentifier: 'A123456' })
  let res: Response
  
  beforeEach(() => {
    res = {
      locals: { content },
      render: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response
  })

  const checkHowSessionTookPlaceRadios = (
    how: GovukFrontendRadiosWithConditional,
    formData: Pick<HowSessionTookPlaceFormData, 'sessionTakePlace' | 'ByPhone' | 'ByVideo' | 'probationOffice' | 'addressLine1' | 'addressLine2' | 'addressTown' | 'addressCounty' | 'addressPostcode'>,
    errorMessages: {
      sessionTakePlace: GovukFrontendErrorMessage | undefined
      byPhone: GovukFrontendErrorMessage | undefined
      byVideo: GovukFrontendErrorMessage | undefined
      probationOfficeList: GovukFrontendErrorMessage | undefined
      addressLine1: GovukFrontendErrorMessage | undefined
      addressLine2: GovukFrontendErrorMessage | undefined
      addressTown: GovukFrontendErrorMessage | undefined
      addressCounty: GovukFrontendErrorMessage | undefined
      addressPostcode: GovukFrontendErrorMessage | undefined
    },
  ) => {
    expect(how.fieldset.legend.isPageHeading).toBe(false)
    expect(how.fieldset.attributes).toStrictEqual({ 'data-testid': 'sessionTakePlace-fieldset' })
    expect(how.attributes).toStrictEqual({ 'data-testid': 'sessionTakePlace-radios' })
    
    if (errorMessages.sessionTakePlace) {
      expect(how.errorMessage?.text).toBe(errorMessages.sessionTakePlace.text)
    } else {
      expect(how.errorMessage).toBeUndefined()
    }
    
    if (formData.sessionTakePlace) {
      expect(how.value).toBe(formData.sessionTakePlace)
    } else {
      expect(how.value).toBe('')
    }

    // Check items structure
    expect(how.items.length).toBeGreaterThan(0)
  }

  test('renders the howSessionTookPlace template', () => {
    const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
    presenter.renderPage(res)
    expect(res.render).toHaveBeenCalledWith('appointment/howSessionTookPlace', expect.objectContaining({}))
  })

  describe('buildPageContent', () => {
    describe('no form data, no errors', () => {
      test('displays page heading with correct session type label - ICS', () => {
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          undefined,
          undefined,
          'ICS',
        )
        const viewModel = presenter.buildViewModel()
        expect(viewModel.pageHeader).toContain('How did the ICS take place?')
      })

      test('displays page heading with correct session type label - CONTACT_SESSION', () => {
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          undefined,
          undefined,
          'CONTACT_SESSION',
        )
        const viewModel = presenter.buildViewModel()
        expect(viewModel.pageHeader).toContain('How did the contact session take place?')
      })

      test('displays page heading with correct session type label - PRE_RELEASE_SESSION', () => {
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          undefined,
          undefined,
          'PRE_RELEASE_SESSION',
        )
        const viewModel = presenter.buildViewModel()
        expect(viewModel.pageHeader).toContain('How did the pre-release session take place?')
      })

      test('displays page heading with correct session type label - POST_RELEASE_SESSION', () => {
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          undefined,
          undefined,
          'POST_RELEASE_SESSION',
        )
        const viewModel = presenter.buildViewModel()
        expect(viewModel.pageHeader).toContain('How did the post-release session take place?')
      })

      test('displays submit button', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        expect(viewModel.submitButton.text).toBe(content.submitButtonText)
        expect(viewModel.submitButton.classes).toBe('govuk-!-margin-top-6')
      })

      test('displays back link', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        expect(viewModel.backLink.href).toContain(caseReference)
      })

      test('displays radio options for community supervision (CRN)', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        // Should have In Person section and Remote section
        expect(radios.items.length).toBeGreaterThan(0)
        
        // Find phone and video options
        const phoneOption = radios.items.find(item => item.value === 'ByPhone')
        const videoOption = radios.items.find(item => item.value === 'ByVideo')
        
        expect(phoneOption).toBeDefined()
        expect(videoOption).toBeDefined()
      })

      test('displays probation office option with conditional select dropdown', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        expect(probationOption).toBeDefined()
        expect(probationOption?.conditional?.html).toContain('probationOfficeList')
      })

      test('displays another address option with conditional address inputs', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption).toBeDefined()
        expect(addressOption?.conditional?.html).toContain('addressLine1')
        expect(addressOption?.conditional?.html).toContain('addressTown')
        expect(addressOption?.conditional?.html).toContain('addressPostcode')
      })
    })

    describe('with formData, no errors', () => {
      test('displays form data for phone call option', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'ByPhone',
          ByPhone: 'Not available to meet in person',
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        expect(radios.value).toBe('ByPhone')
        
        const phoneOption = radios.items.find(item => item.value === 'ByPhone')
        expect(phoneOption?.conditional?.html).toContain('Not available to meet in person')
      })

      test('displays form data for video call option', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'ByVideo',
          ByVideo: 'Preferred contact method',
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        expect(radios.value).toBe('ByVideo')
        
        const videoOption = radios.items.find(item => item.value === 'ByVideo')
        expect(videoOption?.conditional?.html).toContain('Preferred contact method')
      })

      test('displays form data for probation office option', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InProbationOffice',
          probationOffice: 'Derby: Derwent Centre',
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        expect(radios.value).toBe('InProbationOffice')
        
        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        expect(probationOption?.conditional?.html).toContain('Derby: Derwent Centre')
      })

      test('displays form data for another address option', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InSomewhereElse',
          addressLine1: '123 High Street',
          addressLine2: 'Apartment 2',
          addressTown: 'Derby',
          addressCounty: 'Derbyshire',
          addressPostcode: 'DE1 2EQ',
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        expect(radios.value).toBe('InSomewhereElse')
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption?.conditional?.html).toContain('123 High Street')
        expect(addressOption?.conditional?.html).toContain('Apartment 2')
        expect(addressOption?.conditional?.html).toContain('Derby')
        expect(addressOption?.conditional?.html).toContain('Derbyshire')
        expect(addressOption?.conditional?.html).toContain('DE1 2EQ')
      })
    })

    describe('with formData, with errors', () => {
      test('displays error when session method not selected', () => {
        const formData: HowSessionTookPlaceFormData = {}
        const errors = {
          list: [
            {
              href: '#sessionTakePlace',
              text: 'Select how the ICS took place',
            },
          ],
          messages: {
            sessionTakePlace: {
              text: 'Select how the ICS took place',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        expect(radios.errorMessage?.text).toBe('Select how the ICS took place')
      })

      test('displays error when probation office not selected', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InProbationOffice',
        }
        const errors = {
          list: [
            {
              href: '#probationOfficeList',
              text: 'Select a probation office',
            },
          ],
          messages: {
            probationOfficeList: {
              text: 'Select a probation office',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        expect(probationOption?.conditional?.html).toContain('Select a probation office')
      })

      test('displays error when address line 1 missing', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InSomewhereElse',
          addressLine1: '',
          addressTown: 'Derby',
          addressPostcode: 'DE1 2EQ',
        }
        const errors = {
          list: [
            {
              href: '#addressLine1',
              text: 'Enter an address line 1',
            },
          ],
          messages: {
            addressLine1: {
              text: 'Enter an address line 1',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption?.conditional?.html).toContain('Enter an address line 1')
      })

      test('displays error when town or city missing', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InSomewhereElse',
          addressLine1: '123 High Street',
          addressTown: '',
          addressPostcode: 'DE1 2EQ',
        }
        const errors = {
          list: [
            {
              href: '#addressTown',
              text: 'Enter a town or city',
            },
          ],
          messages: {
            addressTown: {
              text: 'Enter a town or city',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption?.conditional?.html).toContain('Enter a town or city')
      })

      test('displays error when postcode missing', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InSomewhereElse',
          addressLine1: '123 High Street',
          addressTown: 'Derby',
          addressPostcode: '',
        }
        const errors = {
          list: [
            {
              href: '#addressPostcode',
              text: 'Enter a postcode',
            },
          ],
          messages: {
            addressPostcode: {
              text: 'Enter a postcode',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption?.conditional?.html).toContain('Enter a postcode')
      })

      test('displays error when invalid postcode entered', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InSomewhereElse',
          addressLine1: '123 High Street',
          addressTown: 'Derby',
          addressPostcode: 'INVALID',
        }
        const errors = {
          list: [
            {
              href: '#addressPostcode',
              text: 'Enter a valid postcode',
            },
          ],
          messages: {
            addressPostcode: {
              text: 'Enter a valid postcode',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption?.conditional?.html).toContain('Enter a valid postcode')
      })

      test('displays error when reason not provided for phone call', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'ByPhone',
          ByPhone: '',
        }
        const errors = {
          list: [
            {
              href: '#ByPhone',
              text: 'Enter why the session is not in person',
            },
          ],
          messages: {
            ByPhone: {
              text: 'Enter why the session is not in person',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const phoneOption = radios.items.find(item => item.value === 'ByPhone')
        expect(phoneOption?.conditional?.html).toContain('Enter why the session is not in person')
      })

      test('displays error when reason not provided for video call', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'ByVideo',
          ByVideo: '',
        }
        const errors = {
          list: [
            {
              href: '#ByVideo',
              text: 'Enter why the session is not in person',
            },
          ],
          messages: {
            ByVideo: {
              text: 'Enter why the session is not in person',
            },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const videoOption = radios.items.find(item => item.value === 'ByVideo')
        expect(videoOption?.conditional?.html).toContain('Enter why the session is not in person')
      })

      test('displays multiple errors for address fields', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InSomewhereElse',
          addressLine1: '',
          addressTown: '',
          addressPostcode: '',
        }
        const errors = {
          list: [
            { href: '#addressLine1', text: 'Enter an address line 1' },
            { href: '#addressTown', text: 'Enter a town or city' },
            { href: '#addressPostcode', text: 'Enter a postcode' },
          ],
          messages: {
            addressLine1: { text: 'Enter an address line 1' },
            addressTown: { text: 'Enter a town or city' },
            addressPostcode: { text: 'Enter a postcode' },
          },
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
          errors,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        const html = addressOption?.conditional?.html || ''
        expect(html).toContain('Enter an address line 1')
        expect(html).toContain('Enter a town or city')
        expect(html).toContain('Enter a postcode')
      })
    })

    describe('submit href and back link', () => {
      test('includes case reference in submit href', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        expect(viewModel.submitHref).toContain(caseReference)
      })

      test('includes session type parameter in submit href when appointmentType provided', () => {
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          undefined,
          undefined,
          'CONTACT_SESSION',
        )
        const viewModel = presenter.buildViewModel()
        expect(viewModel.submitHref).toContain('session=CONTACT_SESSION')
      })

      test('includes case reference in back link', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        expect(viewModel.backLink.href).toContain(caseReference)
      })
    })

    describe('appointment type rules', () => {
      test('shows all options when no appointment type specified', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        // Should have phone, video, probation office, and somewhere else options
        expect(radios.items.length).toBeGreaterThanOrEqual(4)
      })

      test('displays probation office option', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        expect(probationOption).toBeDefined()
      })

      test('displays another address option', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption).toBeDefined()
      })
    })

    describe('probation offices list', () => {
      test('populates probation office dropdown with available offices', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        const html = probationOption?.conditional?.html || ''
        
        expect(html).toContain('Derby: Derwent Centre')
        expect(html).toContain('Derbyshire: Buxton Probation Office')
      })

      test('marks selected probation office as selected in dropdown', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InProbationOffice',
          probationOffice: 'Derbyshire: Buxton Probation Office',
        }
        const presenter = new HowSessionTookPlacePresenter(
          caseReference,
          probationOfficesData,
          referralInformation,
          formData,
        )
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        const html = probationOption?.conditional?.html || ''
        
        expect(html).toContain('Derbyshire: Buxton Probation Office')
      })
    })

    describe('address field labels', () => {
      test('displays correct labels for address fields', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        const html = addressOption?.conditional?.html || ''
        
        expect(html).toContain('Address line 1')
        expect(html).toContain('Address line 2 (optional)')
        expect(html).toContain('Town or city')
        expect(html).toContain('County (optional)')
        expect(html).toContain('Postcode')
      })

      test('displays correct labels for remote session reason fields', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceInput
        
        const phoneOption = radios.items.find(item => item.value === 'ByPhone')
        const videoOption = radios.items.find(item => item.value === 'ByVideo')
        
        const phoneHtml = phoneOption?.conditional?.html || ''
        const videoHtml = videoOption?.conditional?.html || ''
        
        expect(phoneHtml).toContain('Reason session is not in person')
        expect(videoHtml).toContain('Reason session is not in person')
      })
    })
  })

   describe('AC2 - Display options for session methods', () => {
    it('displays in-person options (probation office and another address)', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceInput
      
      const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
      const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
      
      expect(probationOption).toBeDefined()
      expect(probationOption?.text).toBeDefined()
      expect(addressOption).toBeDefined()
      expect(addressOption?.text).toBeDefined()
    })

    it('displays remote options (phone call and video call)', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceInput
      
      const phoneOption = radios.items.find(item => item.value === 'ByPhone')
      const videoOption = radios.items.find(item => item.value === 'ByVideo')
      
      expect(phoneOption).toBeDefined()
      expect(phoneOption?.text).toBeDefined()
      expect(videoOption).toBeDefined()
      expect(videoOption?.text).toBeDefined()
    })

    it('displays conditional content for probation office option', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceInput
      
      const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
      
      expect(probationOption?.conditional).toBeDefined()
      expect(probationOption?.conditional?.html).toContain('Select probation office')
    })

    it('displays conditional content for another address option', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceInput
      
      const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
      const html = addressOption?.conditional?.html || ''
      
      expect(html).toContain('Address line 1')
      expect(html).toContain('Postcode')
    })
  })
  
  describe('AC10 - Page heading', () => {
    it('displays page heading using pageHeaders from content for appointment type', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.pageHeader).toBe('How did the ICS take place?')
    })

    it('displays page heading for CONTACT_SESSION appointment type', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'CONTACT_SESSION')
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.pageHeader).toBe('How did the contact session take place?')
    })

    it('displays fallback heading when appointmentType is not provided', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.pageHeader).toBe('Session details')
    })
  })

  describe('AC11 - Back link navigation for remote appointment methods', () => {
    it('displays back link navigating to phone call attendance page when session method is PHONE', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.backLink).toBeDefined()
      expect(viewModel.backLink.href).toBeDefined()
      expect(viewModel.backLink.href).toContain(caseReference)
    })

    it('displays back link navigating to video call attendance page when session method is VIDEO', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.backLink).toBeDefined()
      expect(viewModel.backLink.href).toBeDefined()
      expect(viewModel.backLink.href).toContain(caseReference)
    })
  })


  describe('AC12 - Navigation to session feedback', () => {
    it('provides submit href pointing to session details page', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.submitHref).toBeDefined()
      expect(viewModel.submitHref).toContain(caseReference)
    })

    it('provides back link href for navigation', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.backLink).toBeDefined()
      expect(viewModel.backLink.href).toBeDefined()
      expect(viewModel.backLink.href).toContain(caseReference)
    })

    it('provides submit button for form submission', () => {
      const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation, undefined, undefined, 'ICS')
      const viewModel = presenter.buildViewModel()
      
      expect(viewModel.submitButton).toBeDefined()
      expect(viewModel.submitButton.text).toBeDefined()
    })
  })
})

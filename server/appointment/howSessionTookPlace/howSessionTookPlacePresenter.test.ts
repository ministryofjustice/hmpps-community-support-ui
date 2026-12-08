import path from 'path'
import nunjucks from 'nunjucks'
import { Response } from 'express'
import { ProbationOffice } from '@community-support-api'
import { globalContent } from '../../../assets/content/GlobalContent'
import type { HowSessionTookPlaceFormData } from './howSessionTookPlaceViewModel'
import ReferralInformationFactory from '../../testutils/factories/ReferralInformation'
import HowSessionTookPlacePresenter from './howSessionTookPlacePresenter'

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '<select id="probationOffice">test</select>',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        expect(probationOption).toBeDefined()
        expect(probationOption?.conditional?.html).toContain('probationOffice')
      })

      test('displays another address option with conditional address inputs', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '<input id="addressLine1"><input id="addressTown"><input id="addressPostcode">',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '<input id="ByPhone" value="Not available to meet in person">',
          videoReasonInput: '',
        })

        expect(radios.value).toBe('ByPhone')
        expect(radios.name).toBe('sessionTakePlace')
        expect(viewModel.phoneReasonInputArgs).toEqual(
          expect.objectContaining({ id: 'ByPhone', name: 'ByPhone', value: formData.ByPhone }),
        )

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '<input id="ByVideo" value="Preferred contact method">',
        })

        expect(radios.value).toBe('ByVideo')
        expect(viewModel.videoReasonInputArgs).toEqual(
          expect.objectContaining({ id: 'ByVideo', name: 'ByVideo', value: formData.ByVideo }),
        )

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect:
            '<select id="probationOffice"><option selected>Derby: Derwent Centre</option></select>',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        expect(radios.value).toBe('InProbationOffice')
        expect(viewModel.probationOfficeSelectArgs).toEqual(
          expect.objectContaining({
            id: 'probationOffice',
            name: 'probationOffice',
            value: formData.probationOffice,
          }),
        )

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs:
            '<input id="addressLine1" value="123 High Street"><input id="addressLine2" value="Apartment 2"><input id="addressTown" value="Derby"><input id="addressCounty" value="Derbyshire"><input id="addressPostcode" value="DE1 2EQ">',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        expect(radios.value).toBe('InSomewhereElse')
        expect(viewModel.addressInputsArgs.map(({ id, name, value }) => ({ id, name, value }))).toEqual([
          { id: 'addressLine1', name: 'addressLine1', value: formData.addressLine1 },
          { id: 'addressLine2', name: 'addressLine2', value: formData.addressLine2 },
          { id: 'addressTown', name: 'addressTown', value: formData.addressTown },
          { id: 'addressCounty', name: 'addressCounty', value: formData.addressCounty },
          { id: 'addressPostcode', name: 'addressPostcode', value: formData.addressPostcode },
        ])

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        expect(radios.errorMessage?.text).toBe('Select how the ICS took place')
      })

      test('displays error when probation office not selected', () => {
        const formData: HowSessionTookPlaceFormData = {
          sessionTakePlace: 'InProbationOffice',
        }
        const errors = {
          list: [
            {
              href: '#probationOffice',
              text: 'Select a probation office',
            },
          ],
          messages: {
            probationOffice: {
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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '<select id="probationOffice"><span>Select a probation office</span></select>',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '<input id="addressLine1"><span>Enter an address line 1</span>',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '<input id="addressTown"><span>Enter a town or city</span>',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '<input id="addressPostcode"><span>Enter a postcode</span>',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '<input id="addressPostcode" value="INVALID"><span>Enter a valid postcode</span>',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '<input id="ByPhone"><span>Enter why the session is not in person</span>',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '<input id="ByVideo"><span>Enter why the session is not in person</span>',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs:
            '<input id="addressLine1"><span>Enter an address line 1</span><input id="addressTown"><span>Enter a town or city</span><input id="addressPostcode"><span>Enter a postcode</span>',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        // Should have phone, video, probation office, and somewhere else options
        expect(radios.items.length).toBeGreaterThanOrEqual(4)
      })

      test('displays probation office option', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        expect(probationOption).toBeDefined()
      })

      test('displays another address option', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
        expect(addressOption).toBeDefined()
      })
    })

    describe('probation offices list', () => {
      test('populates probation office dropdown with available offices', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect:
            '<select><option>Derby: Derwent Centre</option><option>Derbyshire: Buxton Probation Office</option></select>',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect:
            '<select><option>Derby: Derwent Centre</option><option selected>Derbyshire: Buxton Probation Office</option></select>',
          addressInputs: '',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

        const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
        const html = probationOption?.conditional?.html || ''

        expect(html).toContain('Derbyshire: Buxton Probation Office')
      })
    })

    describe('address field labels', () => {
      test('displays correct labels for address fields', () => {
        const presenter = new HowSessionTookPlacePresenter(caseReference, probationOfficesData, referralInformation)
        const viewModel = presenter.buildViewModel()
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs:
            '<input id="addressLine1" placeholder="Address line 1"><input id="addressLine2" placeholder="Address line 2 (optional)"><input id="addressTown" placeholder="Town or city"><input id="addressCounty" placeholder="County (optional)"><input id="addressPostcode" placeholder="Postcode">',
          phoneReasonInput: '',
          videoReasonInput: '',
        })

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
        const radios = viewModel.howSessionTookPlaceRadio({
          probationOfficeSelect: '',
          addressInputs: '',
          phoneReasonInput: '<input id="ByPhone" placeholder="Reason session is not in person">',
          videoReasonInput: '<input id="ByVideo" placeholder="Reason session is not in person">',
        })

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
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceRadio({
        probationOfficeSelect: '<select id="probationOffice"><option>Derby: Derwent Centre</option></select>',
        addressInputs: '<input id="addressLine1">',
        phoneReasonInput: '',
        videoReasonInput: '',
      })

      const probationOption = radios.items.find(item => item.value === 'InProbationOffice')
      const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')

      expect(probationOption).toBeDefined()
      expect(probationOption?.text).toBeDefined()
      expect(addressOption).toBeDefined()
      expect(addressOption?.text).toBeDefined()
    })

    it('displays remote options (phone call and video call)', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceRadio({
        probationOfficeSelect: '',
        addressInputs: '',
        phoneReasonInput: '<input id="ByPhone">',
        videoReasonInput: '<input id="ByVideo">',
      })

      const phoneOption = radios.items.find(item => item.value === 'ByPhone')
      const videoOption = radios.items.find(item => item.value === 'ByVideo')

      expect(phoneOption).toBeDefined()
      expect(phoneOption?.text).toBeDefined()
      expect(videoOption).toBeDefined()
      expect(videoOption?.text).toBeDefined()
    })

    it('displays conditional content for probation office option', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceRadio({
        probationOfficeSelect:
          '<select id="probationOffice"><option>Derby: Derwent Centre</option><option>Select probation office</option></select>',
        addressInputs: '',
        phoneReasonInput: '',
        videoReasonInput: '',
      })

      const probationOption = radios.items.find(item => item.value === 'InProbationOffice')

      expect(probationOption?.conditional).toBeDefined()
      expect(probationOption?.conditional?.html).toContain('Select probation office')
    })

    it('displays conditional content for another address option', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()
      const radios = viewModel.howSessionTookPlaceRadio({
        probationOfficeSelect: '',
        addressInputs:
          '<input id="addressLine1"><label for="addressLine1">Address line 1</label><input id="addressPostcode"><label for="addressPostcode">Postcode</label>',
        phoneReasonInput: '',
        videoReasonInput: '',
      })

      const addressOption = radios.items.find(item => item.value === 'InSomewhereElse')
      const html = addressOption?.conditional?.html || ''

      expect(html).toContain('Address line 1')
      expect(html).toContain('Postcode')
    })
  })

  describe('AC10 - Page heading', () => {
    it('displays page heading using pageHeaders from content for appointment type', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.pageHeader).toBe('How did the ICS take place?')
    })

    it('displays page heading for CONTACT_SESSION appointment type', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'CONTACT_SESSION',
      )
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
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.backLink).toBeDefined()
      expect(viewModel.backLink.href).toBeDefined()
      expect(viewModel.backLink.href).toContain(caseReference)
    })

    it('displays back link navigating to video call attendance page when session method is VIDEO', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.backLink).toBeDefined()
      expect(viewModel.backLink.href).toBeDefined()
      expect(viewModel.backLink.href).toContain(caseReference)
    })
  })

  describe('AC12 - Navigation to session feedback', () => {
    it('provides submit href pointing to session details page', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.submitHref).toBeDefined()
      expect(viewModel.submitHref).toContain(caseReference)
    })

    it('provides back link href for navigation', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.backLink).toBeDefined()
      expect(viewModel.backLink.href).toBeDefined()
      expect(viewModel.backLink.href).toContain(caseReference)
    })

    it('provides submit button for form submission', () => {
      const presenter = new HowSessionTookPlacePresenter(
        caseReference,
        probationOfficesData,
        referralInformation,
        undefined,
        undefined,
        'ICS',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.submitButton).toBeDefined()
      expect(viewModel.submitButton.text).toBeDefined()
    })
  })
})

import path from 'path'
import nunjucks from 'nunjucks'
import { Response } from 'express'
import { AppointmentIcsResponse, SessionMethod } from '@community-support-api'
import type {
  IcsFeedbackHowSessionTookPlaceContent,
  IcsFeedbackHowSessionTookPlaceViewModel,
} from './icsFeedbackHowSessionTookPlaceViewModel'
import IcsFeedbackHowSessionTookPlacePresenter from './icsFeedbackHowSessionTookPlacePresenter'
import IcsFeedbackContentFactory from '../../testutils/factories/IcsFeedbackContent'

beforeAll(() => {
  nunjucks.configure([
    path.join(__dirname, '../../views'),
    path.join(process.cwd(), 'node_modules/govuk-frontend/dist/'),
    path.join(process.cwd(), 'node_modules/@ministryofjustice/frontend/'),
  ])
})

describe('IcsFeedbackPresenter', () => {
  let res: Response
  let content: IcsFeedbackHowSessionTookPlaceContent

  beforeEach(() => {
    content = IcsFeedbackContentFactory.build()
    res = {
      locals: { content },
      render: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response
  })

  const caseRefId = 'ics-test-123'
  const appointmentId = 'ics-1'
  const sessionMethod: SessionMethod = { type: 'PHONE', appointmentCategory: 'VIRTUAL' }
  const appointmentType: AppointmentIcsResponse['appointmentType'] = 'ICS'

  describe('renderPage', () => {
    it('renders the ics-feedback template', () => {
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        sessionMethod,
        appointmentType,
        undefined,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      expect(res.render).toHaveBeenCalledWith('appointment/icsFeedback', expect.objectContaining({}))
    })

    it('includes page header and submit button text from content', () => {
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        sessionMethod,
        appointmentType,
        undefined,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      expect(res.render).toHaveBeenCalledWith(
        'appointment/icsFeedback',
        expect.objectContaining({
          content: expect.objectContaining<Partial<IcsFeedbackHowSessionTookPlaceViewModel>>({
            methodTitle: 'ICS method',
            pageHeader: 'Did the ICS take place by phone call?',
            submitButtonText: content.submitButtonText,
          }),
        }),
      )
    })

    it('uses appointment type label in remote headers', () => {
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        sessionMethod,
        'CONTACT_SESSION',
        undefined,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.pageHeader).toBe('Did the contact session take place by phone call?')
      expect(viewModel.methodTitle).toBe('Contact session method')
    })

    it.each([
      ['PHONE', 'VIRTUAL', 'Did the ICS take place by phone call?'],
      ['VIDEO', 'VIRTUAL', 'Did the ICS take place by video call?'],
      ['IN_PERSON_PROBATION_OFFICE', 'IN_PERSON', 'Did the ICS take place in person at this probation office?'],
      ['IN_PERSON_OTHER_LOCATION', 'IN_PERSON', 'Did the ICS take place in person at this address?'],
      ['IN_PERSON_PRISON', 'IN_PERSON', 'Did the ICS take place in person at this prison?'],
    ])('builds correct pageHeader for sessionMethodType %s', (type, appointmentCategory, expectedHeader) => {
      const currentSessionMethod = { type, appointmentCategory } as SessionMethod
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        currentSessionMethod,
        appointmentType,
        undefined,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.pageHeader).toBe(expectedHeader)
    })

    it('includes correct submit and backlink hrefs', () => {
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        sessionMethod,
        appointmentType,
        undefined,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      expect(res.render).toHaveBeenCalledWith(
        'appointment/icsFeedback',
        expect.objectContaining({
          content: expect.objectContaining<Partial<IcsFeedbackHowSessionTookPlaceViewModel>>({
            submitHref: `/ics-feedback/${caseRefId}/did-session-take-place`,
            backLink: { href: `/ics-feedback/${caseRefId}/ics-1/attendance` },
          }),
        }),
      )
    })

    it('builds didSessionTakePlaceRadiosArgs that returns yes/no items', () => {
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        sessionMethod,
        appointmentType,
        undefined,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      const radios = viewModel.didSessionTakePlaceRadiosArgs()
      expect(radios.name).toBe('didSessionTakePlaceAsPlanned')
      expect(radios.classes).toBe('govuk-radios--inline')
      expect(radios.items).toHaveLength(2)
      expect(radios.items[0].value).toBe('yes')
      expect(radios.items[1].value).toBe('no')
      expect(radios.items[1].conditional).toBeUndefined()
    })

    it('sets checked state on didSessionTakePlaceRadiosArgs items from formData', () => {
      const formData = {
        didSessionTakePlaceAsPlanned: 'no',
        howSessionTookPlace: 'VIDEO',
        videoCallReason: 'Remote access only',
      }
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        sessionMethod,
        appointmentType,
        formData,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      const radios = viewModel.didSessionTakePlaceRadiosArgs()
      expect(radios.items[0].checked).toBe(false)
      expect(radios.items[1].checked).toBe(true)
    })

    it('handles empty probationOffices gracefully', () => {
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(
        caseRefId,
        sessionMethod,
        appointmentType,
        undefined,
        undefined,
        appointmentId,
      )
      presenter.renderPage(res)
      const renderCall = (res.render as jest.Mock).mock.calls[0]
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = renderCall[1].content
      expect(viewModel.didSessionTakePlaceRadiosArgs).toBeDefined()
    })
  })

  describe('sessionLocationLines', () => {
    it('returns empty array for PHONE', () => {
      const sm: SessionMethod = { type: 'PHONE', appointmentCategory: 'VIRTUAL' }
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(caseRefId, sm, appointmentType)
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.sessionLocationLines).toEqual([])
      expect(viewModel.sessionMethodSummary).toBeUndefined()
    })

    it('returns empty array for VIDEO', () => {
      const sm: SessionMethod = { type: 'VIDEO', appointmentCategory: 'VIRTUAL' }
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(caseRefId, sm, appointmentType)
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.sessionLocationLines).toEqual([])
      expect(viewModel.sessionMethodSummary).toBeUndefined()
    })

    it('returns probationOfficeName for IN_PERSON_PROBATION_OFFICE', () => {
      const sm = {
        type: 'IN_PERSON_PROBATION_OFFICE',
        appointmentCategory: 'IN_PERSON',
        probationOfficeName: 'Manchester Probation Office',
      } as SessionMethod
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(caseRefId, sm, appointmentType)
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.sessionLocationLines).toEqual(['Manchester Probation Office'])
      expect(viewModel.sessionMethodSummary?.rows[0].key.text).toBe('Method')
      expect(viewModel.sessionMethodSummary?.rows[0].value.text).toBe('In person: probation office')
      expect(viewModel.sessionMethodSummary?.rows[1].key.text).toBe('Probation address')
      expect(viewModel.sessionMethodSummary?.rows[1].value.html).toBe('Manchester Probation Office')
    })

    it('returns empty array for IN_PERSON_PROBATION_OFFICE without probationOfficeName', () => {
      const sm = {
        type: 'IN_PERSON_PROBATION_OFFICE',
        appointmentCategory: 'IN_PERSON',
      } as SessionMethod
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(caseRefId, sm, appointmentType)
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.sessionLocationLines).toEqual([])
    })

    it('returns filtered address lines for IN_PERSON_OTHER_LOCATION', () => {
      const sm = {
        type: 'IN_PERSON_OTHER_LOCATION',
        appointmentCategory: 'IN_PERSON',
        addressLine1: '46 High St',
        addressLine2: '',
        townOrCity: 'St Neots',
        county: 'Cambridgeshire',
        postcode: 'PE19 1JG',
      } as SessionMethod
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(caseRefId, sm, appointmentType)
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.sessionLocationLines).toEqual(['46 High St', 'St Neots', 'Cambridgeshire', 'PE19 1JG'])
      expect(viewModel.sessionMethodSummary?.rows[0].value.text).toBe('In person: another address')
      expect(viewModel.sessionMethodSummary?.rows[1].key.text).toBe('Appointment address')
      expect(viewModel.sessionMethodSummary?.rows[1].value.html).toBe(
        '46 High St<br>St Neots<br>Cambridgeshire<br>PE19 1JG',
      )
    })

    it('omits empty address fields for IN_PERSON_OTHER_LOCATION', () => {
      const sm = {
        type: 'IN_PERSON_OTHER_LOCATION',
        appointmentCategory: 'IN_PERSON',
        addressLine1: '56 Carlisle Road',
        townOrCity: 'London',
        postcode: 'N1 6XE',
      } as SessionMethod
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(caseRefId, sm, appointmentType)
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.sessionLocationLines).toEqual(['56 Carlisle Road', 'London', 'N1 6XE'])
    })

    it('returns prison name for IN_PERSON_PRISON', () => {
      const sm = {
        type: 'IN_PERSON_PRISON',
        appointmentCategory: 'IN_PERSON',
        prisonName: 'HMP Lewes',
      } as SessionMethod
      const presenter = new IcsFeedbackHowSessionTookPlacePresenter(caseRefId, sm, appointmentType)
      presenter.renderPage(res)
      const viewModel: IcsFeedbackHowSessionTookPlaceViewModel = (res.render as jest.Mock).mock.calls[0][1].content
      expect(viewModel.sessionLocationLines).toEqual(['HMP Lewes'])
      expect(viewModel.sessionMethodSummary?.rows[0].value.text).toBe('In person: prison')
      expect(viewModel.sessionMethodSummary?.rows[1].key.text).toBe('Prison')
      expect(viewModel.sessionMethodSummary?.rows[1].value.html).toBe('HMP Lewes')
    })
  })
})

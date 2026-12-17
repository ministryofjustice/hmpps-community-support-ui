import { ReferralDetailsResponseDto } from '@community-support-api'
import ReferralDetailsPresenter, { ReferralDetailsViewModel } from './ReferralDetailsPresenter'

describe('ReferralDetailsPresenter', () => {
  let dto: ReferralDetailsResponseDto | null = null
  let expected: ReferralDetailsViewModel | null = null
  const today = new Date('2026-02-09T11:23:00.780Z')
  const authSource = 'nomis'
  jest.useFakeTimers().setSystemTime(today)

  const createBaseExpected = (inputDto: ReferralDetailsResponseDto): ReferralDetailsViewModel => ({
    name: 'John Doe',
    backLink: { href: '/unassigned-cases' },
    // TODO - Remove once we have a decision on the entry point
    withdrawReferralHref: '/referral/QD0878DE/withdraw',
    withdrawReferralLinkText: 'Withdraw referral',
    successBanner: null,
    alert: null,
    subNav: {
      label: 'Sub navigation',
      items: [
        { text: 'Case details', href: `/referral-details/${inputDto.referenceNumber}`, active: true },
        { text: 'Progress', href: `/progress/${inputDto.referenceNumber}`, active: false },
        { text: 'Action Plan', href: `/referral/${inputDto.referenceNumber}/action-plan`, active: false },
        { text: 'Appointments', href: `/referral/${inputDto.referenceNumber}/appointments`, active: false },
        { text: 'Notes', href: `/referral/${inputDto.referenceNumber}/notes`, active: false },
        { text: 'Reports', href: `/referral/${inputDto.referenceNumber}/reports`, active: false },
        { text: 'Change log', href: '#', active: false },
      ],
    },
    personal: {
      card: {
        title: {
          text: 'Personal details',
        },
        attributes: { 'data-testid': 'personal-details' },
      },
      rows: [
        {
          key: {
            text: 'Name',
          },
          value: {
            text: 'John Doe',
          },
          actions: null,
        },
        {
          key: {
            text: 'CRN',
          },
          value: {
            text: 'CRN123',
          },
          actions: null,
        },
        {
          key: {
            text: 'Date of birth',
          },
          value: {
            text: '10 February 1973 (52 years old)',
          },
          actions: null,
        },
        {
          key: {
            text: 'Preferred language',
          },
          value: {
            text: 'English',
          },
          actions: null,
        },
        {
          key: {
            text: 'Disabilities',
          },
          value: {
            text: 'None',
          },
          actions: null,
        },
      ],
    },
    equality: {
      card: {
        title: {
          text: 'Equality monitoring',
        },
        attributes: { 'data-testid': 'equality-details' },
      },
      rows: [
        {
          key: {
            text: 'Ethnicity',
          },
          value: {
            text: 'White British',
          },
          actions: null,
        },
        {
          key: {
            text: 'Religion or belief',
          },
          value: {
            text: 'Christian',
          },
          actions: null,
        },
        {
          key: {
            text: 'Sex',
          },
          value: {
            text: 'Male',
          },
          actions: null,
        },
      ],
    },
    contact: {
      card: {
        title: {
          text: 'Contact details',
        },
        attributes: { 'data-testid': 'contact-details' },
      },
      rows: [
        {
          key: {
            text: 'Phone number',
          },
          value: {
            text: '01234 567 890',
          },
          actions: null,
        },
        {
          key: {
            text: 'Mobile number',
          },
          value: {
            text: '09876 543 210',
          },
          actions: null,
        },
        {
          key: {
            text: 'Email address',
          },
          value: {
            text: 'john.doe@test.com',
          },
          actions: null,
        },
        {
          key: {
            text: 'Main address',
          },
          value: {
            text: '10 Main Street, London, AA1 1AA',
          },
          actions: null,
        },
      ],
    },
    referral: {
      card: {
        title: {
          text: 'Referral details',
        },
        attributes: { 'data-testid': 'referral-details' },
      },
      rows: [
        {
          key: {
            text: 'Referral date',
          },
          value: {
            text: '9 May 2026',
          },
          actions: null,
        },
        {
          key: {
            text: 'Assigned to',
          },
          value: {
            text: 'Unassigned',
            html: 'assigned1 (<a href="mailto:assigned1@email.com" class="govuk-link">assigned1@email.com</a>)<br>assigned2 (<a href="mailto:assigned2@email.com" class="govuk-link">assigned2@email.com</a>)',
          },
          actions: {
            items: [
              {
                text: 'Change',
                href: '/referral/id-1/assign',
              },
            ],
          },
        },
        {
          key: {
            text: 'What date does the service need to be completed by?',
          },
          value: {
            text: '25/12/2026',
          },
          actions: null,
        },
        {
          key: {
            text: 'Why does it need to be completed by this date?',
          },
          value: {
            text: 'Some reason',
          },
          actions: null,
        },
      ],
    },
  })
  const setupDefaultExpected = (inputDto: ReferralDetailsResponseDto) => createBaseExpected(inputDto)

  const setupUnassignedExpected = (inputDto: ReferralDetailsResponseDto) => {
    const result = createBaseExpected(inputDto)
    result.subNav = {
      label: 'Sub navigation',
      items: [
        { text: 'Case details', href: `/referral-details/${inputDto.referenceNumber}`, active: true },
        { text: 'Change log', href: '#', active: false },
      ],
    }
    return result
  }

  beforeEach(() => {
    dto = {
      id: 'id-1',
      referenceNumber: 'QD0878DE',
      createdDate: '2026-02-10T11:23:00.780Z',
      personDetailsTableData: {
        name: 'John Doe',
        dateOfBirth: '1973-02-10T11:23:00.780Z',
        preferredLanguage: 'English',
        disabilities: 'None',
        crn: 'CRN123',
      },
      equalityDetailsTableData: {
        ethnicity: 'White British',
        religionOrBelief: 'Christian',
        sex: 'Male',
      },
      contactDetailsTableData: {
        phoneNumber: '01234 567 890',
        mobileNumber: '09876 543 210',
        email: 'john.doe@test.com',
        address: '10 Main Street, London, AA1 1AA',
      },
      referralDetailsTableData: {
        referralDate: '2026-05-09T11:23:00.780Z',
        assignedTo: [
          { fullName: 'assigned1', emailAddress: 'assigned1@email.com', userType: 'EXTERNAL' },
          { fullName: 'assigned2', emailAddress: 'assigned2@email.com', userType: 'EXTERNAL' },
        ],
      },
      withdrawReferral: false,
      targetServiceCompletionDate: '2026-12-25T11:23:00.780Z',
      targetServiceCompletionDateReason: 'Some reason',
    }
    expected = setupDefaultExpected(dto)
  })
  test('rendering', () => {
    const presenter = new ReferralDetailsPresenter(dto, null, authSource)
    const pageContent = presenter.buildViewModel()

    delete expected.referral.rows[1].value.text
    expect(pageContent).toStrictEqual(expected)
  })
  test('uses and encodes the referral ID for assignment and reference for withdrawal', () => {
    dto.id = 'id/1?#%'
    dto.referenceNumber = 'ref 2/&#'
    const model = new ReferralDetailsPresenter(dto, null, authSource).buildViewModel()

    expect(model.referral.rows[1].actions.items[0].href).toBe('/referral/id%2F1%3F%23%25/assign')
    expect(model.withdrawReferralHref).toBe('/referral/ref%202%2F%26%23/withdraw')
    expect(model.backLink.href).toBe('/unassigned-cases')
  })
  test('default values', () => {
    dto.contactDetailsTableData.phoneNumber = ''
    dto.contactDetailsTableData.mobileNumber = ' '
    dto.contactDetailsTableData.email = null
    dto.contactDetailsTableData.address = undefined
    dto.referralDetailsTableData.assignedTo = []

    const presenter = new ReferralDetailsPresenter(dto, null, authSource)
    const pageContent = presenter.buildViewModel()

    expected = setupUnassignedExpected(dto)
    delete expected.referral.rows[1].value.html
    expected.referral.rows[1].value.text = 'Unassigned'
    expected.contact.rows[0].value.text = 'Not available'
    expected.contact.rows[1].value.text = 'Not available'
    expected.contact.rows[2].value.text = 'Not available'
    expected.contact.rows[3].value.text = 'Not available'
    expected.referral.rows[1].actions.items[0].text = 'Assign to caseworker'
    expect(pageContent).toStrictEqual(expected)
  })
  test('default assign to value', () => {
    dto.contactDetailsTableData.phoneNumber = ''
    dto.contactDetailsTableData.mobileNumber = ' '
    dto.contactDetailsTableData.email = null
    dto.contactDetailsTableData.address = undefined
    dto.referralDetailsTableData.assignedTo = null

    const presenter = new ReferralDetailsPresenter(dto, null, authSource)
    const pageContent = presenter.buildViewModel()

    expected = setupUnassignedExpected(dto)
    delete expected.referral.rows[1].value.html
    expected.referral.rows[1].value.text = 'Unassigned'
    expected.contact.rows[0].value.text = 'Not available'
    expected.contact.rows[1].value.text = 'Not available'
    expected.contact.rows[2].value.text = 'Not available'
    expected.contact.rows[3].value.text = 'Not available'
    expected.referral.rows[1].actions.items[0].text = 'Assign to caseworker'
    expect(pageContent).toStrictEqual(expected)
  })
  test('assign not present for delius user', () => {
    dto.contactDetailsTableData.phoneNumber = ''
    dto.contactDetailsTableData.mobileNumber = ' '
    dto.contactDetailsTableData.email = null
    dto.contactDetailsTableData.address = undefined
    dto.referralDetailsTableData.assignedTo = null

    const presenter = new ReferralDetailsPresenter(dto, null, 'delius')
    const pageContent = presenter.buildViewModel()

    expected = setupUnassignedExpected(dto)
    delete expected.referral.rows[1].value.html
    expected.referral.rows[1].value.text = 'Unassigned'
    expected.contact.rows[0].value.text = 'Not available'
    expected.contact.rows[1].value.text = 'Not available'
    expected.contact.rows[2].value.text = 'Not available'
    expected.contact.rows[3].value.text = 'Not available'
    expected.referral.rows[1].actions = null
    expect(pageContent).toStrictEqual(expected)
  })
  test('withdraw referral link is present when referral has not been withdrawn', () => {
    dto.withdrawReferral = false

    const presenter = new ReferralDetailsPresenter(dto, null, authSource)
    const pageContent = presenter.buildViewModel()

    expect(pageContent.withdrawReferralHref).toBe('/referral/QD0878DE/withdraw')
  })
  test('withdraw referral link is absent when referral has already been withdrawn', () => {
    dto.withdrawReferral = true

    const presenter = new ReferralDetailsPresenter(dto, null, authSource)
    const pageContent = presenter.buildViewModel()

    expect(pageContent.withdrawReferralHref).toBeNull()
  })

  describe('alert', () => {
    test('shows a dismissible success alert when the withdrawal notification has just completed', () => {
      const presenter = new ReferralDetailsPresenter(dto, null, authSource, {
        type: 'success',
        code: 'withdrawalCompleted',
        caseReference: dto.referenceNumber,
      })
      const pageContent = presenter.buildViewModel()

      expect(pageContent.alert).toEqual({
        variant: 'success',
        title: 'Referral withdrawn',
        dismissible: true,
      })
    })

    test('shows a non-dismissible error alert when another user has already withdrawn the referral', () => {
      dto.withdrawnBySameUser = false
      const presenter = new ReferralDetailsPresenter(dto, null, authSource, {
        type: 'warning',
        code: 'withdrawalAlreadyCompleted',
        caseReference: dto.referenceNumber,
      })
      const pageContent = presenter.buildViewModel()

      expect(pageContent.alert).toEqual({
        variant: 'error',
        title: 'Referral already withdrawn by another user',
        dismissible: false,
      })
    })

    test('shows a non-dismissible error alert with a different message when the same user has already withdrawn the referral', () => {
      dto.withdrawnBySameUser = true
      const presenter = new ReferralDetailsPresenter(dto, null, authSource, {
        type: 'warning',
        code: 'withdrawalAlreadyCompleted',
        caseReference: dto.referenceNumber,
      })
      const pageContent = presenter.buildViewModel()

      expect(pageContent.alert).toEqual({
        variant: 'error',
        title: 'You have already withdrawn this referral',
        dismissible: false,
      })
    })

    test('shows an information alert with the withdrawal date when the referral was withdrawn and there is no fresh notification', () => {
      dto.withdrawReferral = true
      dto.withdrawalCreationDate = '2026-09-08T11:23:00.780Z'

      const presenter = new ReferralDetailsPresenter(dto, null, authSource)
      const pageContent = presenter.buildViewModel()

      expect(pageContent.alert).toEqual({
        variant: 'information',
        title: 'Referral withdrawn on 8 September 2026',
        dismissible: false,
      })
    })

    test('shows no alert when the referral has not been withdrawn and there is no notification', () => {
      const presenter = new ReferralDetailsPresenter(dto, null, authSource)
      const pageContent = presenter.buildViewModel()

      expect(pageContent.alert).toBeNull()
    })
  })
})

import type { ReferralAppointmentsBffResponseDto } from '@community-support-api'
import ReferralAppointmentsPresenter from './referralAppointmentsPresenter'
import { globalContent } from '../../../assets/content/GlobalContent'

describe('ReferralAppointmentsPresenter', () => {
  const caseReference = 'AB1234CD'

  it('builds request-specific booking and feedback URLs without modifying shared content', () => {
    const before = structuredClone(globalContent.referral.id.appointments)
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [
        {
          id: 'APPT /?%#&',
          label: 'Initial contact session',
          appointmentDate: '2026-10-09',
          appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
          appointmentStatus: 'NEEDS_FEEDBACK',
        },
      ],
      pastAppointments: [],
    }
    const first = new ReferralAppointmentsPresenter(response, 'CASE-1').buildViewModel()
    const second = new ReferralAppointmentsPresenter(response, 'CASE-2').buildViewModel()
    expect(first.createAppointmentButton.href).toBe('/referral/CASE-1/create-an-appointment/appointment-type')
    expect(first.upcomingAppointmentsTable.rows[0][4].html).toBe(
      '<a href="/ics-feedback/CASE-1/APPT%20%2F%3F%25%23%26/attendance">Add feedback</a>',
    )
    expect(second.upcomingAppointmentsTable.rows[0][4].html).toBe(
      '<a href="/ics-feedback/CASE-2/APPT%20%2F%3F%25%23%26/attendance">Add feedback</a>',
    )
    const raw = new ReferralAppointmentsPresenter(response, 'CASE /?%#&').buildViewModel()
    expect(raw.createAppointmentButton.href).toBe(
      '/referral/CASE%20%2F%3F%25%23%26/create-an-appointment/appointment-type',
    )
    expect(raw.upcomingAppointmentsTable.rows[0][4].html).toContain(
      '/ics-feedback/CASE%20%2F%3F%25%23%26/APPT%20%2F%3F%25%23%26/attendance',
    )
    expect(globalContent.referral.id.appointments).toEqual(before)
  })

  it('preserves empty or undefined segments while encoding other segments', () => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [
        {
          id: '',
          label: 'Initial contact session',
          appointmentDate: '2026-10-09',
          appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
          appointmentStatus: 'NEEDS_FEEDBACK',
        },
      ],
      pastAppointments: [],
    }
    const model = new ReferralAppointmentsPresenter(response, 'CASE/1').buildViewModel()
    expect(model.upcomingAppointmentsTable.rows[0][4].html).toBe(
      '<a href="/ics-feedback/CASE%2F1//attendance">Add feedback</a>',
    )
    const missingCase = new ReferralAppointmentsPresenter(response, undefined as unknown as string).buildViewModel()
    expect(missingCase.createAppointmentButton.href).toBe('/referral/undefined/create-an-appointment/appointment-type')
    expect(missingCase.upcomingAppointmentsTable.rows[0][4].html).toBe(
      '<a href="/ics-feedback/undefined//attendance">Add feedback</a>',
    )
  })

  it('uses custom appointment content without changing shared content', () => {
    const before = structuredClone(globalContent)
    const customContent = structuredClone(globalContent)
    customContent.referral.id.appointments.bookAppointmentHref = '/custom/book/{{ id }}'
    customContent.referral.id.appointments.statuses.NEEDS_FEEDBACK.actions[0].href =
      '/custom/feedback/{{ caseId }}/{{ appointmentId }}'
    class CustomContentPresenter extends ReferralAppointmentsPresenter {
      protected globalContent(): typeof globalContent {
        return customContent
      }
    }
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [
        {
          id: 'APPT-1',
          label: 'Initial contact session',
          appointmentDate: '2026-10-09',
          appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
          appointmentStatus: 'NEEDS_FEEDBACK',
        },
      ],
      pastAppointments: [],
    }
    const model = new CustomContentPresenter(response, 'CASE-1').buildViewModel()
    expect(model.createAppointmentButton.href).toBe('/custom/book/CASE-1')
    expect(model.upcomingAppointmentsTable.rows[0][4].html).toBe(
      '<a href="/custom/feedback/CASE-1/APPT-1">Add feedback</a>',
    )
    expect(globalContent).toEqual(before)
  })

  const scheduledCells = [
    {
      html: '<strong class="govuk-tag govuk-tag--blue">Scheduled</strong>',
      attributes: { 'data-sort-value': 'Scheduled' },
    },
    {
      classes: 'govuk-table__cell--numeric',
      html: '<a href="#">View or change details</a>',
      attributes: { 'data-sort-value': 'Scheduled' },
    },
  ]

  it('renders appointments and activates the appointments tab', () => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [
        {
          id: 'appointment-id',
          label: 'Contact session',
          appointmentDate: '2026-10-09',
          appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
          appointmentStatus: 'SCHEDULED',
        },
      ],
      pastAppointments: [
        {
          id: 'past-appointment-id',
          label: 'Initial assessment',
          appointmentDate: '2026-09-01',
          appointmentTime: { hour: 9, minute: 0, amPm: 'am' },
          appointmentStatus: 'SCHEDULED',
        },
      ],
    }

    const viewModel = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel()

    expect(viewModel.pageHeader).toBe('Referral for Alex Example')
    expect(viewModel.hasAppointments).toBe(true)
    expect(viewModel.upcomingAppointmentsTable.head).toEqual([
      { text: 'Appointment type', attributes: { 'aria-sort': 'none' } },
      { text: 'Date', attributes: { 'aria-sort': 'ascending' } },
      { text: 'Start time', attributes: { 'aria-sort': 'none' } },
      { text: 'Status', attributes: { 'aria-sort': 'none' } },
      { text: 'Action', classes: 'govuk-table__header--numeric', attributes: { 'aria-sort': 'none' } },
    ])
    expect(viewModel.upcomingAppointmentsTable.rows).toEqual([
      [
        { text: 'Contact session', attributes: { 'data-sort-value': 'Contact session' } },
        { text: '09 October 2026', attributes: { 'data-sort-value': '2026-10-09T14:30' } },
        { text: '2:30pm', attributes: { 'data-sort-value': '14:30' } },
        ...scheduledCells,
      ],
    ])
    expect(viewModel.upcomingAppointmentsTable.classes).toBe('appointments-table')
    expect(viewModel.pastAppointmentsTable.classes).toBe('appointments-table')
    expect(viewModel.hasUpcomingAppointments).toBe(true)
    expect(viewModel.hasPastAppointments).toBe(true)
    expect(viewModel.upcomingAppointmentsTable.attributes).toEqual({
      'data-module': 'moj-sortable-table',
      'data-testid': 'referral-upcoming-appointments-table',
    })
    expect(viewModel.pastAppointmentsTable.head).toEqual(viewModel.upcomingAppointmentsTable.head)
    expect(viewModel.pastAppointmentsTable.rows).toEqual([
      [
        { text: 'Initial assessment', attributes: { 'data-sort-value': 'Initial assessment' } },
        { text: '01 September 2026', attributes: { 'data-sort-value': '2026-09-01T09:00' } },
        { text: '9:00am', attributes: { 'data-sort-value': '09:00' } },
        ...scheduledCells,
      ],
    ])
    expect(viewModel.pastAppointmentsTable.attributes).toEqual({
      'data-module': 'moj-sortable-table',
      'data-testid': 'referral-past-appointments-table',
    })
    expect(viewModel.createAppointmentButton).toEqual({
      text: 'Book appointment',
      href: `/referral/${caseReference}/create-an-appointment/appointment-type`,
      preventDoubleClick: true,
    })
    expect(viewModel.navBar.items.find(item => item.active)).toMatchObject({
      text: 'Appointments',
      href: `/referral/${caseReference}/appointments`,
    })
    expect(viewModel.navBar.items.map(item => item.text)).toEqual([
      'Case details',
      'Progress',
      'Action Plan',
      'Appointments',
      'Notes',
      'Reports',
      'Change log',
    ])
    expect(viewModel.navBar.items[2]).toEqual({
      text: 'Action Plan',
      href: `/referral/${caseReference}/action-plan`,
      active: false,
    })
    expect(viewModel.appointmentsTitle).toBe('Appointments')
    expect(viewModel.noAppointmentsMessage).toBe('No appointments scheduled')
    expect(viewModel.upcomingAppointmentsTitle).toBe('Upcoming appointments')
    expect(viewModel.pastAppointmentsTitle).toBe('Past appointments')
  })

  it.each([
    [{ hour: 12, minute: 0, amPm: 'am' }, '12:00am', '00:00'],
    [{ hour: 12, minute: 0, amPm: 'pm' }, '12:00pm', '12:00'],
    [{ hour: 9, minute: 5, amPm: 'AM' }, '9:05am', '09:05'],
    [{ hour: 11, minute: 59, amPm: 'PM' }, '11:59pm', '23:59'],
  ])('uses a 24-hour sort value for %j while retaining the display time', (appointmentTime, text, sortValue) => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [
        {
          id: 'appointment-id',
          label: 'Contact session',
          appointmentDate: '2026-10-09',
          appointmentTime,
          appointmentStatus: 'SCHEDULED',
        },
      ],
      pastAppointments: [],
    }

    const viewModel = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel()

    expect(viewModel.upcomingAppointmentsTable.rows).toEqual([
      [
        { text: 'Contact session', attributes: { 'data-sort-value': 'Contact session' } },
        { text: '09 October 2026', attributes: { 'data-sort-value': `2026-10-09T${sortValue}` } },
        { text, attributes: { 'data-sort-value': sortValue } },
        ...scheduledCells,
      ],
    ])
  })

  it.each([
    ['SCHEDULED', 'Scheduled', 'govuk-tag--blue', ['View or change details']],
    ['NEEDS_FEEDBACK', 'Needs feedback', 'govuk-tag--red', ['Add feedback']],
    ['COMPLETED', 'Completed', 'govuk-tag--green', ['View feedback']],
    ['CHANGED', 'Changed', 'govuk-tag--orange', ['View session details']],
    ['DID_NOT_ATTEND', 'Did not attend', 'govuk-tag--magenta', ['View feedback']],
    ['DID_NOT_HAPPEN', 'Did not happen', 'govuk-tag--magenta', ['View feedback']],
  ] as const)('renders status tag and actions for %s', (status, text, tagClass, actions) => {
    const response = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [
        {
          id: 'appointment-id',
          icsFeedbackId: 'feedback-id',
          label: 'Contact session',
          appointmentDate: '2026-10-09',
          appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
          appointmentStatus: status,
        },
      ],
      pastAppointments: [],
    } as ReferralAppointmentsBffResponseDto

    const [row] = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel().upcomingAppointmentsTable
      .rows

    expect(row[3]).toEqual({
      html: `<strong class="govuk-tag ${tagClass}">${text}</strong>`,
      attributes: { 'data-sort-value': text },
    })
    expect(row[4]).toEqual({
      classes: 'govuk-table__cell--numeric',
      html: actions
        .map(action => {
          let href = '#'
          if (status === 'NEEDS_FEEDBACK') href = `/ics-feedback/${caseReference}/appointment-id/attendance`
          if (action === 'View feedback') href = `/ics-feedback/${caseReference}/session/feedback-id?from=appointments`
          if (action === 'View session details')
            href = `/ics-feedback/${caseReference}/session/appointment-id/details?from=appointments`
          return `<a href="${href}">${action}</a>`
        })
        .join('<br> '),
      attributes: { 'data-sort-value': text },
    })
  })

  it.each(['DID_NOT_ATTEND', 'DID_NOT_HAPPEN'] as const)(
    'shows Reschedule for %s only on an Initial contact session',
    status => {
      const buildRows = (label: string) =>
        new ReferralAppointmentsPresenter(
          {
            personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
            upcomingAppointments: [],
            pastAppointments: [
              {
                id: 'appointment-id',
                icsFeedbackId: 'feedback-id',
                label,
                appointmentDate: '2026-10-09',
                appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
                appointmentStatus: status,
              },
            ],
          },
          caseReference,
        ).buildViewModel().pastAppointmentsTable.rows

      expect(buildRows('Initial contact session')[0][4]).toMatchObject({
        html: `<a href="#">Reschedule</a><br> <a href="/ics-feedback/${caseReference}/session/feedback-id?from=appointments">View feedback</a>`,
      })
      expect(buildRows('Contact session')[0][4]).toMatchObject({
        html: `<a href="/ics-feedback/${caseReference}/session/feedback-id?from=appointments">View feedback</a>`,
      })
    },
  )

  it.each(['COMPLETED', 'DID_NOT_ATTEND', 'DID_NOT_HAPPEN'] as const)(
    'does not show a feedback link for %s without a feedback ID',
    status => {
      const response: ReferralAppointmentsBffResponseDto = {
        personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
        upcomingAppointments: [],
        pastAppointments: [
          {
            id: 'appointment-id',
            icsFeedbackId: null,
            label: 'Contact session',
            appointmentDate: '2026-10-09',
            appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
            appointmentStatus: status,
          },
        ],
      }

      const [row] = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel().pastAppointmentsTable
        .rows
      expect(row[4]).toMatchObject({ html: '' })
    },
  )

  it('shows the session details link for CHANGED without a feedback ID', () => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [],
      pastAppointments: [
        {
          id: 'appointment-id',
          icsFeedbackId: null,
          label: 'Contact session',
          appointmentDate: '2026-10-09',
          appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
          appointmentStatus: 'CHANGED',
        },
      ],
    }

    const [row] = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel().pastAppointmentsTable.rows
    expect(row[4]).toMatchObject({
      html: `<a href="/ics-feedback/${caseReference}/session/appointment-id/details?from=appointments">View session details</a>`,
    })
  })

  it.each(['upcomingAppointments', 'pastAppointments'] as const)(
    'renders appointments when only %s is populated',
    appointmentList => {
      const response: ReferralAppointmentsBffResponseDto = {
        personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
        upcomingAppointments: [],
        pastAppointments: [],
        [appointmentList]: [
          {
            id: 'appointment-id',
            label: 'Contact session',
            appointmentDate: '2026-10-09',
            appointmentTime: { hour: 2, minute: 30, amPm: 'pm' },
            appointmentStatus: 'SCHEDULED',
          },
        ],
      }

      const viewModel = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel()

      expect(viewModel.hasAppointments).toBe(true)
      expect(viewModel.hasUpcomingAppointments).toBe(appointmentList === 'upcomingAppointments')
      expect(viewModel.hasPastAppointments).toBe(appointmentList === 'pastAppointments')
      expect(viewModel.noUpcomingAppointmentsMessage).toBe('No upcoming appointments')
      expect(viewModel.noPastAppointmentsMessage).toBe('No past appointments')
      expect(viewModel.upcomingAppointmentsTable.rows).toHaveLength(appointmentList === 'upcomingAppointments' ? 1 : 0)
      expect(viewModel.pastAppointmentsTable.rows).toHaveLength(appointmentList === 'pastAppointments' ? 1 : 0)
    },
  )

  it('renders an empty appointment list when the API returns no appointments', () => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [],
      pastAppointments: [],
    }

    const viewModel = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel()

    expect(viewModel.hasAppointments).toBe(false)
    expect(viewModel.hasUpcomingAppointments).toBe(false)
    expect(viewModel.hasPastAppointments).toBe(false)
    expect(viewModel.upcomingAppointmentsTable.rows).toEqual([])
    expect(viewModel.pastAppointmentsTable.rows).toEqual([])
    expect(viewModel.noAppointmentsMessage).toBe('No appointments scheduled')
    expect(viewModel.createAppointmentButton).toEqual({
      text: 'Book appointment',
      href: `/referral/${caseReference}/create-an-appointment/appointment-type`,
      preventDoubleClick: true,
    })
  })

  it('shows a success alert after an appointment has been created', () => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [],
      pastAppointments: [],
    }
    const successAlert = {
      title: 'Contact session booked',
      message: 'Contact session booked for 09 October 2026 at 2:30pm',
    }

    const viewModel = new ReferralAppointmentsPresenter(response, caseReference, successAlert).buildViewModel()

    expect(viewModel.notificationBanner).toEqual({
      variant: 'success',
      title: successAlert.title,
      html: successAlert.message,
      dismissible: true,
      showTitleAsHeading: true,
    })
  })

  it('shows a success notification after ICS feedback has been added', () => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [],
      pastAppointments: [],
    }

    const viewModel = new ReferralAppointmentsPresenter(response, caseReference, {
      type: 'ICS_FEEDBACK',
    }).buildViewModel()

    expect(viewModel.notificationBanner).toEqual({
      variant: 'success',
      title: 'ICS feedback added',
      html: undefined,
      dismissible: true,
      showTitleAsHeading: true,
    })
  })

  it('does not show a notification banner when there is no success alert', () => {
    const response: ReferralAppointmentsBffResponseDto = {
      personDetails: { firstName: 'Alex', lastName: 'Example', dateOfBirth: '1980-01-01', crn: 'X123456' },
      upcomingAppointments: [],
      pastAppointments: [],
    }

    const viewModel = new ReferralAppointmentsPresenter(response, caseReference).buildViewModel()

    expect(viewModel.notificationBanner).toBeUndefined()
  })
})

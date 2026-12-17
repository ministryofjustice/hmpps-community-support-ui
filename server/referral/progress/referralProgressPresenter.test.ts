import { randomUUID } from 'crypto'
import { ReferralProgress } from '@community-support-api'
import { addDays, formatDate, subDays } from 'date-fns'
import ReferralProgressPresenter from './referralProgressPresenter'
import buildReferralProgress from '../../testutils/buildReferralProgress'
import { ReferralProgressBannerContent } from './ReferralProgressBannerContent'

describe('ReferralProgressPresenter', () => {
  const baseDate = new Date('2026-03-25T10:00:00')
  const caseReference = 'AB1234CD'

  it('uses the existing schedule query, back link and action plan URL', () => {
    const model = new ReferralProgressPresenter(buildReferralProgress([]), 'CASE-1').buildViewModel()
    expect(model.backLink.href).toBe('/cases-in-progress')
    expect(model.icsAppointmentTable.rows[0][1].html).toContain(
      'href="/referral/CASE-1/create-an-appointment/appointment-details?session=ICS"',
    )
    expect(model.actionPlanTable.rows[0][1].html).toContain('href="/referral/CASE-1/action-plan"')
  })

  it.each([
    ['SCHEDULED', '/referral-details/CASE-1/ics-view-or-change'],
    ['NEEDS_FEEDBACK', '/ics-feedback/CASE-1/APPT-1/attendance'],
    ['CHANGED', '/referral-details/CASE-1/changed-ics-details/APPT-1'],
    ['COMPLETED', '/ics-feedback/CASE-1/session/FEEDBACK-1'],
    ['DID_NOT_ATTEND', '/ics-feedback/CASE-1/session/FEEDBACK-1'],
    ['DID_NOT_HAPPEN', '/ics-feedback/CASE-1/session/FEEDBACK-1'],
  ] as const)('uses the existing action URL for %s', (status, href) => {
    const data = buildReferralProgress([
      { appointmentIcsId: 'APPT-1', event: { status, dateTime: '2999-01-01T10:00:00', icsFeedbackId: 'FEEDBACK-1' } },
    ])
    const model = new ReferralProgressPresenter(data, 'CASE-1').buildViewModel()
    expect(model.icsAppointmentTable.rows[0][2].html).toContain(`href="${href}"`)
    if (status === 'DID_NOT_ATTEND' || status === 'DID_NOT_HAPPEN') {
      expect(model.icsAppointmentTable.rows[0][2].html).toContain(
        'href="/referral/CASE-1/create-an-appointment/appointment-details?session=ICS"',
      )
    }
  })

  it('retains an empty feedback identifier while encoding the case reference', () => {
    const data = buildReferralProgress([
      { appointmentIcsId: 'CURRENT', event: { status: 'CHANGED', dateTime: '2999-01-01T10:00:00' } },
      { appointmentIcsId: 'PREVIOUS', event: { status: 'DID_NOT_ATTEND', dateTime: '2998-01-01T10:00:00' } },
    ])
    const model = new ReferralProgressPresenter(data, 'CASE/1').buildViewModel()
    expect(model.actionPlanTable.rows[0][1].html).toContain('href="/referral/CASE%2F1/action-plan"')
    expect(model.icsAppointmentHistoryTable.rows[0][2].html).toContain('href="/ics-feedback/CASE%2F1/session/"')
    expect(model.icsAppointmentHistoryTable.rows[0][2].html).not.toContain('Reschedule')
  })

  it.each([
    ['SCHEDULED', '/referral-details/CASE%20%2F%3F%25%23%26/ics-view-or-change'],
    ['NEEDS_FEEDBACK', '/ics-feedback/CASE%20%2F%3F%25%23%26/APPT%2F%3F%25%23/attendance'],
    ['CHANGED', '/referral-details/CASE%20%2F%3F%25%23%26/changed-ics-details/APPT%2F%3F%25%23'],
    ['COMPLETED', '/ics-feedback/CASE%20%2F%3F%25%23%26/session/FEEDBACK%2F%3F%25%23'],
    ['DID_NOT_ATTEND', '/ics-feedback/CASE%20%2F%3F%25%23%26/session/FEEDBACK%2F%3F%25%23'],
    ['DID_NOT_HAPPEN', '/ics-feedback/CASE%20%2F%3F%25%23%26/session/FEEDBACK%2F%3F%25%23'],
  ] as const)('encodes all path segments for %s', (status, href) => {
    const data = buildReferralProgress([
      {
        appointmentIcsId: 'APPT/?%#',
        event: { status, dateTime: '2999-01-01T10:00:00', icsFeedbackId: 'FEEDBACK/?%#' },
      },
    ])
    const model = new ReferralProgressPresenter(data, 'CASE /?%#&').buildViewModel()
    expect(model.icsAppointmentTable.rows[0][2].html).toContain(`href="${href}"`)
    expect(model.actionPlanTable.rows[0][1].html).toContain('href="/referral/CASE%20%2F%3F%25%23%26/action-plan"')
    if (status === 'DID_NOT_ATTEND' || status === 'DID_NOT_HAPPEN') {
      expect(model.icsAppointmentTable.rows[0][2].html).toContain(
        'href="/referral/CASE%20%2F%3F%25%23%26/create-an-appointment/appointment-details?session=ICS"',
      )
    }
  })

  it('preserves the schedule query when the case reference is empty', () => {
    const model = new ReferralProgressPresenter(buildReferralProgress([]), '').buildViewModel()
    expect(model.icsAppointmentTable.rows[0][1].html).toContain(
      'href="/referral//create-an-appointment/appointment-details?session=ICS"',
    )
  })

  it('uses the shared navigation with Progress active and Action Plan immediately after it', () => {
    const presenter = new ReferralProgressPresenter(buildReferralProgress([]), caseReference)

    expect(presenter.buildViewModel().navBar).toEqual({
      label: 'Sub navigation',
      items: [
        { text: 'Case details', href: `/referral-details/${caseReference}`, active: false },
        { text: 'Progress', href: `/progress/${caseReference}`, active: true },
        { text: 'Action Plan', href: `/referral/${caseReference}/action-plan`, active: false },
        { text: 'Appointments', href: `/referral/${caseReference}/appointments`, active: false },
        { text: 'Notes', href: `/referral/${caseReference}/notes`, active: false },
        { text: 'Reports', href: `/referral/${caseReference}/reports`, active: false },
        { text: 'Change log', href: '#', active: false },
      ],
    })
  })

  const statusLabel = {
    DID_NOT_HAPPEN: 'Did not happen',
    DID_NOT_ATTEND: 'Did not attend',
  }

  const scheduledIcsSessionBannerContent: ReferralProgressBannerContent = {
    caseReference,
    heading: 'ICS scheduled',
    body: 'The ICS has been scheduled for 27 March 2026 at 1:00pm',
  }

  const submittedSessionFeedbackBannerContent: ReferralProgressBannerContent = {
    caseReference,
    heading: 'Session feedback submitted',
    body: 'You must now reschedule the ICS.',
  }

  const rescheduledIcsSessionBannerContent: ReferralProgressBannerContent = {
    caseReference,
    heading: 'The ICS details have been changed',
  }

  const completedIcsSessionBannerContent: ReferralProgressBannerContent = {
    caseReference,
    heading: 'Session feedback submitted',
    body: 'The ICS is now complete. The probation practitioner will receive an email.',
  }

  describe('when no appointments exist', () => {
    it('renders NOT SCHEDULED table correctly', () => {
      const referralProgressNoAppointment: ReferralProgress = buildReferralProgress([])

      const presenter = new ReferralProgressPresenter(referralProgressNoAppointment, caseReference)
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.head).toEqual([{ text: 'Status' }, { text: 'Action' }])

      expect(viewModel.icsAppointmentTable.rows).toEqual([
        [{ html: expect.stringContaining('Not scheduled') }, { html: expect.stringContaining('Schedule session') }],
      ])
    })

    it('renders Action Plan summary list from referral progress status data', () => {
      const referralProgressNoAppointment: ReferralProgress = buildReferralProgress([])

      const presenter = new ReferralProgressPresenter(referralProgressNoAppointment, caseReference)
      const viewModel = presenter.buildViewModel()

      expect(viewModel.actionPlanTitle).toBe('Action plan')
      expect(viewModel.actionPlanTable.head).toEqual([{ text: 'Status' }, { text: 'Actions' }])
      expect(viewModel.actionPlanTable.rows).toHaveLength(1)
      expect(viewModel.actionPlanTable.rows[0][0].html).toContain('govuk-tag govuk-tag--blue')
      expect(viewModel.actionPlanTable.rows[0][0].html).toContain('In progress')
      expect(viewModel.actionPlanTable.rows[0][1].html).toContain('View action plan')
      expect(viewModel.actionPlanTable.rows[0][1].html).toContain(`/referral/${caseReference}/action-plan`)
    })
  })

  describe('appointment table rendering', () => {
    it('renders one row per appointmentIcsId in the appointment table and the history table', () => {
      const scheduleDate = addDays(new Date(), 2).toISOString()
      const referralProgressWithAppointments = buildReferralProgress([
        { appointmentIcsId: randomUUID(), event: { status: 'SCHEDULED', dateTime: scheduleDate } },
        { appointmentIcsId: randomUUID(), event: { status: 'CHANGED', dateTime: subDays(baseDate, 2).toISOString() } },
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'NEEDS_FEEDBACK', dateTime: subDays(baseDate, 3).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(referralProgressWithAppointments, caseReference)
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.rows).toHaveLength(1)
      expect(viewModel.icsAppointmentHistoryTable.rows).toHaveLength(2)

      expect(viewModel.icsAppointmentTable.rows[0][0].text).toContain(
        formatDate(scheduleDate, "dd MMMM yyyy 'at' h:mmaaa"),
      )
      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain('Scheduled')
      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain('govuk-tag--blue')
      expect(viewModel.icsAppointmentTable.rows[0][2].html).toContain('View or change details')

      expect(viewModel.icsAppointmentHistoryTable.rows[0][0].text).toContain('23 March 2026 at 10:00am')
      expect(viewModel.icsAppointmentHistoryTable.rows[0][1].html).toContain('Changed')
      expect(viewModel.icsAppointmentHistoryTable.rows[0][1].html).toContain('govuk-tag--red')
      expect(viewModel.icsAppointmentHistoryTable.rows[0][2].html).toContain('View session details')

      expect(viewModel.icsAppointmentHistoryTable.rows[1][0].text).toContain('22 March 2026 at 10:00am')
      expect(viewModel.icsAppointmentHistoryTable.rows[1][1].html).toContain('Needs feedback')
      expect(viewModel.icsAppointmentHistoryTable.rows[1][1].html).toContain('govuk-tag--red')
      expect(viewModel.icsAppointmentHistoryTable.rows[1][2].html).toContain('Add attendance and feedback')
    })
  })

  describe('scheduled ICS banner', () => {
    it('shows scheduled ICS success banner', () => {
      const referralProgressWithAppointment = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'SCHEDULED', dateTime: addDays(baseDate, 1).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointment,
        caseReference,
        scheduledIcsSessionBannerContent,
      )

      const viewModel = presenter.buildViewModel()

      expect(viewModel.notificationBanner?.type).toEqual('success')
      expect(viewModel.notificationBanner?.html).toContain('ICS has been scheduled')
    })
  })

  describe('rescheduled ICS banner', () => {
    it('shows rescheduled ICS success banner', () => {
      const referralProgressWithAppointment = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'CHANGED', dateTime: addDays(baseDate, 1).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointment,
        caseReference,
        rescheduledIcsSessionBannerContent,
      )

      const viewModel = presenter.buildViewModel()

      expect(viewModel.notificationBanner?.type).toEqual('success')
      expect(viewModel.notificationBanner?.html).toContain('The ICS details have been changed')
    })
  })

  describe('reschedule ICS banner', () => {
    const scenarios = [
      { name: 'did not happen', finalStatus: 'DID_NOT_HAPPEN' as const },
      { name: 'did not attend', finalStatus: 'DID_NOT_ATTEND' as const },
    ]

    for (const scenario of scenarios) {
      it(`shows reschedule ICS banner after ${scenario.name}`, () => {
        const referralProgressWithAppointment = buildReferralProgress([
          {
            appointmentIcsId: randomUUID(),
            event: { status: 'SCHEDULED', dateTime: addDays(baseDate, 1).toISOString() },
          },
          {
            appointmentIcsId: randomUUID(),
            event: { status: 'NEEDS_FEEDBACK', dateTime: addDays(baseDate, 2).toISOString() },
          },
          {
            appointmentIcsId: randomUUID(),
            event: { status: scenario.finalStatus, dateTime: addDays(baseDate, 3).toISOString() },
          },
        ])

        const presenter = new ReferralProgressPresenter(
          referralProgressWithAppointment,
          caseReference,
          submittedSessionFeedbackBannerContent,
        )

        const viewModel = presenter.buildViewModel()

        expect(viewModel.notificationBanner?.type).toEqual('success')
        expect(viewModel.notificationBanner?.html).toContain('Session feedback submitted')
        expect(viewModel.notificationBanner?.html).toContain('You must now reschedule the ICS.')
      })
    }
  })

  describe('completed ICS banner', () => {
    it('shows completed ICS success banner', () => {
      const referralProgressWithAppointment = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'SCHEDULED', dateTime: addDays(baseDate, 1).toISOString() },
        },
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'NEEDS_FEEDBACK', dateTime: addDays(baseDate, 2).toISOString() },
        },
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'COMPLETED', dateTime: addDays(baseDate, 3).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointment,
        caseReference,
        completedIcsSessionBannerContent,
      )

      const viewModel = presenter.buildViewModel()

      expect(viewModel.notificationBanner?.type).toEqual('success')
      expect(viewModel.notificationBanner?.html).toContain('Session feedback submitted')
      expect(viewModel.notificationBanner?.html).toContain(
        'The ICS is now complete. The probation practitioner will receive an email.',
      )
    })
  })

  describe('appointment status rendering', () => {
    const scenarios = [
      {
        name: 'did not happen',
        finalStatus: 'DID_NOT_HAPPEN' as const,
        hour: 10,
      },
      {
        name: 'did not attend',
        finalStatus: 'DID_NOT_ATTEND' as const,
        hour: 13,
      },
    ]

    for (const scenario of scenarios) {
      it(`renders ${scenario.name} correctly`, () => {
        const referralProgressWithAppointment = buildReferralProgress([
          {
            appointmentIcsId: randomUUID(),
            event: { status: 'SCHEDULED', dateTime: addDays(baseDate, 0).toISOString() },
          },
          {
            appointmentIcsId: randomUUID(),
            event: { status: 'NEEDS_FEEDBACK', dateTime: addDays(baseDate, 1).toISOString() },
          },
          {
            appointmentIcsId: randomUUID(),
            event: {
              status: scenario.finalStatus,
              dateTime: addDays(baseDate.setHours(scenario.hour), 2).toISOString(),
            },
          },
        ])

        const presenter = new ReferralProgressPresenter(referralProgressWithAppointment, caseReference)
        const viewModel = presenter.buildViewModel()

        expect(viewModel.notificationBanner).toBeUndefined()
        expect(viewModel.icsAppointmentHistoryTable.rows[1][1].html).toContain(statusLabel[scenario.finalStatus])
      })
    }
  })

  describe('banner case reference validation', () => {
    it('does not render notification banner when banner case reference does not match current referral', () => {
      const referralProgressWithAppointment = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'SCHEDULED', dateTime: addDays(baseDate, 1).toISOString() },
        },
      ])

      const bannerForDifferentCaseReference: ReferralProgressBannerContent = {
        caseReference: 'ZZ9999ZZ',
        heading: 'ICS scheduled',
        body: 'The ICS has been scheduled for 27 March 2026 at 1:00pm',
      }

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointment,
        caseReference,
        bannerForDifferentCaseReference,
      )

      const viewModel = presenter.buildViewModel()

      expect(viewModel.notificationBanner).toBeUndefined()
    })
  })

  describe('scheduled appointment in past', () => {
    it('renders as Needs Feedback and action links change accordingly', () => {
      const referralProgressWithAppointments = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'SCHEDULED', dateTime: subDays(baseDate, 1).toISOString() },
        },
        { appointmentIcsId: randomUUID(), event: { status: 'CHANGED', dateTime: subDays(baseDate, 2).toISOString() } },
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'NEEDS_FEEDBACK', dateTime: subDays(baseDate, 3).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(referralProgressWithAppointments, caseReference)
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain('Needs feedback')
      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain('govuk-tag--red')
      expect(viewModel.icsAppointmentTable.rows[0][2].html).toContain('Add attendance and feedback')
    })
  })

  describe('probation practitioner action visibility', () => {
    it('does not show schedule session when no appointments exist', () => {
      const referralProgressNoAppointment: ReferralProgress = buildReferralProgress([])

      const presenter = new ReferralProgressPresenter(referralProgressNoAppointment, caseReference, undefined, 'delius')
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.head).toEqual([{ text: 'Status' }])
      expect(viewModel.icsAppointmentTable.rows[0][0].html).toContain('Not scheduled')
      expect(viewModel.icsAppointmentTable.rows[0]).toHaveLength(1)
    })

    it('does not show view or change details for a future scheduled appointment', () => {
      const referralProgressWithAppointments = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'SCHEDULED', dateTime: addDays(new Date(), 1).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointments,
        caseReference,
        undefined,
        'delius',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.head).toEqual([{ text: 'Date and time' }, { text: 'Status' }])
      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain('Scheduled')
      expect(viewModel.icsAppointmentTable.rows[0]).toHaveLength(2)
    })

    it('does not show add attendance and feedback when awaiting feedback', () => {
      const referralProgressWithAppointments = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'SCHEDULED', dateTime: subDays(baseDate, 1).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointments,
        caseReference,
        undefined,
        'delius',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.head).toEqual([{ text: 'Date and time' }, { text: 'Status' }])
      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain('Needs feedback')
      expect(viewModel.icsAppointmentTable.rows[0]).toHaveLength(2)
    })

    it('shows view feedback when completed', () => {
      const referralProgressWithAppointments = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status: 'COMPLETED', dateTime: addDays(baseDate, 1).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointments,
        caseReference,
        undefined,
        'delius',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain('Completed')
      expect(viewModel.icsAppointmentTable.rows[0][2].html).toContain('View feedback')
    })

    it.each([
      ['DID_NOT_HAPPEN' as const, 'Did not happen'],
      ['DID_NOT_ATTEND' as const, 'Did not attend'],
    ])('shows only view feedback for %s status', (status, expectedLabel) => {
      const referralProgressWithAppointments = buildReferralProgress([
        {
          appointmentIcsId: randomUUID(),
          event: { status, dateTime: addDays(baseDate, 1).toISOString() },
        },
      ])

      const presenter = new ReferralProgressPresenter(
        referralProgressWithAppointments,
        caseReference,
        undefined,
        'delius',
      )
      const viewModel = presenter.buildViewModel()

      expect(viewModel.icsAppointmentTable.rows[0][1].html).toContain(expectedLabel)
      expect(viewModel.icsAppointmentTable.rows[0][2].html).toContain('View feedback')
    })
  })
})

import { IcsAppointmentDetailsBffDto } from '@community-support-api'
import { Response } from 'express'
import ViewSessionDetailsPresenter from './ViewSessionDetailsPresenter'
import { ViewSessionDetailsViewModel } from './ViewSessionDetailsViewModel'
import { globalContent } from '../../../assets/content/GlobalContent'

describe('ViewSessionDetailsPresenter', () => {
  let res: Response

  const caseRefId = 'AB1234CD'
  const icsId = 'ics-123'
  const icsFeedbackId = 'feedback-456'

  const buildDetails = (overrides: Partial<IcsAppointmentDetailsBffDto> = {}): IcsAppointmentDetailsBffDto => ({
    icsFeedbackId,
    referralFirstName: 'Alex',
    bookedByName: 'Sam Booker',
    bookedByEmailAddress: 'sam@example.com',
    date: '2026-03-05',
    startTime: { hour: 9, minute: 5, amPm: 'am' },
    sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL', whyNotInPersonReason: 'Client preferred phone' },
    sessionCommunications: ['Phone', 'Email'],
    icsHistory: [],
    ...overrides,
  })

  const renderViewModel = (details = buildDetails()): ViewSessionDetailsViewModel => {
    new ViewSessionDetailsPresenter(details, caseRefId, icsId).renderPage(res)
    return (res.render as jest.Mock).mock.calls[0][1].content
  }

  const rowText = (viewModel: ViewSessionDetailsViewModel, key: string) =>
    viewModel.sessionDetailsSummary.rows.find(row => row.key.text === key)?.value

  beforeEach(() => {
    res = { render: jest.fn() } as unknown as Response
  })

  it('returns to the appointments tab and keeps the return target on the tabs when coming from appointments', () => {
    new ViewSessionDetailsPresenter(
      buildDetails({ icsFeedbackId: 'fb-1' }),
      caseRefId,
      icsId,
      'appointments',
    ).renderPage(res)
    const viewModel = (res.render as jest.Mock).mock.calls[0][1].content as ViewSessionDetailsViewModel

    expect(viewModel.backLink).toEqual({ href: `/referral/${caseRefId}/appointments` })
    expect(viewModel.subNavigationArgs.items.map(item => item.href)).toEqual([
      `/ics-feedback/${caseRefId}/session/${icsId}/details?from=appointments`,
      `/ics-feedback/${caseRefId}/session/fb-1?from=appointments`,
    ])
  })

  it('renders the session details page with its tab active', () => {
    const viewModel = renderViewModel()

    expect(res.render).toHaveBeenCalledWith('appointment/viewSessionDetails', expect.anything())
    expect(viewModel.pageTitle).toBe(globalContent.icsFeedback.id.session.details.pageTitle)
    expect(viewModel.backLink).toEqual({ href: `/progress/${caseRefId}` })
    expect(viewModel.subNavigationArgs).toEqual({
      label: globalContent.icsFeedback.id.session.layout.sideNavigationLabel,
      items: [
        { href: `/ics-feedback/${caseRefId}/session/${icsId}/details`, text: 'Session details', active: true },
        { href: `/ics-feedback/${caseRefId}/session/${icsFeedbackId}`, text: 'Feedback', active: false },
      ],
    })
  })

  it('hides the feedback tab when no feedback exists', () => {
    const viewModel = renderViewModel(buildDetails({ icsFeedbackId: null }))

    expect(viewModel.subNavigationArgs.items).toEqual([
      { href: `/ics-feedback/${caseRefId}/session/${icsId}/details`, text: 'Session details', active: true },
    ])
  })

  describe('session details summary', () => {
    it('formats the date, start time, method, reason and informed by', () => {
      const viewModel = renderViewModel()

      expect(rowText(viewModel, 'Date')).toEqual({ text: '05 Mar 2026' })
      expect(rowText(viewModel, 'Start time')).toEqual({ text: '9:05 am' })
      expect(rowText(viewModel, 'Method')).toEqual({ text: 'Phone call' })
      expect(rowText(viewModel, 'Reason session was not in-person')).toEqual({ text: 'Client preferred phone' })
      expect(rowText(viewModel, 'How was Alex informed about the session')).toEqual({ text: 'Phone, Email' })
    })

    it('shows who booked the session with a mailto link', () => {
      const viewModel = renderViewModel()

      const { html } = rowText(viewModel, 'Booked by') as { html: string }
      expect(html).toContain('Sam Booker')
      expect(html).toContain('<a href="mailto:sam@example.com">sam@example.com</a>')
    })

    it('escapes the booker name and email address', () => {
      const viewModel = renderViewModel(
        buildDetails({ bookedByName: '<script>alert(1)</script>', bookedByEmailAddress: 'a"b@example.com' }),
      )

      const { html } = rowText(viewModel, 'Booked by') as { html: string }
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
      expect(html).toContain('<a href="mailto:a&quot;b@example.com">a&quot;b@example.com</a>')
      expect(html).not.toContain('<script>')
    })

    it.each([null, undefined, ''])('omits the reason row when whyNotInPersonReason is %p', reason => {
      const viewModel = renderViewModel(
        buildDetails({
          sessionMethod: { type: 'PHONE', appointmentCategory: 'VIRTUAL', whyNotInPersonReason: reason },
        }),
      )

      expect(rowText(viewModel, 'Reason session was not in-person')).toBeUndefined()
    })
  })

  describe('appointment history', () => {
    it('has no history when there are no previous appointments', () => {
      const viewModel = renderViewModel()

      expect(viewModel.hasHistory).toBe(false)
      expect(viewModel.historyTable.rows).toEqual([])
    })

    it('renders a row per history item with a status tag and a link to its session details', () => {
      const viewModel = renderViewModel(
        buildDetails({
          icsHistory: [
            { appointmentIcsId: 'ics-1', dateAndTime: '2026-03-05T14:30:00', status: 'COMPLETED' },
            { appointmentIcsId: 'ics-2', dateAndTime: '2026-03-01T09:00:00', status: 'DID_NOT_ATTEND' },
          ],
        }),
      )

      expect(viewModel.hasHistory).toBe(true)
      expect(viewModel.historyTable.head).toHaveLength(
        globalContent.icsFeedback.id.session.details.appointmentHistoryColumnHeaders.length,
      )
      expect(viewModel.historyTable.rows).toEqual([
        [
          { text: '05 March 2026 at 2:30pm' },
          { html: '<span class="govuk-tag govuk-tag--green">Completed</span>' },
          { html: `<a href="/ics-feedback/${caseRefId}/session/ics-1/details">View session details</a>` },
        ],
        [
          { text: '01 March 2026 at 9:00am' },
          { html: '<span class="govuk-tag govuk-tag--purple">Did not attend</span>' },
          { html: `<a href="/ics-feedback/${caseRefId}/session/ics-2/details">View session details</a>` },
        ],
      ])
    })
  })
})

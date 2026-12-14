import { Response } from 'express'
import ViewSessionDetailsPresenter from './ViewSessionDetailsPresenter'
import { globalContent } from '../../../assets/content/GlobalContent'
import IcsFeedbackResponseFactory from '../../testutils/factories/IcsFeedbackSubmissionResponse'

describe('ViewSessionDetailsPresenter', () => {
  let res: Response

  const caseRefId = 'AB1234CD'
  const feedback = IcsFeedbackResponseFactory.build({ id: 'session-123' })

  beforeEach(() => {
    res = {
      render: jest.fn(),
    } as unknown as Response
  })

  it('renders the session details skeleton with its tab active', () => {
    new ViewSessionDetailsPresenter(feedback, caseRefId).renderPage(res)

    expect(res.render).toHaveBeenCalledWith(
      'appointment/viewSessionDetails',
      expect.objectContaining({
        content: expect.objectContaining({
          pageHeader: 'Session details',
          pageTitle: globalContent.icsFeedback.id.session.layout.sessionDetailsSideTabText,
          backLink: { href: `/progress/${caseRefId}` },
          appointmentDetailsSummary: expect.objectContaining({
            card: { title: { text: 'Appointment details' } },
            rows: expect.arrayContaining([
              { key: { text: 'Method' }, value: { text: 'Phone call' } },
              { key: { text: 'Reason session was not in-person' }, value: { text: 'Client preferred phone' } },
            ]),
          }),
          subNavigationArgs: {
            label: globalContent.icsFeedback.id.session.layout.sideNavigationLabel,
            items: [
              {
                href: `/ics-feedback/${caseRefId}/session/${feedback.id}/details`,
                text: 'Session details',
                active: true,
              },
              {
                href: `/ics-feedback/${caseRefId}/session/${feedback.id}`,
                text: 'Feedback',
                active: false,
              },
            ],
          },
        }),
      }),
    )
  })
})

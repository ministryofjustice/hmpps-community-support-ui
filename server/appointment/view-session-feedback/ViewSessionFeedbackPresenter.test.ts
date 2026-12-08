import { Response } from 'express'
import ViewSessionFeedbackPresenter from './ViewSessionFeedbackPresenter'
import { ViewSessionFeedbackViewModel } from './ViewSessionFeedbackViewModel'
import IcsFeedbackResponseFactory from '../../testutils/factories/IcsFeedbackSubmissionResponse'
import { globalContent } from '../../../assets/content/GlobalContent'

describe('ViewSessionFeedbackPresenter', () => {
  let res: Response

  const caseRefId = 'AB1234CD'
  const icsFeedbackSubmissionResponse = IcsFeedbackResponseFactory.build()

  const renderViewModel = (response = icsFeedbackSubmissionResponse): ViewSessionFeedbackViewModel => {
    new ViewSessionFeedbackPresenter(response, caseRefId).renderPage(res)

    return (res.render as jest.Mock).mock.calls[0][1].content
  }

  beforeEach(() => {
    res = {
      render: jest.fn(),
    } as unknown as Response
  })

  it('renders the feedback page with the feedback tab active', () => {
    const viewModel = renderViewModel()

    expect(res.render).toHaveBeenCalledWith('appointment/viewSessionFeedback', expect.anything())
    expect(viewModel.pageHeader).toBe('View session feedback')
    expect(viewModel.backLink).toEqual({ href: `/progress/${caseRefId}` })
    expect(viewModel.subNavigationArgs).toEqual({
      label: globalContent.icsFeedback.id.session.layout.sideNavigationLabel,
      items: [
        {
          href: `/ics-feedback/${caseRefId}/session/${icsFeedbackSubmissionResponse.id}/details`,
          text: 'Session details',
          active: false,
        },
        {
          href: `/ics-feedback/${caseRefId}/session/${icsFeedbackSubmissionResponse.id}`,
          text: 'Feedback',
          active: true,
        },
      ],
    })
  })

  it('shows attended-session feedback', () => {
    const viewModel = renderViewModel(
      IcsFeedbackResponseFactory.build({
        recordSessionDidSessionHappen: true,
        sessionFeedbackWhatHappened: 'Discussed the action plan',
        sessionFeedbackBehaviour: 'Engaged',
        sessionFeedbackStrengthsIdentified: 'Good communication',
        sessionDetailsWasPersonLate: true,
        sessionDetailsLateReason: 'Missed the bus',
        sessionDetailsDuration: '45 minutes',
      }),
    )

    expect(viewModel.sessionDetailsSummary?.rows).toEqual([
      { key: { text: 'Was Alex late?' }, value: { text: 'Yes' } },
      { key: { text: 'Why Alex was late' }, value: { text: 'Missed the bus' } },
      { key: { text: 'Session duration' }, value: { text: '45 minutes' } },
    ])
    expect(viewModel.sessionFeedbackSummary.rows).toEqual([
      { key: { text: 'What happened in the session' }, value: { text: 'Discussed the action plan' } },
      { key: { text: 'How Alex behaved' }, value: { text: 'Engaged' } },
      { key: { text: 'Strengths identified' }, value: { text: 'Good communication' } },
    ])
    expect(viewModel.issuesAndConcernsSummary).toBeDefined()
    expect(viewModel.additionalSupportNeedsSummary).toBeDefined()
    expect(viewModel.nextStepsSummary).toBeDefined()
  })

  it('shows the reason the session did not happen when the person attended', () => {
    const viewModel = renderViewModel(
      IcsFeedbackResponseFactory.build({
        recordSessionDidSessionHappen: false,
        recordSessionDidPersonAttend: true,
        recordSessionNotHappenReason: 'SERVICE_PROVIDER_ISSUE',
        recordSessionNotHappenReasonDetails: 'Room booking cancelled',
      }),
    )

    expect(viewModel.sessionFeedbackSummary.rows).toEqual([
      {
        key: { text: 'Why the session did not happen' },
        value: { text: 'Service provider issue: Room booking cancelled' },
      },
    ])
    expect(viewModel.issuesAndConcernsSummary).toBeUndefined()
    expect(viewModel.additionalSupportNeedsSummary).toBeUndefined()
    expect(viewModel.nextStepsSummary).toBeUndefined()
    expect(viewModel.sessionDetailsSummary).toBeUndefined()
    expect(viewModel.recordSessionAttendanceSummary?.rows).toEqual([
      { key: { text: 'Did the session happen?' }, value: { text: 'No' } },
      { key: { text: 'Did Alex come to the appointment?' }, value: { text: 'Yes' } },
    ])
  })

  it('shows contact attempts and the reason when the person did not attend', () => {
    const viewModel = renderViewModel(
      IcsFeedbackResponseFactory.build({
        recordSessionDidSessionHappen: false,
        recordSessionDidPersonAttend: false,
        recordSessionHowTheyTriedToContactThePerson: 'Called and left a voicemail',
        recordSessionReasonsTheyDidNotAttend: 'They were unwell',
      }),
    )

    expect(viewModel.sessionFeedbackSummary.rows).toEqual([
      { key: { text: 'How did you try to contact Alex?' }, value: { text: 'Called and left a voicemail' } },
      { key: { text: 'Reason they did not attend' }, value: { text: 'They were unwell' } },
    ])
    expect(viewModel.recordSessionAttendanceSummary?.rows).toEqual([
      { key: { text: 'Did the session happen?' }, value: { text: 'No' } },
      { key: { text: 'Did Alex come to the appointment?' }, value: { text: 'No' } },
    ])
  })
})

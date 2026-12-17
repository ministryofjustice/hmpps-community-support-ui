import RecordSessionDetailsPresenter from './RecordSessionDetailsPresenter'

describe('RecordSessionDetailsPresenter back link', () => {
  const caseRefId = 'X12345'
  const data = {
    referralFirstName: 'Alex',
    appointmentDate: '2026-10-09',
    appointmentTime: { hour: 2, minute: 30, amPm: 'pm' as const },
  }

  const backLinkFor = (didSessionTakePlaceAsPlanned: boolean | undefined) =>
    new RecordSessionDetailsPresenter(caseRefId, data, undefined, didSessionTakePlaceAsPlanned, {
      list: [],
      messages: {},
    }).buildViewModel().backLink.href

  it.each([
    [true, `/ics-feedback/${caseRefId}/did-session-take-place`],
    [undefined, `/ics-feedback/${caseRefId}/did-session-take-place`],
    [false, `/ics-feedback/${caseRefId}/how-session-took-place`],
  ])('when as planned is %s links back to %s', (asPlanned, expected) => {
    expect(backLinkFor(asPlanned)).toBe(expected)
  })
})

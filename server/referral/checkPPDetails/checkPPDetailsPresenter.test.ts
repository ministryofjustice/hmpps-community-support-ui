import { Person, ProbationPractitionerDetails } from '@community-support-api'
import CheckPPDetailsPresenter from './checkPPDetailsPresenter'

describe('CheckPPDetailsPresenter', () => {
  it('links back to the draft task list', () => {
    const person = {
      firstName: 'Alex',
      lastName: 'River',
      personIdentifier: 'X123456',
      dateOfBirth: '20 February 1975',
    } as Person
    const presenter = new CheckPPDetailsPresenter(person, {} as ProbationPractitionerDetails)

    expect(presenter.buildViewModel().backLinkArgs).toEqual({ text: 'Back', href: '/referral/task-list' })
  })
})

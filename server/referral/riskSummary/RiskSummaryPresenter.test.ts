import { CommunitySupportRiskDto } from '@community-support-api'
import RiskSummaryPresenter from './RiskSummaryPresenter'

jest.useFakeTimers().setSystemTime(new Date('2026-07-15'))

describe('RiskSummaryPresenter', () => {
  const risk: CommunitySupportRiskDto = {
    firstName: 'Alex',
    lastName: 'River',
    crn: 'X123456',
    dateOfBirth: '1975-02-20',
    assessmentWithin12Months: true,
    assessedOn: '2026-02-28T09:00:00',
    riskToSelf: {
      suicide: {
        risk: 'YES',
        previous: 'YES',
        previousConcernsText: 'Previous attempt in 2022 while in custody.',
        current: 'YES',
        currentConcernsText: 'Expressed suicidal ideation during last supervision.',
      },
      selfHarm: {
        risk: 'DK',
        previous: 'DK',
        previousConcernsText: null,
        current: 'DK',
        currentConcernsText: 'User confirmed no self-harm concerns following review.',
      },
      custody: {
        risk: 'NO',
        previous: 'NO',
        previousConcernsText: null,
        current: 'NO',
        currentConcernsText: null,
      },
      hostelSetting: {
        risk: 'NO',
        previous: 'NO',
        previousConcernsText: null,
        current: 'NO',
        // Case worker edited this via the edit page despite OASys recording 'NO' - the edit should win.
        currentConcernsText: 'User updated: no ongoing hostel setting concerns identified during review.',
      },
      vulnerability: {
        risk: 'YES',
        previous: 'NO',
        previousConcernsText: null,
        current: 'YES',
        currentConcernsText: 'Mental health deterioration noted by GP.',
      },
    },
    additionalInformation: 'Known to associate with a co-defendant in the local area.',
    summary: {
      whoIsAtRisk: 'Public, known adults and staff are at risk.',
      natureOfRisk: 'Physical violence and intimidation towards others.',
      riskImminence: 'Risk is immediate, particularly when under the influence of alcohol.',
      riskIncreaseFactors: 'Alcohol and drug misuse.',
      riskMitigationFactors: 'Regular probation contact.',
      analysisOfRiskFactors: 'Pattern of domestic violence linked to substance misuse.',
      riskInCommunity: { HIGH: ['Public'] },
      riskInCustody: { LOW: ['Public'] },
      overallRiskLevel: 'VERY_HIGH',
    },
  }

  test('builds correct view model', () => {
    // Deliberately distinct from the CRN, to prove the back link uses the referral id, not the CRN.
    const presenter = new RiskSummaryPresenter(risk, 'referral-uuid-1')
    const viewModel = presenter.buildViewModel()

    expect(viewModel.pageTitle).toBe('OASys risk information')
    expect(viewModel.backLink.href).toBe('/referral/task-list')
    expect(viewModel.heading).toBe('Alex River')
    expect(viewModel.subheading).toBe('OASys risk information')
    expect(viewModel.crn).toBe('X123456')
    expect(viewModel.dateOfBirth).toBe('20 February 1975 (51 years old)')
    expect(viewModel.lastUpdated).toBe('28 February 2026')

    const [whoIsAtRisk, natureOfRisk, riskImminence, selfHarm, suicide, hostelSetting, vulnerability, additional] =
      viewModel.rows

    expect(whoIsAtRisk.heading).toBe('Who is at risk')
    expect(whoIsAtRisk.content).toBe('Public, known adults and staff are at risk.')
    expect(whoIsAtRisk.changeLink).toEqual({
      href: '/referral/task-list/edit-risk-summary#riskSummaryWhoIsAtRisk',
      text: 'Change',
    })

    expect(natureOfRisk.content).toBe('Physical violence and intimidation towards others.')
    expect(riskImminence.content).toBe('Risk is immediate, particularly when under the influence of alcohol.')

    expect(selfHarm.heading).toBe('Risk of self-harm')
    expect(selfHarm.indicator).toBeUndefined()
    expect(selfHarm.content).toBe('User confirmed no self-harm concerns following review.')

    expect(suicide.heading).toBe('Risk of suicide')
    expect(suicide.indicator).toBeUndefined()
    expect(suicide.content).toBe('Expressed suicidal ideation during last supervision.')

    expect(hostelSetting.heading).toBe('Concerns in relation to coping in a hostel setting')
    expect(hostelSetting.indicator).toBeUndefined()
    expect(hostelSetting.content).toBe('User updated: no ongoing hostel setting concerns identified during review.')

    expect(vulnerability.heading).toBe('Concerns in relation to vulnerability')
    expect(vulnerability.indicator).toBeUndefined()
    expect(vulnerability.content).toBe('Mental health deterioration noted by GP.')

    expect(additional.heading).toBe('Additional information')
    expect(additional.content).toBe('Known to associate with a co-defendant in the local area.')
    expect(additional.changeLink).toEqual({
      href: '/referral/task-list/edit-risk-summary#additionalInformation',
      text: 'Change',
    })

    expect(viewModel.button.text).toBe('Save and continue')
  })

  test('preserves every change link anchor', () => {
    const viewModel = new RiskSummaryPresenter(risk, 'referral-uuid-1').buildViewModel()
    expect(viewModel.rows.map(row => row.changeLink.href)).toEqual([
      '/referral/task-list/edit-risk-summary#riskSummaryWhoIsAtRisk',
      '/referral/task-list/edit-risk-summary#riskSummaryNatureOfRisk',
      '/referral/task-list/edit-risk-summary#riskSummaryRiskImminence',
      '/referral/task-list/edit-risk-summary#riskToSelfSelfHarm',
      '/referral/task-list/edit-risk-summary#riskToSelfSuicide',
      '/referral/task-list/edit-risk-summary#riskToSelfHostelSetting',
      '/referral/task-list/edit-risk-summary#riskToSelfVulnerability',
      '/referral/task-list/edit-risk-summary#additionalInformation',
    ])
  })

  test('falls back to default text when summary and risk fields are missing', () => {
    const presenter = new RiskSummaryPresenter(
      {
        firstName: 'Alex',
        lastName: 'River',
        crn: 'X123456',
        dateOfBirth: '1975-02-20',
        assessmentWithin12Months: false,
        assessedOn: null,
        riskToSelf: null,
        summary: null,
      },
      'referral-uuid-1',
    )

    const viewModel = presenter.buildViewModel()

    expect(viewModel.lastUpdated).toBe('Not available')
    const [whoIsAtRisk, , , selfHarm, , , , additional] = viewModel.rows
    expect(whoIsAtRisk.content).toBe('Not available')
    expect(selfHarm.indicator).toBe('Not available')
    expect(selfHarm.content).toBe('')
    expect(additional.content).toBe('None')
  })

  test('shows the indicator badge when there is no concerns text, rather than showing both', () => {
    const presenter = new RiskSummaryPresenter(
      {
        ...risk,
        riskToSelf: {
          ...risk.riskToSelf,
          suicide: { risk: 'YES', currentConcernsText: null },
        },
      },
      'referral-uuid-1',
    )

    const viewModel = presenter.buildViewModel()

    const [, , , , suicide] = viewModel.rows
    expect(suicide.indicator).toBe('Yes')
    expect(suicide.content).toBe('')
  })
})

import { TaskListStatusDto } from '@community-support-api'
import TaskListPresenter from './TaskListPresenter'

const baseTaskListState: TaskListStatusDto = {
  refereeName: { firstName: 'John', lastName: 'Smith' },
  confirmPersonalDetailsStatus: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
  checkRiskInformationStatus: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
  selectAnAreaForReferralStatus: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
  selectThePersonsNeedsStatus: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
  addAdditionalSupportNeedsStatus: {
    completed: false,
    statusText: 'Incomplete',
    tag: 'govuk-tag--blue',
  },
  addAdditionalInformationStatus: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
  contactDetailsStatus: {
    isProbationPractitioner: false,
    status: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
  },
  checkYourAnswersStatus: { completed: false, statusText: 'Cannot Start Yet', tag: null },
}

describe('TaskListPresenter - Page Rendering', () => {
  it('uses the existing destinations for every task and both contact variants', () => {
    const data: TaskListStatusDto = {
      ...baseTaskListState,
      checkYourAnswersStatus: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
    }
    const model = new TaskListPresenter(data).buildViewModel()
    const sections = model.taskListItemsBySection
    expect(model.backLink.href).toBe('/referral/new/find-a-person')
    expect(sections.personalDetails.taskList.items.map(item => item.href)).toEqual([
      '/referral/task-list/confirm-personal-details',
      '/referral/task-list/view-risk-summary',
      '/referral/task-list/additional-support-needs',
    ])
    expect(sections.referralInformation.taskList.items.map(item => item.href)).toEqual([
      '/referral/task-list/select-person-needs',
      '/referral/task-list/select-an-area-for-referral',
      '/referral/task-list/service-end-date',
    ])
    expect(sections.contactDetails.taskList.items[0].href).toBe('/referral/new/add-contact-details')
    expect(sections.checkAnswers.taskList.items[0].href).toBe('/referral/check-referral-information')

    const practitioner = new TaskListPresenter({
      ...data,
      contactDetailsStatus: { ...data.contactDetailsStatus, isProbationPractitioner: true },
    }).buildViewModel()
    expect(practitioner.taskListItemsBySection.contactDetails.taskList.items[0].href).toBe(
      '/referral/task-list/check-probation-practitioner-details',
    )
  })

  describe('check your answers', () => {
    test('check answers is plain text when it shows Cannot Start Yet', () => {
      const presenter = new TaskListPresenter(baseTaskListState)
      const viewModel = presenter.buildViewModel()

      const { checkAnswers } = viewModel.taskListItemsBySection
      expect(checkAnswers.taskList.items[0].status).toEqual({ text: 'Cannot Start Yet' })
      expect(checkAnswers.taskList.items[0].title.text).toBe('Check answers and submit the referral')
      expect(checkAnswers.taskList.items[0].href).toBeUndefined()
    })
    test('check answers is a link when it shows Incomplete', () => {
      const taskListState = {
        ...baseTaskListState,
        checkYourAnswersStatus: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
      }
      const presenter = new TaskListPresenter(taskListState)
      const viewModel = presenter.buildViewModel()

      const { checkAnswers } = viewModel.taskListItemsBySection
      expect(checkAnswers.taskList.items[0].status).toEqual({
        tag: { text: 'Incomplete', classes: 'govuk-tag--blue' },
      })
      expect(checkAnswers.taskList.items[0].title.text).toBe('Check answers and submit the referral')
      expect(checkAnswers.taskList.items[0].href).toBe('/referral/check-referral-information')
    })
  })

  describe('contact details section', () => {
    test('renders correct content', () => {
      const taskListState: TaskListStatusDto = { ...baseTaskListState }
      const presenter = new TaskListPresenter(taskListState)
      const viewModel = presenter.buildViewModel()

      // Basic page info
      expect(viewModel.pageHeader).toBe('John Smith')
      expect(viewModel.pageSubHeader).toBe('Make a referral')
      expect(viewModel.backLink.href).toBe('/referral/new/find-a-person')

      // Task list structure
      const sections = viewModel.taskListItemsBySection

      expect(sections.personalDetails.title).toBe('About John')
      expect(sections.personalDetails.taskList.items).toHaveLength(3)

      expect(sections.referralInformation.title).toBe('Referral information')
      expect(sections.referralInformation.taskList.items).toHaveLength(3)

      expect(sections.contactDetails.title).toBe('Referral contact details')
      expect(sections.checkAnswers.title).toBe('Check answers and submit')

      expect(sections.checkAnswers.taskList.items[0].href).toBeUndefined()

      expect(sections.personalDetails.taskList.items[0].status.tag.text).toBe('Incomplete')
      expect(sections.referralInformation.taskList.items[0].status.tag.text).toBe('Incomplete')
    })
    test('shows the add contact details task when the main point of contact has been added', () => {
      const taskListState: TaskListStatusDto = {
        ...baseTaskListState,
        contactDetailsStatus: {
          isProbationPractitioner: false,
          status: { completed: true, statusText: 'Completed', tag: 'govuk-tag--green' },
        },
      }
      const presenter = new TaskListPresenter(taskListState)
      const viewModel = presenter.buildViewModel()

      const { items } = viewModel.taskListItemsBySection.contactDetails.taskList
      expect(items).toHaveLength(1)
      expect(items[0].title.text).toBe('Add details of main point of contact')
      expect(items[0].href).toBe('/referral/new/add-contact-details')
      expect(items[0].status.tag.text).toBe('Completed')
    })

    test('derives the contact details status from addMainPointOfContactCompleted, not addDetailsOfMainPointOfContactCompleted', () => {
      const taskListState: TaskListStatusDto = {
        ...baseTaskListState,
        contactDetailsStatus: {
          isProbationPractitioner: false,
          status: { completed: false, statusText: 'Incomplete', tag: 'govuk-tag--blue' },
        },
      }
      const presenter = new TaskListPresenter(taskListState)
      const viewModel = presenter.buildViewModel()

      const { items } = viewModel.taskListItemsBySection.contactDetails.taskList
      expect(items[0].status.tag.text).toBe('Incomplete')
    })
  })
})

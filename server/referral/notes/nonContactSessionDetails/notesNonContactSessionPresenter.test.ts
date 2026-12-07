import { globalContent } from '../../../../assets/content/GlobalContent'
import NotesNonContactSessionPresenter from './notesNonContactSessionPresenter'
import { ErrorMiddlewareErrors } from '../../../@types/express'

describe('NotesNonContactSessionPresenter', () => {
  const caseReference = 'AB1234CD'
  const content = globalContent.referral.id.notes['non-contact-session-details']

  test('build static content in view model', () => {
    const viewModel = new NotesNonContactSessionPresenter(caseReference, {}).buildViewModel()

    expect(viewModel.backLink.href).toBe(content.backLink.replace('{{ id }}', caseReference))
    expect(viewModel.pageHeader).toBe(content.pageHeader)
    expect(viewModel.date.label.text).toBe(content.date.label)
    expect(viewModel.date.hint.text).toBe(content.date.hint)
    expect(viewModel.time.fieldset.legend.text).toBe(content.time.label)
    expect(viewModel.title.label.text).toBe(content.title.label)
    expect(viewModel.activity.label.text).toBe(content.activity.label)
    expect(viewModel.activity.maxlength).toBe(content.activity.maxLength.toString())
    expect(viewModel.submitButton.text).toBe(content.buttonText)
  })

  test('persists inputs from session data', () => {
    const viewModel = new NotesNonContactSessionPresenter(caseReference, {
      date: '01/01/2025',
      'time-Hour': '1',
      'time-Minute': '30',
      title: 'Note title',
      activity: 'Note activity',
    }).buildViewModel()

    expect(viewModel.date.value).toEqual('01/01/2025')
    expect(viewModel.time.items[0].value).toEqual('1')
    expect(viewModel.time.items[1].value).toEqual('30')
    expect(viewModel.title.value).toEqual('Note title')
    expect(viewModel.activity.value).toEqual('Note activity')
  })

  test('shows validation errors correctly', () => {
    const validationErrors: ErrorMiddlewareErrors = {
      list: [
        { text: 'Enter a date' },
        { text: 'Enter how long it took' },
        { text: 'Enter a title' },
        { text: 'Enter the activity' },
      ],
      messages: {
        date: { text: 'Enter a date' },
        'time-Hour': { text: 'Enter how long it took' },
        title: { text: 'Enter a title' },
        activity: { text: 'Enter the activity' },
      },
    }

    const viewModel = new NotesNonContactSessionPresenter(caseReference, {}, validationErrors).buildViewModel()
    expect(viewModel.date.errorMessage.text).toEqual('Enter a date')
    expect(viewModel.time.errorMessages).toEqual([{ text: 'Enter how long it took' }])
    expect(viewModel.title.errorMessage.text).toEqual('Enter a title')
    expect(viewModel.activity.errorMessage.text).toEqual('Enter the activity')
  })

  test('shows minute validation errors in the time field', () => {
    const validationErrors: ErrorMiddlewareErrors = {
      list: [{ text: 'Minute must be between 0 and 59' }],
      messages: {
        'time-Minute': { text: 'Minute must be between 0 and 59' },
      },
    }

    const viewModel = new NotesNonContactSessionPresenter(caseReference, {}, validationErrors).buildViewModel()
    expect(viewModel.time.errorMessages).toEqual([{ text: 'Minute must be between 0 and 59' }])
  })
})

import type { ReferralNoteOrNonContactSessionDto, ReferralNotesBffResponseDto } from '@community-support-api'
import type { PagedResponse } from '../../@types/communitySupportApi/derived'
import NotesListPresenter from './notesListPresenter'

describe('NotesListPresenter', () => {
  const caseReference = 'AB1234CD'

  const note = (
    title: string,
    detailsTruncated = false,
    noteType: ReferralNoteOrNonContactSessionDto['noteType'] = 'CASE_NOTE',
  ): ReferralNoteOrNonContactSessionDto => ({
    id: title === 'First note' ? '11111111-1111-4111-8111-111111111111' : '22222222-2222-4222-8222-222222222222',
    noteType,
    createdAt: '2026-10-09T14:30:00',
    createdBy: 'Jane Smith',
    title,
    details: 'Some details about the referral',
    detailsTruncated,
  })

  const notesResponse = (
    overrides: Partial<PagedResponse<ReferralNoteOrNonContactSessionDto>>,
  ): ReferralNotesBffResponseDto => ({
    fullName: 'John Smith',
    notesAndNonContactSessions: {
      content: [note('First note'), note('Second note', true, 'NON_CONTACT_SESSION')],
      page: 0,
      size: 25,
      totalElements: 2,
      totalPages: 1,
      ...overrides,
    },
  })

  it('maps notes and marks the notes tab as active', () => {
    const viewModel = new NotesListPresenter(notesResponse({}), caseReference, undefined).buildViewModel()

    expect(viewModel.pageTitle).toBe('Notes - Community Support')
    expect(viewModel.pageHeader).toBe('Referral for John Smith')
    expect(viewModel.addNoteButton).toEqual({
      text: 'Add note',
      href: `/referral/${caseReference}/notes/type`,
      attributes: { 'data-testid': 'add-note-button' },
    })
    expect(viewModel.notesTitle).toBe('Notes')
    expect(viewModel.hasNotes).toBe(true)
    expect(viewModel.notes).toEqual([
      {
        createdAt: '2026-10-09T14:30:00',
        createdBy: 'Jane Smith',
        title: 'First note',
        viewDetailsHref: `/referral/${caseReference}/notes/11111111-1111-4111-8111-111111111111`,
        details: 'Some details about the referral',
        detailsTruncated: false,
      },
      {
        createdAt: '2026-10-09T14:30:00',
        createdBy: 'Jane Smith',
        title: 'Second note',
        viewDetailsHref: `/referral/${caseReference}/notes/non-contact-session/22222222-2222-4222-8222-222222222222`,
        details: 'Some details about the referral',
        detailsTruncated: true,
      },
    ])
    expect(viewModel.navBar.items.find(item => item.active)?.text).toBe('Notes')
    expect(viewModel.navBar.items.find(item => item.active)?.href).toBe(`/referral/${caseReference}/notes`)
  })

  it('shows the case note added alert only when requested', () => {
    const withAlert = new NotesListPresenter(
      notesResponse({}),
      caseReference,
      undefined,
      'ADD_CASE_NOTE',
    ).buildViewModel()
    expect(withAlert.alert).toEqual({
      variant: 'success',
      title: 'You added a case note',
      dismissible: true,
    })

    const withoutAlert = new NotesListPresenter(notesResponse({}), caseReference, undefined).buildViewModel()
    expect(withoutAlert.alert).toBeUndefined()
  })

  it('shows the non-contact activity added alert when requested', () => {
    const withAlert = new NotesListPresenter(
      notesResponse({}),
      caseReference,
      undefined,
      'ADD_NON_CONTACT_SESSION',
    ).buildViewModel()
    expect(withAlert.alert).toEqual({
      variant: 'success',
      title: 'You added a non-contact activity note',
      dismissible: true,
    })
  })

  it('shows the results summary for a single page', () => {
    const viewModel = new NotesListPresenter(notesResponse({}), caseReference, undefined).buildViewModel()

    expect(viewModel.resultsSummary).toBe('Showing 1 to 2 of 2 total results')
  })

  it('reports an empty list without notes', () => {
    const viewModel = new NotesListPresenter(
      notesResponse({ content: [], totalElements: 0, totalPages: 0 }),
      caseReference,
      undefined,
    ).buildViewModel()

    expect(viewModel.hasNotes).toBe(false)
    expect(viewModel.notes).toEqual([])
    expect(viewModel.pagination.previous).toBeUndefined()
    expect(viewModel.pagination.next).toBeUndefined()
  })

  it('builds previous and next links on a middle page', () => {
    const viewModel = new NotesListPresenter(
      notesResponse({ page: 1, size: 25, totalElements: 60, totalPages: 3 }),
      caseReference,
      undefined,
    ).buildViewModel()

    expect(viewModel.resultsSummary).toBe('Showing 26 to 50 of 60 total results')
    expect(viewModel.pagination.previous).toEqual({ href: `/referral/${caseReference}/notes?page=1` })
    expect(viewModel.pagination.next).toEqual({ href: `/referral/${caseReference}/notes?page=3` })
    expect(viewModel.pagination.attributes).toEqual({ 'data-testid': 'referral-notes-pagination' })
    expect(viewModel.pagination.items).toEqual([
      { number: '1', current: false, href: `/referral/${caseReference}/notes?page=1` },
      { number: '2', current: true, href: `/referral/${caseReference}/notes?page=2` },
      { number: '3', current: false, href: `/referral/${caseReference}/notes?page=3` },
    ])
  })

  it('omits the next link on the last page', () => {
    const viewModel = new NotesListPresenter(
      notesResponse({ page: 2, size: 25, totalElements: 60, totalPages: 3 }),
      caseReference,
      undefined,
    ).buildViewModel()

    expect(viewModel.resultsSummary).toBe('Showing 51 to 60 of 60 total results')
    expect(viewModel.pagination.previous).toEqual({ href: `/referral/${caseReference}/notes?page=2` })
    expect(viewModel.pagination.next).toBeUndefined()
  })
})

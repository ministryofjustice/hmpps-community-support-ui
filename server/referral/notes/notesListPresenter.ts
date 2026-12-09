import type { ReferralNotesBffResponseDto } from '@community-support-api'
import type { MojAlert, MojPagination } from '@moj-frontend'
import ReferralLayoutPresenter, { ReferralNavigationValues } from '../referralLayout/referralLayoutPresenter'
import type { ReferralNotesViewModel } from './notesListViewModel'
import { AuthSource } from '../../interfaces/hmppsUser'

export default class NotesListPresenter extends ReferralLayoutPresenter<ReferralNotesViewModel> {
  constructor(
    private readonly notesResponse: ReferralNotesBffResponseDto,
    private readonly caseReference: string,
    private readonly authSource: AuthSource,
    private readonly alertType?: 'ADD_CASE_NOTE' | 'ADD_NON_CONTACT_SESSION',
  ) {
    super(ReferralNavigationValues.notesTab, caseReference)
  }

  protected getTemplatePath(): string {
    return 'referral/notes'
  }

  private getAlert(): MojAlert | undefined {
    const content = this.globalContent().referral.id.notes.page
    if (this.alertType === 'ADD_CASE_NOTE') {
      return { variant: 'success', title: content.caseNoteSubmittedBannerText, dismissible: true }
    }
    if (this.alertType === 'ADD_NON_CONTACT_SESSION') {
      return { variant: 'success', title: content.nonContactSubmittedBannerText, dismissible: true }
    }
    return undefined
  }

  buildViewModel(): ReferralNotesViewModel {
    const content = this.globalContent().referral.id.notes.page
    const pagination = this.buildPagination()
    const { from, to, count } = pagination.results
    const { notesAndNonContactSessions } = this.notesResponse
    const addNotePath = this.authSource === 'delius' ? 'case-note-details' : 'type'

    return {
      alert: this.getAlert(),
      pageTitle: content.pageTitle,
      pageHeader: `${content.pageHeader} ${this.notesResponse.fullName}`,
      navBar: this.getMojSubNavigationArgs(),
      notesTitle: content.notesTitle,
      noNotesMessage: content.noNotesMessage,
      dateColumnHeader: content.dateColumnHeader,
      addedByColumnHeader: content.addedByColumnHeader,
      titleColumnHeader: content.titleColumnHeader,
      actionColumnHeader: content.actionColumnHeader,
      viewDetailsLinkText: content.viewDetailsLinkText,
      readFullNoteLinkText: content.readFullNoteLinkText,
      addNoteButton: {
        text: content.addNoteButtonText,
        href: `/referral/${this.caseReference}/notes/${addNotePath}`,
        attributes: { 'data-testid': 'add-note-button' },
      },
      addedNotesSubheading: content.addedNotesSubheading,
      notes: notesAndNonContactSessions.content.map(note => ({
        viewDetailsHref:
          note.noteType === 'NON_CONTACT_SESSION'
            ? `/referral/${this.caseReference}/notes/non-contact-session/${note.id}`
            : `/referral/${this.caseReference}/notes/${note.id}`,
        createdAt: note.createdAt,
        createdBy: note.createdBy,
        title: note.title,
        details: note.details,
        detailsTruncated: note.detailsTruncated,
      })),
      hasNotes: notesAndNonContactSessions.content.length > 0,
      pagination,
      resultsSummary: content.resultsSummaryText
        .replace('{{ from }}', from)
        .replace('{{ to }}', to)
        .replace('{{ count }}', count),
    }
  }

  private buildPagination(): MojPagination {
    const basePath = `/referral/${this.caseReference}/notes`
    const { notesAndNonContactSessions } = this.notesResponse
    const currentPage = notesAndNonContactSessions.page + 1
    const { totalPages, size, totalElements } = notesAndNonContactSessions

    const pagination = {} as MojPagination
    if (currentPage > 1) {
      pagination.previous = { href: `${basePath}?page=${currentPage - 1}` }
    }
    if (totalPages > currentPage) {
      pagination.next = { href: `${basePath}?page=${currentPage + 1}` }
    }
    pagination.attributes = {
      'data-testid': 'referral-notes-pagination',
    }
    pagination.items = this.buildPaginationItems(currentPage, totalPages, basePath)
    pagination.results = this.buildPaginationResults(currentPage, size, totalElements)
    return pagination
  }

  private buildPaginationResults(currentPage: number, size: number, totalElements: number) {
    const from = (currentPage - 1) * size + 1
    const to = Math.min(currentPage * size, totalElements)
    return {
      count: totalElements.toString(),
      from: from.toString(),
      to: to.toString(),
      text: 'results',
    }
  }

  private buildPaginationItems(current: number, total: number, basePath: string) {
    const start = Math.max(1, current - 1)
    const length = Math.min(start + 2, total)
    const items = []
    // eslint-disable-next-line no-plusplus
    for (let i = start; i <= length; i++) {
      items.push({
        number: i.toString(),
        current: i === current,
        href: `${basePath}?page=${i}`,
      })
    }
    return items
  }
}

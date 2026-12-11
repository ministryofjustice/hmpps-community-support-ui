import type { Request, Response } from 'express'
import createError from 'http-errors'
import ReferralService from '../../services/referralService'
import NotesListPresenter from './notesListPresenter'
import SummaryListPagePresenter from '../../presenter/summaryListPagePresenter'
import NotesTypePresenter from './type/notesTypePresenter'
import { NoteData } from '../../@types/express'
import { validateRequestBodyAgainstSchema } from '../../validation/validationUtils'
import { NotesTypeSchema } from '../../validation/NotesTypeFormData'
import NotesPathwaysPresenter from './pathways/notesPathwaysPresenter'
import { buildNotesPathwaysSchema, NO_PATHWAY_VALUE } from '../../validation/NotesPathwaysFormData'
import NotesCaseNoteDetailsPresenter from './caseNoteDetails/notesCaseNoteDetailsPresenter'
import CaseNoteDetailsFormData, { CaseNoteDetailsSchemaBuilder } from '../../validation/CaseNoteDetailsFormData'
import NotesNonContactSessionPresenter from './nonContactSessionDetails/notesNonContactSessionPresenter'
import { NonContactSessionDetailsSchema } from '../../validation/NonContactSessionDetailsFormData'
import NotesCheckYourAnswersPresenter from './checkYourAnswers/notesCheckYourAnswersPresenter'
import type { SummaryListPageContent } from '../../presenter/summaryListPagePresenter'
import {
  CaseNoteSubmissionSchema,
  DeliusNoteSubmissionSchema,
  NonContactSessionSubmissionSchema,
} from '../../validation/NotesCheckYourAnswersFormData'
import { caseNoteDetails, nonContactSessionDetailsRawFormData } from './noteDetailsRawFormData'

const NOTES_PAGE_SIZE = 25
const PROBATION_EMAIL_ROW_LABEL = 'email sent to probation practitioner'

const summaryListContentForUser = (content: SummaryListPageContent, userRoles: string[]): SummaryListPageContent => {
  if (!userRoles.includes('PROBATION')) {
    return content
  }

  return {
    ...content,
    summaryList: {
      ...content.summaryList,
      rows: content.summaryList.rows.filter(row => row.key.text?.trim().toLowerCase() !== PROBATION_EMAIL_ROW_LABEL),
    },
  }
}

export default class NotesController {
  constructor(private readonly referralService: ReferralService) {}

  async showReferralNotes(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username, authSource } = res.locals.user
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const notesResponse = await this.referralService.getReferralNotes(caseReference, username, {
      page: page - 1,
      size: NOTES_PAGE_SIZE,
    })
    const alertType = req.session?.noteAlertType
    delete req.session.noteAlertType
    const presenter = new NotesListPresenter(notesResponse, caseReference, authSource, alertType)
    return presenter.renderPage(res)
  }

  async showCaseNote(req: Request, res: Response) {
    const { caseReference, caseNoteId } = req.params as { caseReference: string; caseNoteId: string }
    const { username, userRoles = [] } = res.locals.user
    const note = await this.referralService.getCaseNote(caseReference, caseNoteId, username).catch(error => {
      if (error.responseStatus === 404) {
        throw createError(404, 'Note not found')
      }
      throw error
    })
    return new SummaryListPagePresenter(() => summaryListContentForUser(note, userRoles)).renderPage(res)
  }

  async showNonContactSession(req: Request, res: Response) {
    const { caseReference, sessionId } = req.params as { caseReference: string; sessionId: string }
    const { username, userRoles = [] } = res.locals.user
    const session = await this.referralService.getNonContactSession(caseReference, sessionId, username).catch(error => {
      if (error.responseStatus === 404) {
        throw createError(404, 'Note not found')
      }
      throw error
    })
    return new SummaryListPagePresenter(() => summaryListContentForUser(session, userRoles)).renderPage(res)
  }

  async showNotesType(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const validationErrors = res.locals.errors
    const noteSessionData: NoteData = req.session?.note

    const presenter = new NotesTypePresenter(caseReference, noteSessionData, validationErrors)
    return presenter.renderPage(res)
  }

  async submitNotesType(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    return validateRequestBodyAgainstSchema(NotesTypeSchema, req, res, async data => {
      if (req.session.note?.noteType !== data.noteType) {
        req.session.note = data
      }
      return res.redirect(`/referral/${caseReference}/notes/pathways`)
    })
  }

  async showPathways(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    if (!req.session?.note) {
      return res.redirect(`/referral/${caseReference}/notes/type`)
    }
    const pathways = await this.referralService.getPathways(caseReference, username)
    const presenter = new NotesPathwaysPresenter(
      pathways,
      caseReference,
      req.session?.note?.noteType,
      res.locals.errors,
      req.session?.note?.pathways,
    )
    return presenter.renderPage(res)
  }

  async submitPathways(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    if (!req.session?.note) {
      return res.redirect(`/referral/${caseReference}/notes/type`)
    }
    const isCaseNote = req.session?.note?.noteType === 'CASE_NOTE'
    return validateRequestBodyAgainstSchema(buildNotesPathwaysSchema(isCaseNote), req, res, async ({ pathways }) => {
      const detailsPath = isCaseNote ? 'case-note-details' : 'non-contact-session-details'
      req.session.note = {
        ...req.session.note,
        pathways,
      } as NoteData
      return res.redirect(`/referral/${caseReference}/notes/${detailsPath}`)
    })
  }

  async showCaseNoteDetails(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { authSource } = res.locals.user
    const validationErrors = res.locals.errors
    if (authSource === 'delius') {
      req.session.note = {
        ...req.session.note,
        noteType: 'CASE_NOTE',
        pathways: [],
        shouldNotify: undefined,
      }
    }
    if (!req.session?.note) {
      return res.redirect(`/referral/${caseReference}/notes/type`)
    }
    const caseNotesDetailsFormInput = JSON.parse(req.flash('value').at(0) || '{}')
    const noteSessionData: NoteData =
      caseNotesDetailsFormInput.titleInput !== undefined
        ? {
            ...req.session.note,
            title: caseNotesDetailsFormInput.titleInput,
            details: caseNotesDetailsFormInput.detailsInput,
            shouldNotify: caseNotesDetailsFormInput.shouldNotify
              ? caseNotesDetailsFormInput.shouldNotify === 'yes'
              : undefined,
          }
        : req.session.note
    const presenter = new NotesCaseNoteDetailsPresenter(
      caseReference,
      caseNoteDetails(noteSessionData, req),
      authSource,
      validationErrors,
    )
    return presenter.renderPage(res)
  }

  async submitCaseNoteDetails(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { authSource } = res.locals.user
    if (!req.session?.note) {
      return res.redirect(`/referral/${caseReference}/notes/type`)
    }
    const isDelius = authSource === 'delius'
    const schema = CaseNoteDetailsSchemaBuilder(isDelius)

    return validateRequestBodyAgainstSchema(schema, req, res, async data => {
      const { titleInput, detailsInput } = data
      let shouldNotify
      if (!isDelius) {
        shouldNotify = (data as CaseNoteDetailsFormData).shouldNotify
      }
      req.session.note = {
        ...req.session.note,
        title: titleInput,
        details: detailsInput,
        shouldNotify: shouldNotify ? shouldNotify === 'yes' : undefined,
      } as NoteData
      return res.redirect(`/referral/${caseReference}/notes/check-your-answers`)
    })
  }

  async showNonContactSessionDetails(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { note } = req.session
    if (!note) {
      return res.redirect(`/referral/${caseReference}/notes/type`)
    }
    const presenter = new NotesNonContactSessionPresenter(
      caseReference,
      nonContactSessionDetailsRawFormData(note, req),
      res.locals.errors,
    )
    return presenter.renderPage(res)
  }

  async submitNonContactSessionDetails(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    if (!req.session?.note) {
      return res.redirect(`/referral/${caseReference}/notes/type`)
    }
    return validateRequestBodyAgainstSchema(NonContactSessionDetailsSchema, req, res, async data => {
      const { title, date, activity } = data
      const caseNotes = req.session.note
      req.session.note = {
        ...caseNotes,
        noteType: 'NON_CONTACT_SESSION',
        title,
        details: activity,
        startDate: date,
        durationHours: data['time-Hour'],
        durationMinutes: data['time-Minute'],
      }
      return res.redirect(`/referral/${caseReference}/notes/check-your-answers`)
    })
  }

  async showCheckYourAnswers(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username, authSource } = res.locals.user
    const noteSessionData: NoteData = req.session?.note
    if (!noteSessionData) {
      return res.redirect(`/referral/${caseReference}/notes/type`)
    }

    const pathways = await this.referralService.getPathways(caseReference, username)
    const presenter = new NotesCheckYourAnswersPresenter(caseReference, noteSessionData, pathways, authSource)
    return presenter.renderPage(res)
  }

  async submitCheckYourAnswers(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username, authSource } = res.locals.user
    const noteSessionData: NoteData = req.session?.note
    const caseNoteSchema = authSource === 'delius' ? DeliusNoteSubmissionSchema : CaseNoteSubmissionSchema
    if (noteSessionData?.noteType === 'CASE_NOTE' && caseNoteSchema.safeParse(noteSessionData).success) {
      await this.referralService.submitCaseNote(
        caseReference,
        {
          title: noteSessionData.title,
          details: noteSessionData.details,
          shouldNotify: !!noteSessionData.shouldNotify,
          pathways: noteSessionData.pathways.filter(pathway => pathway !== NO_PATHWAY_VALUE),
        },
        username,
      )
      delete req.session.note
      req.session.noteAlertType = 'ADD_CASE_NOTE'
      return res.redirect(`/referral/${caseReference}/notes`)
    }
    if (
      noteSessionData?.noteType === 'NON_CONTACT_SESSION' &&
      NonContactSessionSubmissionSchema.safeParse(noteSessionData).success
    ) {
      await this.referralService.submitNonContactSession(
        caseReference,
        {
          title: noteSessionData.title,
          details: noteSessionData.details,
          startDate: new Date(noteSessionData.startDate).toISOString(),
          durationHours: noteSessionData.durationHours,
          durationMinutes: noteSessionData.durationMinutes,
          pathways: noteSessionData.pathways.filter(pathway => pathway !== NO_PATHWAY_VALUE),
        },
        username,
      )
      delete req.session.note
      req.session.noteAlertType = 'ADD_NON_CONTACT_SESSION'
      return res.redirect(`/referral/${caseReference}/notes`)
    }
    return res.redirect(`/referral/${caseReference}/notes/type`)
  }
}

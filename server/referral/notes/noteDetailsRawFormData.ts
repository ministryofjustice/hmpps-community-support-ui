import { format } from 'date-fns'
import { Request } from 'express'
import { NoteData } from '../../@types/express'

export interface NonContactSessionDetailsRawFormData {
  date: string
  'time-Hour': string
  'time-Minute': string
  title: string
  activity: string
}

const keepDefined = <T>(obj: T) => Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined))

export const nonContactSessionDetailsRawFormData = (
  note: NoteData,
  req: Request,
): Partial<NonContactSessionDetailsRawFormData> => {
  const sessionNonContactSessionFormInput: Partial<NonContactSessionDetailsRawFormData> = keepDefined({
    date: note.startDate ? format(note.startDate, 'dd/MM/uuuu') : undefined,
    'time-Hour': note.durationHours !== undefined ? note.durationHours.toLocaleString() : undefined,
    'time-Minute': note.durationMinutes !== undefined ? note.durationMinutes.toLocaleString() : undefined,
    title: note.title,
    activity: note.details,
  })
  const flashNonContactSessionFormInput: Partial<NonContactSessionDetailsRawFormData> = JSON.parse(
    req.flash('value').at(0) || '{}',
  )
  return { ...sessionNonContactSessionFormInput, ...flashNonContactSessionFormInput }
}

export const caseNoteDetails = (noteSessionData: NoteData, req: Request): NoteData => {
  const flash = JSON.parse(req.flash('value').at(0) || '{}')
  const flashData: NoteData = {
    noteType: 'CASE_NOTE',
    ...keepDefined({
      title: flash.titleInput,
      details: flash.detailsInput,
      shouldNotify: flash.shouldNotify !== undefined ? flash.shouldNotify === 'yes' : undefined,
    }),
  }
  const sessionData = noteSessionData
  return { ...sessionData, ...flashData }
}

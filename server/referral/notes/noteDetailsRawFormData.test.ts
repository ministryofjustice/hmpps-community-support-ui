import { Request } from 'express'
import { NoteData } from '../../@types/express'
import { caseNoteDetails, nonContactSessionDetailsRawFormData } from './noteDetailsRawFormData'

const requestWithFlash = (flashValue?: object): Request =>
  ({
    flash: jest.fn().mockReturnValue(flashValue === undefined ? [] : [JSON.stringify(flashValue)]),
  }) as unknown as Request

describe('nonContactSessionDetailsRawFormData', () => {
  const note: NoteData = {
    noteType: 'NON_CONTACT_SESSION',
    title: 'Phone call',
    details: 'Spoke to the person',
    startDate: new Date(2026, 2, 5),
    durationHours: 1,
    durationMinutes: 30,
  }

  it('populates the fields from the session note when there is no flash value', () => {
    const result = nonContactSessionDetailsRawFormData(note, requestWithFlash())

    expect(result).toEqual({
      date: '05/03/2026',
      'time-Hour': '1',
      'time-Minute': '30',
      title: 'Phone call',
      activity: 'Spoke to the person',
    })
  })

  it('keeps zero durations as strings', () => {
    const result = nonContactSessionDetailsRawFormData(
      { ...note, durationHours: 0, durationMinutes: 0 },
      requestWithFlash(),
    )

    expect(result['time-Hour']).toBe('0')
    expect(result['time-Minute']).toBe('0')
  })

  it('omits fields that are not set on the session note', () => {
    const result = nonContactSessionDetailsRawFormData({ noteType: 'NON_CONTACT_SESSION' }, requestWithFlash())

    expect(result).toEqual({})
  })

  it('reads the flash value under the value key', () => {
    const req = requestWithFlash({})

    nonContactSessionDetailsRawFormData(note, req)

    expect(req.flash).toHaveBeenCalledWith('value')
  })

  it('uses flash values in place of the session note values', () => {
    const flash = {
      date: '01/01/2025',
      'time-Hour': '2',
      'time-Minute': '15',
      title: 'Typed title',
      activity: 'Typed activity',
    }

    const result = nonContactSessionDetailsRawFormData(note, requestWithFlash(flash))

    expect(result).toEqual(flash)
  })

  it('keeps session values for fields missing from the flash value', () => {
    const result = nonContactSessionDetailsRawFormData(note, requestWithFlash({ title: 'Typed title' }))

    expect(result).toEqual({
      date: '05/03/2026',
      'time-Hour': '1',
      'time-Minute': '30',
      title: 'Typed title',
      activity: 'Spoke to the person',
    })
  })
})

describe('caseNoteDetails', () => {
  const sessionNote: NoteData = {
    noteType: 'CASE_NOTE',
    title: 'Session title',
    details: 'Session details',
    shouldNotify: false,
    pathways: ['pathway'],
  }

  it('returns the session note when there is no flash value', () => {
    const result = caseNoteDetails(sessionNote, requestWithFlash())

    expect(result).toEqual(sessionNote)
  })

  it('uses the flashed title and details', () => {
    const result = caseNoteDetails(
      sessionNote,
      requestWithFlash({ titleInput: 'Typed title', detailsInput: 'Typed details' }),
    )

    expect(result.title).toBe('Typed title')
    expect(result.details).toBe('Typed details')
  })

  it.each([
    ['yes', true],
    ['no', false],
  ])('converts a flashed shouldNotify of %s to %s', (flashed, expected) => {
    const result = caseNoteDetails(sessionNote, requestWithFlash({ shouldNotify: flashed }))

    expect(result.shouldNotify).toBe(expected)
  })

  it('keeps the session shouldNotify when none is flashed', () => {
    const result = caseNoteDetails(sessionNote, requestWithFlash({ titleInput: 'Typed title' }))

    expect(result.shouldNotify).toBe(false)
  })

  it('keeps session pathways and sets the note type to CASE_NOTE', () => {
    const result = caseNoteDetails(
      { ...sessionNote, noteType: 'NON_CONTACT_SESSION' },
      requestWithFlash({ titleInput: 'Typed title' }),
    )

    expect(result.pathways).toEqual(['pathway'])
    expect(result.noteType).toBe('CASE_NOTE')
  })
})

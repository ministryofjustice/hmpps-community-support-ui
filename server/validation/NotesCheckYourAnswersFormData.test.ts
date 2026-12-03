import { CaseNoteSubmissionSchema, NonContactSessionSubmissionSchema } from './NotesCheckYourAnswersFormData'

describe('NotesCheckYourAnswersFormData', () => {
  const completeCaseNote = {
    pathways: ['pathway-id'],
    title: 'Note title',
    details: 'Note details',
    shouldNotify: false,
  }

  const completeNonContactSession = {
    pathways: ['pathway-id'],
    title: 'Activity title',
    details: 'Activity details',
    startDate: new Date(2025, 6, 10),
    durationHours: 1,
    durationMinutes: 30,
  }

  it('accepts a complete case note', () => {
    expect(CaseNoteSubmissionSchema.safeParse(completeCaseNote).success).toBe(true)
  })

  it('rejects a case note with no pathways or a missing field', () => {
    expect(CaseNoteSubmissionSchema.safeParse({ ...completeCaseNote, pathways: [] }).success).toBe(false)
    expect(CaseNoteSubmissionSchema.safeParse({ ...completeCaseNote, shouldNotify: undefined }).success).toBe(false)
  })

  it('accepts a complete non-contact session', () => {
    expect(NonContactSessionSubmissionSchema.safeParse(completeNonContactSession).success).toBe(true)
  })

  it('accepts an ISO string start date', () => {
    const stored = { ...completeNonContactSession, startDate: '2025-07-10T00:00:00.000Z' }
    expect(NonContactSessionSubmissionSchema.safeParse(stored).success).toBe(true)
  })

  it('rejects a non-contact session with a missing start date or duration', () => {
    expect(
      NonContactSessionSubmissionSchema.safeParse({ ...completeNonContactSession, startDate: undefined }).success,
    ).toBe(false)
    expect(
      NonContactSessionSubmissionSchema.safeParse({ ...completeNonContactSession, durationHours: undefined }).success,
    ).toBe(false)
  })
})

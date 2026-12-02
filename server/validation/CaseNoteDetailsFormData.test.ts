import { CaseNoteDetailsSchema } from './CaseNoteDetailsFormData'

describe('CaseNoteDetailsSchema', () => {
  const validData = {
    titleInput: 'Case note title',
    detailsInput: 'Details',
    shouldNotify: 'no',
  }

  test('accepts details of exactly 12000 characters', () => {
    const result = CaseNoteDetailsSchema.safeParse({ ...validData, detailsInput: 'a'.repeat(12000) })

    expect(result.success).toBeTruthy()
  })

  test('counts each line break as one character, as the browser does', () => {
    const result = CaseNoteDetailsSchema.safeParse({
      ...validData,
      detailsInput: `${'a'.repeat(11000)}${'\r\n'.repeat(500)}`,
    })

    expect(result.success).toBeTruthy()
  })

  test('fails when details exceed 12000 characters', () => {
    const result = CaseNoteDetailsSchema.safeParse({ ...validData, detailsInput: 'a'.repeat(12001) })

    expect(result.success).toBeFalsy()
    expect(result.error.issues[0].message).toBe('Case note details must be 12000 characters or less')
  })
})

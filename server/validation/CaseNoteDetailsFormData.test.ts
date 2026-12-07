import { CaseNoteDetailsSchemaBuilder } from './CaseNoteDetailsFormData'

describe('CaseNoteDetailsSchemaBuilder', () => {
  const schema = CaseNoteDetailsSchemaBuilder(false)
  const deliusSchema = CaseNoteDetailsSchemaBuilder(true)

  const validData = {
    titleInput: 'Note title',
    detailsInput: 'Note details',
    shouldNotify: 'yes',
  }

  const validDeliusData = {
    titleInput: 'Note title',
    detailsInput: 'Note details',
  }

  it('accepts valid data when the user is not delius', () => {
    const result = schema.safeParse(validData)
    expect(result.success).toBe(true)
  })

  it('fails with shouldNotify data when the user is delius', () => {
    const result = deliusSchema.safeParse(validData)
    expect(result.success).toBe(false)
  })

  it('accepts valid delius data when the user is delius', () => {
    const result = deliusSchema.safeParse(validDeliusData)
    expect(result.success).toBe(true)
  })

  it('fails with valid delius data when the user is not delius', () => {
    const result = schema.safeParse(validDeliusData)
    expect(result.success).toBe(false)
  })

  it('accepts details of exactly 12000 characters', () => {
    const result = schema.safeParse({ ...validData, detailsInput: 'a'.repeat(12000) })

    expect(result.success).toBeTruthy()
  })

  it('counts each line break as one character, as the browser does', () => {
    const result = schema.safeParse({
      ...validData,
      detailsInput: `${'a'.repeat(11995)}${'\r\n'.repeat(5)}`,
    })

    expect(result.success).toBeTruthy()
  })

  it('fails when details only contain whitespace', () => {
    const result = schema.safeParse({ ...validData, detailsInput: '     ' })

    expect(result.success).toBeFalsy()
    expect(result.error.issues).toHaveLength(1)
    expect(result.error.issues[0].message).toBe('Enter the details of the case note')
  })

  it('fails when details exceed 12000 characters', () => {
    const result = schema.safeParse({ ...validData, detailsInput: 'a'.repeat(12001) })

    expect(result.success).toBeFalsy()
    expect(result.error.issues[0].message).toBe('Case note details must be 12000 characters or less')
  })
})

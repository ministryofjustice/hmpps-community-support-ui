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

  it('fails with valid delius data when the user in not delius', () => {
    const result = schema.safeParse(validDeliusData)
    expect(result.success).toBe(false)
  })
})

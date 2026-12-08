import { z } from 'zod'

const validCharRegex: RegExp = /^[a-zA-Z0-9\s\-']*$/
const postcodeRegex: RegExp = /^[a-zA-Z0-9\s]*$/
// UK postcode format, e.g. SW1A 1AA, M1 1AE, B33 8TH, CR2 6XH, DN55 1PT (space optional), plus GIR 0AA
const ukPostcodeRegex: RegExp = /^(GIR\s*0AA|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i
const POSTCODE_MAX_LENGTH = 100

const whyIsThisSessionNotInPersonStringSchema = z
  .string()
  .trim()
  .nonempty({ error: 'Enter the reason the session is not in person' })
  .max(100, { error: 'Why is this session not in person must be 100 characters or less' })
  .regex(validCharRegex, {
    error:
      'Why is this session not in person must only include letters a to z, numbers 0 to 9, spaces, commas, hyphens or apostrophes',
  })

const byPhoneSchema = z.object({
  sessionTakePlace: z.literal('ByPhone'),
  ByPhone: whyIsThisSessionNotInPersonStringSchema,
})

const byVideoSchema = z.object({
  sessionTakePlace: z.literal('ByVideo'),
  ByVideo: whyIsThisSessionNotInPersonStringSchema,
})

const inProbationOfficeSchema = z.object({
  sessionTakePlace: z.literal('InProbationOffice'),
  probationOffice: z.string().nonempty({ error: 'Select a probation office' }),
})

const inSomewhereElseSchema = z.object({
  sessionTakePlace: z.literal('InSomewhereElse'),
  addressLine1: z
    .string()
    .nonempty({ error: 'Enter an address line 1' })
    .max(100, { error: 'Address line 1 must be 100 characters or less' })
    .regex(validCharRegex, {
      error: 'Address line 1 must only include letters a to z, numbers 0 to 9, spaces, hyphens or apostrophes',
    }),
  addressLine2: z.string().max(100, { error: 'Address line 2 must be 100 characters or less' }).regex(validCharRegex, {
    error: 'Address line 2 must only include letters a to z, numbers 0 to 9, spaces, hyphens or apostrophes',
  }),
  addressTown: z
    .string()
    .nonempty({ error: 'Enter a town or city' })
    .max(100, { error: 'Town or city must be 100 characters or less' })
    .regex(validCharRegex, {
      error: 'Town or city must only include letters a to z, numbers 0 to 9, spaces, hyphens or apostrophes',
    }),
  addressCounty: z.string().max(100, { error: 'County must be 100 characters or less' }).regex(validCharRegex, {
    error: 'County must only include letters a to z, numbers 0 to 9, spaces, hyphens or apostrophes',
  }),
  addressPostcode: z
    .string()
    .nonempty({ error: 'Enter a postcode' })
    .max(POSTCODE_MAX_LENGTH, { error: 'Postcode must be 100 characters or less' })
    .regex(postcodeRegex, { error: 'Postcode must only include letters a to z, numbers 0 to 9 or spaces' })
    .refine(
      addressPostcode =>
        // only check the format once the checks above have passed, so the user sees a single error
        addressPostcode.length === 0 ||
        addressPostcode.length > POSTCODE_MAX_LENGTH ||
        !postcodeRegex.test(addressPostcode) ||
        ukPostcodeRegex.test(addressPostcode.trim()),
      { error: 'Enter a real postcode' },
    ),
})

export const HowSessionTookPlaceSchema = z.discriminatedUnion(
  'sessionTakePlace',
  [byPhoneSchema, byVideoSchema, inProbationOfficeSchema, inSomewhereElseSchema],
  { error: 'Select how the session took place' },
)

type HowSessionTookPlaceFormData = z.infer<typeof HowSessionTookPlaceSchema>
export default HowSessionTookPlaceFormData

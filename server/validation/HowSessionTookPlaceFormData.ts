import { z } from 'zod'

// UK postcode format, e.g. SW1A 1AA, M1 1AE, B33 8TH, CR2 6XH, DN55 1PT (space optional), plus GIR 0AA
const ukPostcodeRegex: RegExp = /^(GIR\s*0AA|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i

const whyIsThisSessionNotInPersonStringSchema = z
  .string()
  .trim()
  .nonempty({ error: 'Enter the reason the session is not in person' })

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
  addressLine1: z.string().trim().nonempty({ error: 'Enter address line 1' }),
  addressLine2: z.string().trim(),
  addressTown: z.string().trim().nonempty({ error: 'Enter a town or city' }),
  addressCounty: z.string().trim(),
  addressPostcode: z
    .string()
    .trim()
    .nonempty({ error: 'Enter a postcode', abort: true })
    .refine(addressPostcode => ukPostcodeRegex.test(addressPostcode), { error: 'Enter a real postcode' }),
})

export const HowSessionTookPlaceSchema = z.discriminatedUnion(
  'sessionTakePlace',
  [byPhoneSchema, byVideoSchema, inProbationOfficeSchema, inSomewhereElseSchema],
  { error: 'Select how the session took place' },
)

type HowSessionTookPlaceFormData = z.infer<typeof HowSessionTookPlaceSchema>
export default HowSessionTookPlaceFormData

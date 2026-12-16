import { HowSessionTookPlaceSchema } from './HowSessionTookPlaceFormData'

const address = {
  sessionTakePlace: 'InSomewhereElse',
  addressLine1: '1 High Street',
  addressLine2: '',
  addressTown: 'Derby',
  addressCounty: '',
  addressPostcode: 'DE1 2EQ',
}

const messagesFor = (data: object): string[] => {
  const result = HowSessionTookPlaceSchema.safeParse(data)
  return result.success ? [] : result.error.issues.map(issue => issue.message)
}

describe('HowSessionTookPlaceSchema', () => {
  it('requires a session type', () => {
    expect(messagesFor({})).toEqual(['Select how the session took place'])
  })

  describe.each(['ByPhone', 'ByVideo'])('%s', type => {
    it('requires a reason', () => {
      expect(messagesFor({ sessionTakePlace: type, [type]: '   ' })).toEqual([
        'Enter the reason the session is not in person',
      ])
    })

    it('accepts a reason containing any characters', () => {
      expect(messagesFor({ sessionTakePlace: type, [type]: 'No transport, (bus) strike & 100% unwell!' })).toEqual([])
    })
  })

  describe('InProbationOffice', () => {
    it('requires a probation office', () => {
      expect(messagesFor({ sessionTakePlace: 'InProbationOffice', probationOffice: '' })).toEqual([
        'Select a probation office',
      ])
    })
  })

  describe('InSomewhereElse', () => {
    it('accepts a valid address', () => {
      expect(messagesFor(address)).toEqual([])
    })

    it('requires address line 1, town and postcode', () => {
      expect(messagesFor({ ...address, addressLine1: '', addressTown: '', addressPostcode: '' })).toEqual([
        'Enter address line 1',
        'Enter a town or city',
        'Enter a postcode',
      ])
    })

    it('accepts a town and county containing any characters', () => {
      expect(messagesFor({ ...address, addressTown: "St. John's (North)", addressCounty: 'x'.repeat(150) })).toEqual([])
    })

    it('treats a whitespace-only postcode as missing', () => {
      expect(messagesFor({ ...address, addressPostcode: '   ' })).toEqual(['Enter a postcode'])
    })

    it('accepts a postcode with surrounding whitespace', () => {
      expect(messagesFor({ ...address, addressPostcode: '  DE1 2EQ ' })).toEqual([])
    })

    it('rejects a postcode that is not a real UK postcode', () => {
      expect(messagesFor({ ...address, addressPostcode: 'ZZZ' })).toEqual(['Enter a real postcode'])
    })

    it('rejects a postcode with invalid characters as not real', () => {
      expect(messagesFor({ ...address, addressPostcode: 'DE1-2EQ' })).toEqual(['Enter a real postcode'])
    })
  })
})

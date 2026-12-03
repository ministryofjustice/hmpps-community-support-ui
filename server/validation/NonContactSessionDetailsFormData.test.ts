import { NonContactSessionDetailsSchema } from './NonContactSessionDetailsFormData'

describe('NonContactSessionDetailsSchema', () => {
  beforeAll(() => {
    jest.useFakeTimers()
    jest.setSystemTime(new Date('2026-01-15T12:00:00Z'))
  })

  afterAll(() => {
    jest.useRealTimers()
  })
  const validData = {
    date: '01/01/2025',
    'time-Hour': '1',
    'time-Minute': '30',
    title: 'My activity title',
    activity: 'Activity details',
  }
  describe('date validation', () => {
    test('accepts a valid date', () => {
      const result = NonContactSessionDetailsSchema.safeParse(validData)
      expect(result.success).toBeTruthy()
    })

    test('fails when date is empty', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        date: '',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter or select the date the activity took place')
    })

    test('fails when date format is invalid', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        date: '2025-01-01',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter a date in the correct format, for example, 17/5/2027')
    })

    test('fails when date is not a real date', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        date: '31/02/2026',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter a date in the correct format, for example, 17/5/2027')
    })

    test('fails when date is in the future', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        date: '16/01/2026',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Date must be today or in the past')
    })
    test('Allows today', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        date: '15/01/2026',
      })

      expect(result.success).toBeTruthy()
    })
  })

  describe('duration validation', () => {
    test('accepts hours only', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': '3',
        'time-Minute': '0',
      })

      expect(result.success).toBeTruthy()
    })

    test('accepts minutes only', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': '0',
        'time-Minute': '45',
      })

      expect(result.success).toBeTruthy()
    })

    test('fails when hours and minutes are both zero', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': '0',
        'time-Minute': '0',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter how long it took')
    })

    test('fails when hours is not numeric', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': 'abc',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Hours must only include numbers 0 to 9')
    })

    test('fails when minutes is not numeric', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Minute': 'abc',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Minutes must only include numbers 0 to 9')
    })

    test('fails when hours exceeds 99', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': '100',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Hours must be 99 or less')
    })

    test('fails when minutes exceeds 59', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Minute': '60',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Minutes must be 59 or less')
    })

    test('fails when hours is empty', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': '',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter how long it took')
    })

    test('fails when minutes is empty', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Minute': '',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter how long it took')
    })

    test('gives one duration error when both fields are empty', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': '',
        'time-Minute': '',
      })

      expect(result.success).toBeFalsy()
      expect(result.error.issues).toHaveLength(1)
      expect(result.error.issues[0].path).toEqual(['time-Hour'])
      expect(result.error.issues[0].message).toBe('Enter how long it took')
    })

    test('reports the duration error before title and activity errors', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        'time-Hour': '',
        'time-Minute': '',
        title: '',
        activity: '',
      })

      expect(result.error.issues.map(issue => issue.path[0])).toEqual(['time-Hour', 'title', 'activity'])
    })
  })

  describe('title validation', () => {
    test('accepts a title of 100 characters', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        title: 'a'.repeat(100),
      })

      expect(result.success).toBeTruthy()
    })

    test('fails when title is empty', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        title: '',
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter a title for the activity')
    })

    test('fails when title exceeds 100 characters', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        title: 'a'.repeat(101),
      })

      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Activity title must be 100 characters or less')
    })
  })

  describe('activity validation', () => {
    test('accepts activity details of exactly 12000 characters', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        activity: 'a'.repeat(12000),
      })

      expect(result.success).toBeTruthy()
    })

    test('fails when activity details are empty', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        activity: '',
      })

      expect(result.success).toBeFalsy()
      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter the details of the activity')
    })

    test('fails when activity details only contain whitespace', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        activity: '     ',
      })

      expect(result.success).toBeFalsy()
      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Enter the details of the activity')
    })

    test('counts each line break as one character, as the browser does', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        activity: `${'a'.repeat(11000)}${'\r\n'.repeat(500)}`,
      })

      expect(result.success).toBeTruthy()
    })

    test('fails when activity details exceed 12000 characters', () => {
      const result = NonContactSessionDetailsSchema.safeParse({
        ...validData,
        activity: 'a'.repeat(12001),
      })

      expect(result.success).toBeFalsy()
      expect(result.success).toBeFalsy()
      expect(result.error).toBeDefined()
      expect(result.error.issues).toHaveLength(1)
      const [issue] = result.error.issues
      expect(issue.message).toBe('Activity details must be 12,000 characters or less')
    })
  })
})

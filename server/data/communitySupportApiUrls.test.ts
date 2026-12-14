import CommunitySupportApiUrls from './communitySupportApiUrls'

describe('CommunitySupportApiClient tests', () => {
  const apiUrls = new CommunitySupportApiUrls()

  describe('makeUrl', () => {
    it('returns request options and encodes each path parameter as a segment', () => {
      expect(
        apiUrls.makeUrl('/bff/referral/{referralReference}/case-note/{caseNoteId}', {
          params: { referralReference: 'AB/12 ?#', caseNoteId: 'note&1' },
        }),
      ).toEqual({ path: '/bff/referral/AB%2F12%20%3F%23/case-note/note%261' })
    })

    it('allows endpoints without parameters and encodes query values', () => {
      expect(apiUrls.makeUrl('/referral')).toEqual({ path: '/referral' })
      expect(
        apiUrls.makeUrl('/bff/referral/action-plan/select-a-need', {
          query: { referralReference: 'AB &?#' },
        }),
      ).toEqual({ path: '/bff/referral/action-plan/select-a-need?referralReference=AB+%26%3F%23' })
    })

    it('combines path and query parameters without dropping false', () => {
      expect(
        apiUrls.makeUrl('/bff/referral/{referralReference}/action-plan/session-delivery-details/check-your-answers', {
          params: { referralReference: 'AB1234' },
          query: { isServiceEndDateChanged: false },
        }),
      ).toEqual({
        path: '/bff/referral/AB1234/action-plan/session-delivery-details/check-your-answers?isServiceEndDateChanged=false',
      })
    })

    it('explodes pageable fields and repeats array values, omitting undefined values', () => {
      expect(
        apiUrls.makeUrl('/bff/case-list/unassigned', {
          query: { pageable: { page: 0, size: undefined, sort: ['name,asc', 'date,desc'] } },
        }),
      ).toEqual({ path: '/bff/case-list/unassigned?page=0&sort=name%2Casc&sort=date%2Cdesc' })
      expect(apiUrls.makeUrl('/bff/case-list/unassigned', { query: { pageable: {} } })).toEqual({
        path: '/bff/case-list/unassigned',
      })
    })

    it('throws for missing path parameters if type checking is bypassed', () => {
      expect(() => {
        // @ts-expect-error Path parameters are required.
        apiUrls.makeUrl('/bff/referral-details/{referralId}')
      }).toThrow('Missing path parameter "referralId"')
    })

    it('rejects invalid paths, parameter names, and values at compile time', () => {
      // This function is intentionally not executed; tsc checks the invalid calls.
      const invalidCalls = () => {
        // @ts-expect-error Only generated API paths are accepted.
        apiUrls.makeUrl('/not-an-api-path')
        // @ts-expect-error The path parameter must be named referralId.
        apiUrls.makeUrl('/bff/referral-details/{referralId}', { params: { draftReferralId: 'id' } })
        // @ts-expect-error The generated path parameter type is string.
        apiUrls.makeUrl('/bff/referral-details/{referralId}', { params: { referralId: 123 } })
        // @ts-expect-error This endpoint has no query parameters.
        apiUrls.makeUrl('/referral', { query: { page: 1 } })
        // @ts-expect-error Required query parameters cannot be omitted.
        apiUrls.makeUrl('/bff/referral/action-plan/select-a-need')
        // @ts-expect-error Unknown query keys are rejected.
        apiUrls.makeUrl('/bff/referral/action-plan/select-a-need', { query: { unknown: 'id' } })
        apiUrls.makeUrl('/bff/referral/{referralReference}/action-plan/session-delivery-details/check-your-answers', {
          params: { referralReference: 'AB1234' },
          // @ts-expect-error The query parameter must be boolean.
          query: { isServiceEndDateChanged: 'false' },
        })
      }
      expect(invalidCalls).toBeInstanceOf(Function)
    })
  })
})

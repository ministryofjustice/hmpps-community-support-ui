import { PathsFor, RequestOptions, resolvePath } from './typedApi'

// Compile-time only: these helpers are never called, so each @ts-expect-error
// fails the typecheck if the call it guards ever stops being rejected.
const get = <P extends PathsFor<'get'>>(_path: P, _options: RequestOptions<'get', P>): void => undefined
const post = <P extends PathsFor<'post'>>(_path: P, _options: RequestOptions<'post', P>): void => undefined
const put = <P extends PathsFor<'put'>>(_path: P, _options: RequestOptions<'put', P>): void => undefined

const typeChecks = () => {
  const needsPath = '/bff/ics-feedback/{caseReference}/identified-additional-support-needs'

  get(needsPath, { pathParams: { caseReference: 'AB1234CD' } })
  post('/{referralId}/submit-a-referral', { pathParams: { referralId: 'abc' } })

  put('/draft-referral/risk-information/{referralId}', { pathParams: { referralId: 'abc' }, body: {} })

  // @ts-expect-error path is not a PUT endpoint
  put('/referral', { body: {} })
  // @ts-expect-error path params are required for put
  put('/draft-referral/risk-information/{referralId}', { body: {} })
  // @ts-expect-error unknown url
  get('/bff/ics-feedback/{caseReference}/does-not-exist', { pathParams: { caseReference: 'x' } })
  // @ts-expect-error path params are required
  get(needsPath, {})
  // @ts-expect-error wrong path param name
  get(needsPath, { pathParams: { caseRef: 'x' } })
  // @ts-expect-error path is GET only
  post(needsPath, { pathParams: { caseReference: 'x' } })
  // @ts-expect-error request body is required
  post('/referral', {})
  // @ts-expect-error request body is checked against the spec
  post('/referral', { body: { notAField: true } })
  // @ts-expect-error undeclared query parameters are rejected
  get('/bff/case-list/unassigned', { query: { page: '1' } })
}

describe('typedApi', () => {
  it('type checks are compiled', () => {
    expect(typeChecks).toBeInstanceOf(Function)
  })

  describe('resolvePath', () => {
    it('substitutes and encodes path parameters', () => {
      expect(resolvePath('/a/{id}/b/{name}', { id: 'AB 12', name: 'x/y' })).toBe('/a/AB%2012/b/x%2Fy')
    })

    it('returns paths without parameters unchanged', () => {
      expect(resolvePath('/referral')).toBe('/referral')
    })

    it.each([{}, { id: '' }])('throws when a parameter is missing (%j)', params => {
      expect(() => resolvePath('/a/{id}', params)).toThrow("Missing path parameter 'id' for /a/{id}")
    })
  })
})

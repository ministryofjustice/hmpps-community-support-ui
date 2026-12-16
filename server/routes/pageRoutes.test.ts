import express from 'express'
import request from 'supertest'
import pageRoutes from './pageRoutes'

describe('pageRoutes', () => {
  it('exposes literal Express patterns and builds static paths', () => {
    expect(pageRoutes.landing.index.pattern).toBe('/')
    expect(pageRoutes.landing.index.url()).toBe('/')
    expect(pageRoutes.auth.callback.pattern).toBe('/sign-in/callback')
    expect(pageRoutes.auth.callback.url()).toBe('/sign-in/callback')
  })

  it('encodes raw dynamic path segments independently', () => {
    expect(pageRoutes.referral.details.pattern).toBe('/referral-details/:id')
    expect(pageRoutes.referral.details.url({ id: 'a/b ?#%&+ café' })).toBe(
      '/referral-details/a%2Fb%20%3F%23%25%26%2B%20caf%C3%A9',
    )
    expect(pageRoutes.appointment.changedIcsDetails.url({ caseRefId: 'case/one', icsId: 12 })).toBe(
      '/referral-details/case%2Fone/changed-ics-details/12',
    )
    expect(pageRoutes.actionPlan.moveNeed.url({ id: 'one', outcomeId: 'two/three', action: 'up & down' })).toBe(
      '/referral/one/action-plan/header/two%2Fthree/move/up%20%26%20down',
    )
  })

  it('serializes query values with URLSearchParams, preserving order, zero and false', () => {
    expect(
      pageRoutes.referral.details.url(
        { id: 'A/B' },
        { 'search key': 'a & b', count: 0, active: false, tags: ['one', 'two/three'], missing: undefined, nil: null },
      ),
    ).toBe('/referral-details/A%2FB?search+key=a+%26+b&count=0&active=false&tags=one&tags=two%2Fthree')
    expect(pageRoutes.auth.signIn.url({ returnTo: '/a?x=1', empty: '', none: [] })).toBe(
      '/sign-in?returnTo=%2Fa%3Fx%3D1&empty=',
    )
    expect(pageRoutes.landing.index.url({ missing: undefined, nil: null, none: [] })).toBe('/')
  })

  it('rejects missing, null and empty path parameters at runtime', () => {
    expect(() => Reflect.apply(pageRoutes.appointment.changedIcsDetails.url, undefined, [])).toThrow(
      'Missing path parameter "caseRefId" for "/referral-details/:caseRefId/changed-ics-details/:icsId"',
    )
    expect(() =>
      Reflect.apply(pageRoutes.appointment.changedIcsDetails.url, undefined, [{ caseRefId: 'case' }]),
    ).toThrow('Missing path parameter "icsId"')
    expect(() => Reflect.apply(pageRoutes.referral.details.url, undefined, [{ id: null }])).toThrow(TypeError)
    expect(() => pageRoutes.referral.details.url({ id: '' })).toThrow(TypeError)
    expect(pageRoutes.referral.details.url({ id: 0 })).toBe('/referral-details/0')
  })

  it('does not retain state and freezes the registry, groups and entries', () => {
    expect(Object.isFrozen(pageRoutes)).toBe(true)
    Object.values(pageRoutes).forEach(group => {
      expect(Object.isFrozen(group)).toBe(true)
      Object.values(group).forEach(entry => expect(Object.isFrozen(entry)).toBe(true))
    })
    expect(pageRoutes.referral.details.url({ id: 'first' }, { test: true })).toBe('/referral-details/first?test=true')
    expect(pageRoutes.referral.details.url({ id: 'second' })).toBe('/referral-details/second')
    expect(pageRoutes.referral.details.pattern).toBe('/referral-details/:id')
  })

  it('produces paths Express matches and decodes using the original parameter names', async () => {
    const app = express()
    app.get(pageRoutes.icsFeedback.attendance.pattern, (req, res) => res.json(req.params))

    const response = await request(app).get(
      pageRoutes.icsFeedback.attendance.url({ caseId: 'case/one', appointmentId: 'a & b' }),
    )
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ caseId: 'case/one', appointmentId: 'a & b' })
  })

  it('enforces route argument and readonly types at compile time', () => {
    // Kept uncalled: TypeScript checks these invalid examples without executing them.
    const compileTimeChecks = () => {
      // @ts-expect-error Dynamic routes require their parameters.
      pageRoutes.referral.details.url()
      // @ts-expect-error Parameter names must match the Express pattern.
      pageRoutes.referral.details.url({ caseReference: 'case' })
      // @ts-expect-error All parameters are required.
      pageRoutes.icsFeedback.attendance.url({ caseId: 'case' })
      // @ts-expect-error Path values must be strings or numbers.
      pageRoutes.referral.details.url({ id: true })
      // @ts-expect-error Query values cannot be objects.
      pageRoutes.landing.index.url({ invalid: { nested: 'value' } })
      // @ts-expect-error Registry entries are readonly.
      pageRoutes.referral.details.pattern = '/other'
      // @ts-expect-error Registry groups are readonly.
      pageRoutes.referral.details = pageRoutes.referral.show
    }
    expect(compileTimeChecks).toEqual(expect.any(Function))
  })
})

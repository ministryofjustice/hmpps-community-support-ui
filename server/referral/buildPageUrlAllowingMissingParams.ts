import type { PageRouteQuery } from '../routes/pageRoutes'

/** Preserve missing segments while still encoding all supplied path parameters. */
export default function buildPageUrlAllowingMissingParams<Params extends Record<string, string>>(
  route: { pattern: string; url: (params: NoInfer<Params>, query?: PageRouteQuery) => string },
  params: Params,
  query?: PageRouteQuery,
): string {
  if (Object.values(params).every(value => value !== '' && value !== undefined && value !== null)) {
    return route.url(params, query)
  }

  const path = route.pattern.replace(/:([^/]+)/g, (_, name: string) => encodeURIComponent(String(params[name])))
  const search = new URLSearchParams()
  Object.entries(query ?? {}).forEach(([name, value]) => {
    if (value === undefined || value === null) return
    const values = Array.isArray(value) ? value : [value]
    values.forEach(item => {
      if (item !== undefined && item !== null) search.append(name, String(item))
    })
  })
  const serialized = search.toString()
  return serialized ? `${path}?${serialized}` : path
}

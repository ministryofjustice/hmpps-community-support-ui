import type { paths } from '../@types/communitySupportApi/imported'

export type HttpMethod = 'get' | 'post' | 'put' | 'delete'

export type PathsFor<M extends HttpMethod> = {
  [P in keyof paths]: [NonNullable<paths[P][M]>] extends [never] ? never : P
}[keyof paths]

type Operation<M extends HttpMethod, P extends PathsFor<M>> = NonNullable<paths[P][M]>

type ParametersOf<O, K extends 'path' | 'query'> = O extends { parameters: infer Params }
  ? K extends keyof Params
    ? NonNullable<Params[K]>
    : never
  : never

type RequestBodyOf<O> = 'requestBody' extends keyof O ? NonNullable<O['requestBody' & keyof O]> : never

type JsonBodyOf<O> = [RequestBodyOf<O>] extends [never]
  ? never
  : RequestBodyOf<O> extends { content: { 'application/json': infer B } }
    ? B
    : never

type JsonResponseOf<R> = R extends { content: { 'application/json': infer B } } ? B : void

type SuccessBodyOf<O> = O extends { responses: infer R } ? JsonResponseOf<R[Extract<keyof R, 200 | 201>]> : never

type Optional<K extends string, T> = [T] extends [never] ? unknown : { [Key in K]: T }
type OptionalQuery<T> = [T] extends [never] ? unknown : { query?: T }

export type RequestOptions<M extends HttpMethod, P extends PathsFor<M>> = Optional<
  'pathParams',
  ParametersOf<Operation<M, P>, 'path'>
> &
  OptionalQuery<ParametersOf<Operation<M, P>, 'query'>> &
  Optional<'body', JsonBodyOf<Operation<M, P>>>

export type ResponseBody<M extends HttpMethod, P extends PathsFor<M>> = SuccessBodyOf<Operation<M, P>>

export const resolvePath = (template: string, pathParams: Record<string, string | number> = {}): string =>
  template.replace(/{(\w+)}/g, (_, name: string) => {
    const value = pathParams[name]
    if (value === undefined || value === '') {
      throw new Error(`Missing path parameter '${name}' for ${template}`)
    }
    return encodeURIComponent(String(value))
  })

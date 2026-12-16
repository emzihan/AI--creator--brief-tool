import {
  parseApiError, parseBriefResponse, parseRegenerateResponse, productContext, validateReplacement,
  type BriefResponse, type ProductContext, type RegenerateRequest, type RegenerateResponse,
} from '../../../shared/aiContracts.ts'

export class GenerationApiError extends Error {
  constructor(message: string) { super(message); this.name = 'GenerationApiError' }
}
interface RequestOptions { signal?: AbortSignal; timeoutMs?: number }

async function post<T>(path: string, body: unknown, parse: (value: unknown) => T, options: RequestOptions): Promise<T> {
  const timeout = AbortSignal.timeout(options.timeoutMs ?? 90_000)
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
    })
    const data: unknown = await response.json()
    if (!response.ok) {
      let message = 'The mock service could not complete the request. Please retry.'
      try { message = parseApiError(data).error.message } catch { /* Keep a safe generic message. */ }
      throw new GenerationApiError(message)
    }
    try { return parse(data) }
    catch { throw new GenerationApiError('The mock service returned an invalid response. Your saved content is unchanged. Please retry.') }
  } catch (failure) {
    if (options.signal?.aborted) throw failure
    if (timeout.aborted) throw new GenerationApiError('The request timed out. Your saved content is unchanged. Please retry.')
    if (failure instanceof GenerationApiError) throw failure
    throw new GenerationApiError('Couldn’t reach the mock service. Check that the API server is running and retry.')
  }
}

export function generateBrief(product: ProductContext, options: RequestOptions = {}): Promise<BriefResponse> {
  return post('/api/brief', { product: productContext(product) }, parseBriefResponse, options)
}
export async function regenerateContent(request: RegenerateRequest, options: RequestOptions = {}): Promise<RegenerateResponse> {
  const result = await post('/api/regenerate', { ...request, product: productContext(request.product) }, parseRegenerateResponse, options)
  try { validateReplacement(request, result) }
  catch { throw new GenerationApiError('The mock service returned an invalid alternative. Your saved content is unchanged. Please retry.') }
  return result
}

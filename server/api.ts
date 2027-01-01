import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import {
  ContractError, parseBriefRequest, parseBriefResponse, parseRegenerateRequest,
  parseRegenerateResponse, validateReplacement, type ApiErrorBody,
} from '../shared/aiContracts.ts'
import { mockService, type GenerationService } from './mockService.ts'
import { AIServiceError, type ProviderStatus } from './aiService.ts'

const BODY_LIMIT = 128 * 1024
function reply(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  response.end(JSON.stringify(body))
}
function error(response: ServerResponse, status: number, code: string, message: string) {
  const body: ApiErrorBody = { error: { code, message } }
  reply(response, status, body)
}
async function readBody(request: IncomingMessage) {
  let size = 0
  const chunks: Buffer[] = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > BODY_LIMIT) throw new RangeError('Request body too large')
    chunks.push(Buffer.from(chunk))
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown }
  catch { throw new ContractError('Request body must be valid JSON.') }
}
export function createApiServer(service: GenerationService = mockService, options: { development?: boolean; status?: ProviderStatus } = {}) {
  return createServer(async (request, response) => {
    if (options.development && request.url === '/api/development/provider' && request.method === 'GET') {
      reply(response, 200, options.status ?? { provider: 'mock', readiness: 'ready' }); return
    }
    if (request.url !== '/api/brief' && request.url !== '/api/regenerate') {
      error(response, 404, 'NOT_FOUND', 'API endpoint not found.'); return
    }
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST')
      error(response, 405, 'METHOD_NOT_ALLOWED', 'Use POST for this endpoint.'); return
    }
    if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      error(response, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Send an application/json request.'); return
    }
    let input
    try {
      const body = await readBody(request)
      input = request.url === '/api/brief' ? { kind: 'brief' as const, value: parseBriefRequest(body) } : { kind: 'regenerate' as const, value: parseRegenerateRequest(body) }
    } catch (failure) {
      if (failure instanceof RangeError) error(response, 413, 'PAYLOAD_TOO_LARGE', 'Request exceeds the 128 KB limit.')
      else if (failure instanceof ContractError) error(response, 400, 'INVALID_REQUEST', failure.message)
      else error(response, 400, 'INVALID_REQUEST', 'The request could not be read.')
      return
    }
    try {
      if (input.kind === 'regenerate') {
        const result = parseRegenerateResponse(await service.regenerate(input.value))
        validateReplacement(input.value, result)
        reply(response, 200, result)
      } else {
        reply(response, 200, parseBriefResponse(await service.generate(input.value)))
      }
    } catch (failure) {
      if (failure instanceof AIServiceError) error(response, failure.status, failure.code, failure.message)
      else error(response, 502, 'GENERATION_FAILED', 'Generation could not complete. Your saved content is unchanged. Please retry.')
    }
  })
}

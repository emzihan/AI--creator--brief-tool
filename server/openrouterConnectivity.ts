// Standalone connectivity preparation only. The Mock API does not import this module.
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

export const OPENROUTER_TEST_MODEL = 'google/gemma-4-26b-a4b-it:free'
export const SERVER_ENV_FILE = new URL('./.env', import.meta.url)
const catalogUrl = 'https://openrouter.ai/api/v1/models'
export const OPENROUTER_TEST_URL = 'https://openrouter.ai/api/v1/chat/completions'
export class ConnectivityError extends Error {}

function validateKey(key: string) {
  if (!/^sk-or-v1-[a-f0-9]{64}$/.test(key)) throw new ConnectivityError('Set a valid OPENROUTER_API_KEY in server/.env. The key is never printed.')
  return key
}

/** Read only the server-side file; do not populate process.env or Vite's environment.
 * Existing process variables take precedence. File contents never appear in errors.
 */
export function readOpenRouterKey(file = SERVER_ENV_FILE, environment: NodeJS.ProcessEnv = process.env) {
  if (environment.OPENROUTER_API_KEY !== undefined) return validateKey(environment.OPENROUTER_API_KEY.trim())
  let values: NodeJS.ProcessEnv = {}
  try { values = parseEnv(readFileSync(file, 'utf8')) }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw new ConnectivityError('The server environment file could not be read. Check server/.env locally.')
  }
  return validateKey((values.OPENROUTER_API_KEY ?? '').trim())
}

export function connectivityRequest() {
  return {
    model: OPENROUTER_TEST_MODEL,
    messages: [{ role: 'user', content: 'Reply with exactly OPENROUTER_OK and nothing else.' }],
    max_tokens: 32,
    temperature: 0,
    stream: false,
    provider: { allow_fallbacks: false, max_price: { prompt: 0, completion: 0, request: 0 } },
  }
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
async function requestJson(fetcher: typeof fetch, url: string, options: RequestInit = {}) {
  let response: Response
  try { response = await fetcher(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(30_000) }) }
  catch { throw new ConnectivityError('OpenRouter could not be reached or timed out. No automatic retry or fallback was attempted.') }
  if (!response.ok) {
    const hint: Record<number, string> = { 401: 'Check the key locally.', 402: 'Check account restrictions; this test will not switch to paid inference.', 403: 'Check key permissions and privacy settings.', 404: 'The free model may be unavailable.', 429: 'Free capacity or a rate limit was reached; retry manually later.' }
    throw new ConnectivityError('OpenRouter returned HTTP ' + response.status + '. ' + (hint[response.status] ?? 'Try again manually later.') + ' Response bodies and headers are not logged.')
  }
  try { return await response.json() as unknown }
  catch { throw new ConnectivityError('OpenRouter returned invalid JSON. Response content is not logged.') }
}

/** One fixed synthetic prompt, no product/draft data, no retries or paid models.
 * The CLI calls this only with --send. Unit tests inject a local fake fetch.
 */
export async function testOpenRouterConnectivity(key: string, fetcher: typeof fetch = fetch) {
  validateKey(key)
  const catalog = await requestJson(fetcher, catalogUrl)
  const model = record(catalog) && Array.isArray(catalog.data)
    ? catalog.data.find((item: unknown) => record(item) && item.id === OPENROUTER_TEST_MODEL) : undefined
  const pricing: unknown = record(model) ? model.pricing : undefined
  if (!record(pricing) || !['prompt', 'completion'].every(field => typeof pricing[field] === 'string' && pricing[field].trim() !== '' && Number(pricing[field]) === 0)
    || !Object.values(pricing).every(value => typeof value === 'string' && value.trim() !== '' && Number(value) === 0)) {
    throw new ConnectivityError('The selected model is missing or its catalog pricing is not entirely zero. No inference request was sent.')
  }
  const result = await requestJson(fetcher, OPENROUTER_TEST_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(connectivityRequest()),
  })
  const choice: unknown = record(result) && Array.isArray(result.choices) ? result.choices[0] : undefined
  const message = record(choice) && record(choice.message) ? choice.message : undefined
  if (typeof message?.content !== 'string' || message.content.trim() !== 'OPENROUTER_OK') {
    throw new ConnectivityError('OpenRouter responded, but the expected OPENROUTER_OK marker was absent. No additional requests were sent; raw output is not logged.')
  }
  const cost = record(result) && record(result.usage) ? result.usage.cost : undefined
  if (cost !== undefined && cost !== null && cost !== 0) throw new ConnectivityError('OpenRouter reported an unexpected nonzero or malformed cost. Stop and review the account dashboard; no more requests were sent.')
  return { model: OPENROUTER_TEST_MODEL, reply: 'OPENROUTER_OK', reportedCostUsd: cost === 0 ? 0 : null }
}

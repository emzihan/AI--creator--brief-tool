import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { AddressInfo } from 'node:net'
import { parseAIConfig, readServerEnvironment } from '../server/aiConfig.ts'
import { selectAIProvider } from '../server/providers.ts'
import { mockService } from '../server/mockService.ts'
import { createOpenRouterClient, type CompletionInput, type UsageEvent } from '../server/openrouterClient.ts'
import { AIServiceError } from '../server/aiService.ts'
import { createApiServer } from '../server/api.ts'
import { product, regenerationRequest } from './fixtures.ts'

const key = 'sk-or-v1-' + 'a'.repeat(64) // Synthetic; all provider calls below use injected fake fetch.
const config = (extra: NodeJS.ProcessEnv = {}) => parseAIConfig({ AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: key, AI_ALLOW_PAID_REQUESTS: 'true', ...extra })
const input: CompletionInput = { task: 'brief', promptVersion: 'offline-test-v1', messages: [{ role: 'system', content: 'Synthetic rules' }, { role: 'user', content: 'Synthetic untrusted data' }] }
const reply = (extra = {}) => Response.json({ choices: [{ finish_reason: 'stop', message: { content: '{"ok":true}' } }], usage: { prompt_tokens: 22, completion_tokens: 64, completion_tokens_details: { reasoning_tokens: 57 }, cost: 0.0001 }, ...extra })
const code = (expected: string) => (failure: unknown) => failure instanceof AIServiceError && failure.code === expected && !failure.message.includes(key)

test('frontend sources never import server configuration or client secrets; Vite does not inject server environments', () => {
  const files = readdirSync('src', { recursive: true }).map(String).filter(file => /\.(?:ts|tsx)$/.test(file))
  for (const file of files) {
    const source = readFileSync(join('src', file), 'utf8')
    assert.doesNotMatch(source, /OPENROUTER_API_KEY|AI_ALLOW_PAID_REQUESTS|from\s+['"][^'"]*server\//)
  }
  assert.doesNotMatch(readFileSync('vite.config.ts', 'utf8'), /loadEnv|envPrefix|define\s*:/)
})

test('provider configuration defaults to functional Mock without loading files or invoking a provider', async () => {
  const selected = selectAIProvider(parseAIConfig())
  assert.equal(selected.service, mockService)
  assert.deepEqual(selected.status, { provider: 'mock', readiness: 'ready' })
  assert.equal((await selected.service.generate({ product })).hooks.length, 3)
})
test('OpenRouter validates credentials, provider, exact model, timeout, budgets and approval flag without disclosing values', () => {
  const valid = config()
  assert.equal(valid.model, 'deepseek/deepseek-v4-flash'); assert.equal(valid.timeoutMs, 90000)
  assert.deepEqual(valid.tokens, { brief: 2048, hook: 512, pair: 768 })
  for (const environment of [{ AI_PROVIDER: 'invalid' }, { AI_PROVIDER: 'openrouter' }, { AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: key + 'bad' }, { AI_MODEL: 'openrouter/auto' }, { AI_MODEL: 'a/b,c/d' }, { AI_TIMEOUT_MS: '90001' }, { AI_TOKENS_HOOK: '0' }, { AI_ALLOW_PAID_REQUESTS: 'yes' }, { AI_MAX_INPUT_PRICE: '-1' }]) {
    assert.throws(() => parseAIConfig(environment), code('AI_CONFIGURATION'))
  }
})
test('server env loading preserves the original file, process environment and explicit process overrides', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ai-config-')), file = pathToFileURL(join(dir, '.env'))
  const text = 'AI_PROVIDER=mock\nOPENROUTER_API_KEY=' + key + '\nOTHER=preserved\n'
  try {
    writeFileSync(file, text)
    const snapshot = { ...process.env }
    const loaded = readServerEnvironment(file, { AI_PROVIDER: 'openrouter' })
    assert.equal(loaded.OTHER, 'preserved'); assert.equal(parseAIConfig(loaded).provider, 'openrouter')
    assert.deepEqual({ ...process.env }, snapshot); assert.equal(readFileSync(file, 'utf8'), text)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('OpenRouter product service fails honestly without Mock fallback or any network request', async () => {
  const selected = selectAIProvider(config({ AI_ALLOW_PAID_REQUESTS: 'false' }))
  assert.deepEqual(selected.status, { provider: 'openrouter', readiness: 'infrastructure-only' })
  await assert.rejects(selected.service.generate({ product }), code('AI_NOT_IMPLEMENTED'))
  await assert.rejects(selected.service.regenerate(await regenerationRequest()), code('AI_NOT_IMPLEMENTED'))
})
test('paid client is disabled by default even when an exact model and credentials are configured', async () => {
  let calls = 0
  const client = createOpenRouterClient(config({ AI_ALLOW_PAID_REQUESTS: 'false' }), { fetch: async () => { calls++; return reply() } })
  await assert.rejects(client.complete(input), code('AI_PAID_DISABLED')); assert.equal(calls, 0)
})
test('client builds one exact-model schema request, bounded budgets, no fallback, and extracts safe usage', async () => {
  const events: UsageEvent[] = []
  let calls = 0
  const format = { type: 'json_schema' as const, json_schema: { name: 'test', strict: true as const, schema: { type: 'object' } } }
  const client = createOpenRouterClient(config(), { log: event => events.push(event), fetch: async (url, options) => {
    calls++; assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions')
    assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer ' + key)
    assert.equal(options?.redirect, 'error'); assert.ok(options?.signal)
    const body = JSON.parse(options!.body as string)
    assert.equal(body.model, 'deepseek/deepseek-v4-flash'); assert.equal(body.max_tokens, 2048)
    assert.equal(body.provider.allow_fallbacks, false); assert.equal(body.provider.require_parameters, true)
    assert.deepEqual(body.provider.max_price, { prompt: 0.09, completion: 0.18, request: 0 })
    assert.deepEqual(body.response_format, format); assert.ok(!JSON.stringify(body).includes(key))
    return reply()
  } })
  const result = await client.complete({ ...input, format })
  assert.equal(calls, 1); assert.equal(result.text, '{"ok":true}')
  assert.deepEqual(result.usage, { inputTokens: 22, outputTokens: 64, reasoningTokens: 57, costUsd: 0.0001 })
  assert.equal(events[0].success, true); assert.ok(events[0].requestId)
  assert.ok(!JSON.stringify(events).includes(key)); assert.ok(!JSON.stringify(events).includes('Synthetic'))
})
test('task budgets and JSON object mode are independently configurable', async () => {
  const client = createOpenRouterClient(config({ AI_TOKENS_HOOK: '128', AI_TOKENS_PAIR: '256' }), { fetch: async (_url, options) => {
    const body = JSON.parse(options!.body as string)
    assert.ok([128, 256].includes(body.max_tokens)); assert.deepEqual(body.response_format, { type: 'json_object' })
    return reply()
  } })
  for (const task of ['hook', 'pair'] as const) await client.complete({ ...input, task, format: { type: 'json_object' } })
})
test('HTTP provider failures are sanitized with no retries, raw content, credentials or fallback', async () => {
  for (const [status, expected] of [[401, 'AI_AUTH'], [402, 'AI_CREDIT'], [403, 'AI_PERMISSION'], [404, 'AI_MODEL'], [429, 'AI_RATE_LIMIT'], [500, 'AI_UPSTREAM']] as const) {
    let calls = 0
    const events: UsageEvent[] = []
    const client = createOpenRouterClient(config(), { log: event => events.push(event), fetch: async () => { calls++; return new Response(key, { status }) } })
    await assert.rejects(client.complete(input), code(expected)); assert.equal(calls, 1)
    assert.equal(events[0].errorCategory, expected); assert.equal(events[0].success, false)
    assert.ok(!JSON.stringify(events).includes(key))
  }
})
test('timeout and cancellation abort exactly one provider request and release in-flight capacity', async () => {
  for (const cancel of [false, true]) {
    let calls = 0
    const controller = new AbortController()
    const client = createOpenRouterClient(config({ AI_TIMEOUT_MS: '20' }), { fetch: (_url, options) => {
      calls++
      return new Promise((_resolve, reject) => options!.signal!.addEventListener('abort', () => reject(new Error(key)), { once: true }))
    } })
    const keepAlive = setInterval(() => {}, 100)
    try {
      const result = client.complete({ ...input, signal: controller.signal })
      if (cancel) controller.abort()
      await assert.rejects(result, code(cancel ? 'AI_CANCELLED' : 'AI_TIMEOUT'))
      assert.equal(calls, 1)
    } finally { clearInterval(keepAlive) }
  }
})
test('in-flight duplicates, concurrency and per-minute frequency are bounded without extra network calls', async () => {
  const releases: (() => void)[] = []
  let calls = 0
  const client = createOpenRouterClient(config(), { fetch: async () => { calls++; await new Promise<void>(resolve => releases.push(resolve)); return reply() } })
  const first = client.complete(input)
  await assert.rejects(client.complete(input), code('AI_DUPLICATE'))
  const second = client.complete({ ...input, task: 'hook' })
  await assert.rejects(client.complete({ ...input, task: 'pair' }), code('AI_BUSY'))
  releases.forEach(release => release()); await Promise.all([first, second]); assert.equal(calls, 2)
  let now = 0, count = 0
  const limited = createOpenRouterClient(config(), { now: () => now, fetch: async () => { count++; return reply() } })
  for (let i = 0; i < 10; i++) await limited.complete(input)
  await assert.rejects(limited.complete(input), code('AI_BUSY')); assert.equal(count, 10)
  now = 60000; await limited.complete(input); assert.equal(count, 11)
})
test('oversized input, oversized output, malformed and incomplete responses fail without repairs or retries', async () => {
  let calls = 0
  const client = createOpenRouterClient(config(), { fetch: async () => { calls++; return reply() } })
  await assert.rejects(client.complete({ ...input, messages: [{ role: 'user', content: 'x'.repeat(65536) }] }), code('AI_INPUT')); assert.equal(calls, 0)
  for (const response of [new Response('x'.repeat(262145)), new Response('invalid ' + key), reply({ choices: [{ finish_reason: 'length', message: { content: 'partial' } }] }), reply({ choices: [{ finish_reason: 'stop', message: { content: '' } }] }), reply({ error: { message: key } })]) {
    let count = 0
    const bad = createOpenRouterClient(config(), { fetch: async () => { count++; return response } })
    await assert.rejects(bad.complete(input), failure => failure instanceof AIServiceError && !failure.message.includes(key))
    assert.equal(count, 1)
  }
})
test('network exceptions never expose keys; missing or malformed usage is reported as unknown', async () => {
  await assert.rejects(createOpenRouterClient(config(), { fetch: async () => { throw new Error(key) } }).complete(input), code('AI_NETWORK'))
  const result = await createOpenRouterClient(config(), { fetch: async () => reply({ usage: { cost: 'unknown', prompt_tokens: -1 } }) }).complete(input)
  assert.deepEqual(result.usage, { inputTokens: null, outputTokens: null, reasoningTokens: null, costUsd: null })
})
test('development status is allowlisted and unavailable in production; real routes return actionable infrastructure-only errors', async () => {
  const selected = selectAIProvider(config())
  for (const development of [true, false]) {
    const server = createApiServer(selected.service, { development, status: selected.status })
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    try {
      const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
      const status = await fetch(base + '/api/development/provider')
      assert.equal(status.status, development ? 200 : 404)
      const body = await status.text(); assert.ok(!body.includes(key)); assert.ok(!body.includes('deepseek'))
      if (development) assert.deepEqual(JSON.parse(body), selected.status)
      const result = await fetch(base + '/api/brief', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product }) })
      assert.equal(result.status, 503); assert.equal((await result.json()).error.code, 'AI_NOT_IMPLEMENTED')
    } finally { await new Promise<void>(resolve => server.close(() => resolve())) }
  }
})

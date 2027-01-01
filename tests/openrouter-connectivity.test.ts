import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { ConnectivityError, OPENROUTER_TEST_MODEL, OPENROUTER_TEST_URL, connectivityRequest, readOpenRouterKey, testOpenRouterConnectivity } from '../server/openrouterConnectivity.ts'

const key = 'sk-or-v1-' + '0123456789abcdef'.repeat(4) // Synthetic; never sent over the network.
const catalog = (pricing: unknown = { prompt: '0', completion: '0' }) => ({ data: [{ id: OPENROUTER_TEST_MODEL, pricing }] })
const reply = (content = 'OPENROUTER_OK', cost: unknown = 0) => ({ choices: [{ message: { content } }], usage: { cost } })
function fakeFetch(responses: (Response | Error)[]) {
  const calls: { url: string; options?: RequestInit }[] = []
  const fetcher: typeof fetch = async (input, options) => {
    calls.push({ url: String(input), options })
    const response = responses.shift()
    if (response instanceof Error) throw response
    assert.ok(response, 'unexpected retry or additional request')
    return response
  }
  return { fetcher, calls }
}
const json = (value: unknown) => Response.json(value)

test('server env loading preserves files and process variables, honors process precedence and rejects placeholders safely', () => {
  const dir = mkdtempSync(join(tmpdir(), 'openrouter-env-')), file = pathToFileURL(join(dir, '.env'))
  const text = '# existing values\nOTHER_SETTING=keep-me\nOPENROUTER_API_KEY="' + key + '"\n'
  try {
    writeFileSync(file, text, { mode: 0o600 })
    const processSnapshot = { ...process.env }, environment = { OTHER_SETTING: 'existing' }
    assert.equal(readOpenRouterKey(file, environment), key)
    assert.deepEqual({ ...process.env }, processSnapshot); assert.deepEqual(environment, { OTHER_SETTING: 'existing' })
    assert.equal(readFileSync(file, 'utf8'), text)
    const override = 'sk-or-v1-' + 'a'.repeat(64)
    assert.equal(readOpenRouterKey(file, { OPENROUTER_API_KEY: override }), override)
    for (const invalid of ['', 'PASTE_YOUR_OPENROUTER_API_KEY_HERE', 'wrong-provider-key']) {
      assert.throws(() => readOpenRouterKey(file, { OPENROUTER_API_KEY: invalid }), ConnectivityError)
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the explicit probe verifies free catalog prices then makes one fixed zero-price request with server-only authorization', async () => {
  const { fetcher, calls } = fakeFetch([json(catalog()), json(reply(' OPENROUTER_OK\n'))])
  assert.deepEqual(await testOpenRouterConnectivity(key, fetcher), { model: OPENROUTER_TEST_MODEL, reply: 'OPENROUTER_OK', reportedCostUsd: 0 })
  assert.equal(calls.length, 2)
  assert.equal(new Headers(calls[0].options?.headers).get('Authorization'), null)
  assert.equal(calls[1].url, OPENROUTER_TEST_URL)
  assert.equal(new Headers(calls[1].options?.headers).get('Authorization'), 'Bearer ' + key)
  assert.equal(calls[1].options?.redirect, 'error')
  const body = JSON.parse(calls[1].options!.body as string)
  assert.deepEqual(body, connectivityRequest()); assert.ok(body.model.endsWith(':free'))
  assert.deepEqual(body.provider, { allow_fallbacks: false, max_price: { prompt: 0, completion: 0, request: 0 } })
  assert.ok(!JSON.stringify(body).includes(key))
})

test('missing, malformed, or nonzero pricing blocks inference rather than selecting a paid alternative', async () => {
  for (const data of [{ data: [] }, catalog({ prompt: '0', completion: '0.001' }), catalog({ prompt: '0', completion: '0', request: '1' }), catalog({ prompt: '', completion: '0' }), { data: null }]) {
    const { fetcher, calls } = fakeFetch([json(data)])
    await assert.rejects(testOpenRouterConnectivity(key, fetcher), /No inference request was sent/)
    assert.equal(calls.length, 1)
  }
})

test('HTTP and network errors are sanitized and never retried or logged with credentials or raw response bodies', async () => {
  for (const status of [401, 402, 403, 404, 429, 500]) {
    const { fetcher, calls } = fakeFetch([json(catalog()), new Response(JSON.stringify({ error: key }), { status })])
    await assert.rejects(testOpenRouterConnectivity(key, fetcher), error => error instanceof ConnectivityError && error.message.includes('HTTP ' + status) && !error.message.includes(key))
    assert.equal(calls.length, 2)
  }
  const { fetcher, calls } = fakeFetch([new Error('Network failure containing ' + key)])
  await assert.rejects(testOpenRouterConnectivity(key, fetcher), error => error instanceof ConnectivityError && !error.message.includes(key))
  assert.equal(calls.length, 1)
})

test('unexpected replies, reported charges, and malformed JSON fail safely without printing provider output', async () => {
  for (const response of [json(reply(key)), json(reply('OPENROUTER_OK', 0.1)), new Response('invalid JSON ' + key)]) {
    const { fetcher } = fakeFetch([json(catalog()), response])
    await assert.rejects(testOpenRouterConnectivity(key, fetcher), error => error instanceof ConnectivityError && !error.message.includes(key))
  }
})

test('CLI defaults to an offline redacted dry run; explicit simulated failures cannot leak keys', () => {
  const dir = mkdtempSync(join(tmpdir(), 'openrouter-cli-')), preload = join(dir, 'fake-network.mjs')
  try {
    writeFileSync(preload, `globalThis.fetch = async url => String(url).endsWith('/models') ? Response.json(${JSON.stringify(catalog())}) : new Response(JSON.stringify({error:process.env.OPENROUTER_API_KEY}),{status:401});`)
    const env = { ...process.env, OPENROUTER_API_KEY: key }
    const dry = spawnSync(process.execPath, ['--import', preload, 'scripts/test-openrouter.mjs'], { encoding: 'utf8', env })
    assert.equal(dry.status, 0); assert.equal(JSON.parse(dry.stdout).networkRequests, 0)
    assert.ok(!dry.stdout.includes(key)); assert.ok(!dry.stderr.includes(key))
    const live = spawnSync(process.execPath, ['--import', preload, 'scripts/test-openrouter.mjs', '--send'], { encoding: 'utf8', env })
    assert.equal(live.status, 1); assert.match(live.stderr, /HTTP 401/)
    assert.ok(!live.stdout.includes(key)); assert.ok(!live.stderr.includes(key))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

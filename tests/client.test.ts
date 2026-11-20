import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generateBrief, regenerateContent } from '../src/features/brief/generationClient.ts'
import { createRequestCoordinator } from '../src/features/brief/requestCoordinator.ts'
import { generationSource, parseBriefResponse } from '../shared/aiContracts.ts'
import { mockService } from '../server/mockService.ts'
import { product, regenerationRequest } from './fixtures.ts'

test('browser client validates responses and reports backend, unavailable server, malformed response and timeout failures', async () => {
  const originalFetch = globalThis.fetch
  try {
    let requestBody: Record<string, unknown> = {}
    globalThis.fetch = async (_url, options) => {
      requestBody = JSON.parse(String(options?.body))
      return Response.json(await mockService.generate({ product }))
    }
    parseBriefResponse(await generateBrief({ ...product, image: 'local-only' } as typeof product))
    assert.deepEqual(requestBody, { product })
    globalThis.fetch = async () => { throw new TypeError('Connection refused') }
    await assert.rejects(generateBrief(product), /Check that the API server is running/)
    globalThis.fetch = async () => Response.json({ error: { code: 'GENERATION_FAILED', message: 'Please retry mock generation.' } }, { status: 502 })
    await assert.rejects(generateBrief(product), /Please retry mock generation/)
    globalThis.fetch = async () => Response.json({ hooks: [] })
    await assert.rejects(generateBrief(product), /invalid response/)
    globalThis.fetch = (_url, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener('abort', () => reject(options.signal?.reason), { once: true })
    })
    // Keep the test runner alive while AbortSignal.timeout's unref'ed timer expires.
    const keepAlive = setInterval(() => {}, 1000)
    try { await assert.rejects(generateBrief(product, { timeoutMs: 10 }), /timed out/) }
    finally { clearInterval(keepAlive) }
    const controller = new AbortController()
    const pending = generateBrief(product, { signal: controller.signal })
    controller.abort()
    await assert.rejects(pending, { name: 'AbortError' })
  } finally { globalThis.fetch = originalFetch }
})
test('client rejects a response for a different selected item', async () => {
  const originalFetch = globalThis.fetch
  try {
    const request = await regenerationRequest()
    globalThis.fetch = async () => Response.json({ mode: 'mock', type: 'hook', itemId: 'wrong', replacement: { text: 'Another hook' } })
    await assert.rejects(regenerateContent(request), /invalid alternative/)
  } finally { globalThis.fetch = originalFetch }
})
test('coordinator blocks duplicate submission and late results, including after a new request starts', () => {
  const requests = createRequestCoordinator()
  const first = requests.begin()!
  assert.equal(requests.begin(), undefined)
  requests.cancel()
  assert.equal(first.signal.aborted, true)
  const second = requests.begin()!
  assert.equal(first.isCurrent(), false)
  first.finish()
  assert.equal(second.isCurrent(), true)
  second.finish()
  assert.equal(second.isCurrent(), false)
})
test('source includes all generation context but ignores local application-only fields', () => {
  const base = generationSource(product)
  for (const key of ['name', 'description', 'keywords', 'variants', 'mustMention', 'price', 'color', 'size'] as const) {
    assert.notEqual(generationSource({ ...product, [key]: product[key] + ' changed' }), base)
  }
  assert.equal(generationSource({ ...product, hashtags: '#local' } as typeof product), base)
})

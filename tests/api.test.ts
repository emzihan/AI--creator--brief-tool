import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AddressInfo } from 'node:net'
import { createApiServer } from '../server/api.ts'
import { mockService, type GenerationService } from '../server/mockService.ts'
import { parseBriefResponse, parseRegenerateResponse, validateReplacement } from '../shared/aiContracts.ts'
import { product, regenerationRequest } from './fixtures.ts'

async function withServer(action: (base: string) => Promise<void>, service: GenerationService = mockService) {
  const server = createApiServer(service)
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  try { await action('http://127.0.0.1:' + (server.address() as AddressInfo).port) }
  finally { await new Promise<void>(resolve => server.close(() => resolve())) }
}
function post(base: string, path: string, body: unknown) {
  return fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}
test('initial API validates deterministic English and Chinese responses with exactly 3 distinct hooks and pairs', async () => {
  await withServer(async base => {
    for (const context of [product, { ...product, description: '带金属灯罩的小台灯，适合阅读和书写。', keywords: '金属灯罩，小巧设计，简单开关' }]) {
      const response = await post(base, '/api/brief', { product: context })
      assert.equal(response.status, 200)
      const output = parseBriefResponse(await response.json())
      assert.equal(output.mode, 'mock')
      assert.equal(output.hooks.length, 3)
      assert.equal(new Set(output.hooks.map(item => item.text)).size, 3)
      assert.equal(output.talkingPoints.length, 3)
      assert.deepEqual(output, await mockService.generate({ product: context }))
      assert.deepEqual(Object.keys(output).sort(), ['hooks', 'mode', 'talkingPoints'])
    }
  })
})
test('regeneration returns one alternative, respects latest committed content and keeps selected ID', async () => {
  await withServer(async base => {
    for (const type of ['hook', 'pair'] as const) {
      let request = await regenerationRequest(type)
      for (let i = 0; i < 5; i++) {
        const response = await post(base, '/api/regenerate', request)
        assert.equal(response.status, 200)
        const output = parseRegenerateResponse(await response.json())
        validateReplacement(request, output)
        assert.equal(output.itemId, request.itemId)
        if (request.type === 'hook' && output.type === 'hook') {
          request = { ...request, current: output.replacement, saved: { ...request.saved,
            hooks: request.saved.hooks.map(item => item.id === request.itemId ? { ...item, ...output.replacement } : item) } }
        } else if (request.type === 'pair' && output.type === 'pair') {
          request = { ...request, current: output.replacement, saved: { ...request.saved,
            talkingPoints: request.saved.talkingPoints.map(item => item.id === request.itemId ? { ...item, ...output.replacement } : item) } }
        }
      }
    }
  })
})
test('malformed requests, unsupported fields, stale content, methods, and oversize bodies get safe errors', async () => {
  await withServer(async base => {
    for (const body of [null, {}, { product: { ...product, name: ' ' } }, { product, secret: 'unexpected' }, { product: { ...product, image: 'unexpected' } }]) {
      const response = await post(base, '/api/brief', body)
      assert.equal(response.status, 400)
      assert.equal((await response.json()).error.code, 'INVALID_REQUEST')
    }
    const bad = await fetch(base + '/api/brief', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' })
    assert.equal(bad.status, 400)
    const stale = await regenerationRequest()
    const response = await post(base, '/api/regenerate', { ...stale, current: { text: 'Unsaved edit' } })
    assert.equal(response.status, 400)
    assert.equal((await fetch(base + '/api/brief')).status, 405)
    assert.equal((await fetch(base + '/api/missing')).status, 404)
    assert.equal((await fetch(base + '/api/brief', { method: 'POST', body: '{}' })).status, 415)
    assert.equal((await post(base, '/api/brief', { product, padding: 'x'.repeat(130 * 1024) })).status, 413)
  })
})
test('backend failures and malformed provider responses never leak internal errors', async () => {
  for (const service of [
    { ...mockService, generate: async () => { throw new Error('secret internal details') } },
    { ...mockService, generate: async () => ({ mode: 'mock', hooks: [], talkingPoints: [] }) as never },
  ]) await withServer(async base => {
    const response = await post(base, '/api/brief', { product })
    assert.equal(response.status, 502)
    const message = await response.text()
    assert.match(message, /GENERATION_FAILED/)
    assert.ok(!message.includes('secret internal details'))
  }, service)
})

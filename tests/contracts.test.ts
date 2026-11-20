import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseBriefResponse, parseRegenerateRequest, parseRegenerateResponse } from '../shared/aiContracts.ts'
import { mockService } from '../server/mockService.ts'
import { product, regenerationRequest } from './fixtures.ts'

test('response schema rejects wrong counts, duplicate or empty hooks, excessive text and generated app-only fields', async () => {
  const valid = await mockService.generate({ product })
  for (const value of [
    { ...valid, hooks: valid.hooks.slice(1) },
    { ...valid, talkingPoints: [...valid.talkingPoints, valid.talkingPoints[0]] },
    { ...valid, hooks: [valid.hooks[0], valid.hooks[0], valid.hooks[2]] },
    { ...valid, hooks: [{ text: ' ' }, ...valid.hooks.slice(1)] },
    { ...valid, hooks: [{ text: 'x'.repeat(241) }, ...valid.hooks.slice(1)] },
    { ...valid, referenceUrls: ['https://example.com'] },
    { ...valid, talkingPoints: [{ ...valid.talkingPoints[0], hashtags: '#extra' }, ...valid.talkingPoints.slice(1)] },
  ]) assert.throws(() => parseBriefResponse(value))
})
test('regeneration contract rejects missing IDs, unknown types, unsaved content and invalid replacements', async () => {
  const valid = await regenerationRequest()
  for (const value of [
    { ...valid, itemId: '' },
    { ...valid, type: 'all' },
    { ...valid, current: { text: 'Not committed' } },
    { ...valid, saved: { ...valid.saved, hooks: [] } },
    { ...valid, image: 'local image' },
  ]) assert.throws(() => parseRegenerateRequest(value))
  assert.throws(() => parseRegenerateResponse({ mode: 'mock', type: 'hook', itemId: valid.itemId, replacement: { text: '' } }))
  assert.throws(() => parseRegenerateResponse({ mode: 'mock', type: 'pair', itemId: valid.itemId, replacement: { sellingPoint: 'Title' } }))
})

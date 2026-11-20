import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialBrief } from '../src/features/brief/model.ts'
import { beginBriefReset, readCurrentBrief, saveCurrentBrief } from '../src/features/brief/storage.ts'
import { generationSource, parseBriefRequest } from '../shared/aiContracts.ts'
import { mockService } from '../server/mockService.ts'
import { product } from './fixtures.ts'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(key: string) { return this.data.get(key) ?? null }
  setItem(key: string, value: string) { this.data.set(key, value) }
}
function withStorage(action: (storage: MemoryStorage) => void) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const storage = new MemoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  try { action(storage) }
  finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
}
test('legacy drafts migrate without guessing combined colors/sizes or losing saved content', () => {
  for (const version of [1, 2]) withStorage(storage => {
    const old = structuredClone(initialBrief) as unknown as {
      version: number; product: Record<string, unknown>; draft: unknown
    }
    old.version = version
    delete old.product.price; delete old.product.color; delete old.product.size
    old.product.variants = 'Charcoal, Chalk · 750 ml / gift size'
    old.product.image = { id: 'image-123', name: 'product.png', type: 'image/png' }
    old.draft = {
      source: 'old-source', hooks: [{ id: 'h1', text: 'My saved hook' }],
      talkingPoints: version === 1 ? [{ id: 'p1', text: 'My original guidance' }]
        : [{ id: 'p1', sellingPoint: 'My title', talkingPoint: 'My original guidance' }],
      suggestions: [],
    }
    const raw = JSON.stringify({ brief: old, screen: 'editor' })
    storage.setItem('creator-brief.current', raw)
    const saved = readCurrentBrief()
    assert.equal(saved.blocked, false)
    assert.equal(saved.brief.version, 3)
    assert.equal(saved.brief.product.variants, old.product.variants)
    assert.equal(saved.brief.product.color, '')
    assert.equal(saved.brief.product.size, '')
    assert.equal(saved.brief.product.price, '')
    assert.deepEqual(saved.brief.product.image, old.product.image)
    assert.equal(saved.brief.draft!.hooks[0].text, 'My saved hook')
    assert.equal(saved.brief.draft!.talkingPoints[0].talkingPoint, 'My original guidance')
    assert.equal(saved.brief.draft!.source, 'old-source')
    assert.equal(saved.screen, 'editor')
    assert.equal(storage.getItem('creator-brief.current'), raw)
    saveCurrentBrief(saved.brief, saved.screen)
    assert.equal(readCurrentBrief().brief.product.variants, old.product.variants)
  })
})
test('invalid new fields block restoration and preserve the original snapshot', () => {
  withStorage(storage => {
    const raw = JSON.stringify({ brief: { ...initialBrief, product: { ...initialBrief.product, price: 42 } }, screen: 'input' })
    storage.setItem('creator-brief.current', raw)
    assert.equal(readCurrentBrief().blocked, true)
    assert.equal(storage.getItem('creator-brief.current'), raw)
  })
})
test('reset marker restores an empty current draft until image cleanup finishes', () => {
  withStorage(storage => {
    storage.setItem('creator-brief.current', JSON.stringify({ brief: { ...initialBrief, product: { ...initialBrief.product, name: 'Old' } }, screen: 'input' }))
    const fresh = beginBriefReset()
    assert.deepEqual(fresh, initialBrief)
    assert.equal(readCurrentBrief().resetPending, true)
    assert.equal(readCurrentBrief().brief.product.name, '')
    saveCurrentBrief(fresh, 'input')
    assert.equal(readCurrentBrief().resetPending, false)
  })
})
test('Price, Color, Size accept free text, validate types/lengths and participate in generation source', () => {
  const context = { ...product, price: '¥399 / US$55 / €49', color: '深蓝 / Navy', size: 'EU 39–44' }
  assert.deepEqual(parseBriefRequest({ product: context }).product, context)
  const legacy = { ...context } as Partial<typeof context>
  delete legacy.price; delete legacy.color; delete legacy.size
  assert.equal(parseBriefRequest({ product: legacy }).product.price, '')
  for (const key of ['price', 'color', 'size'] as const) {
    assert.throws(() => parseBriefRequest({ product: { ...context, [key]: 123 } }))
    assert.throws(() => parseBriefRequest({ product: { ...context, [key]: 'a'.repeat(301) } }))
    assert.notEqual(generationSource(context), generationSource({ ...context, [key]: 'Changed' }))
  }
})
test('Selling Points are required in API requests, including delimiter-only inputs', () => {
  for (const value of ['', '   ', ', ， ; ；\n、·']) {
    assert.throws(() => parseBriefRequest({ product: { ...product, keywords: value } }))
  }
  const missing = { ...product } as Partial<typeof product>
  delete missing.keywords
  assert.throws(() => parseBriefRequest({ product: missing }))
})
test('legacy missing Selling Points restore as empty while original edits and input snapshot survive', () => {
  for (const version of [1, 2, 3]) withStorage(storage => {
    const old = structuredClone(initialBrief) as unknown as { version: number; product: Record<string, unknown>; draft: unknown }
    old.version = version
    delete old.product.keywords
    old.draft = {
      source: 'saved-source', hooks: [{ id: 'h1', text: 'Saved edited hook' }],
      talkingPoints: version === 1 ? [{ id: 'p1', text: 'Saved edited guidance' }]
        : [{ id: 'p1', sellingPoint: 'Saved title', talkingPoint: 'Saved edited guidance' }],
      suggestions: [],
    }
    const raw = JSON.stringify({ brief: old, screen: 'editor' })
    storage.setItem('creator-brief.current', raw)
    const restored = readCurrentBrief()
    assert.equal(restored.blocked, false)
    assert.equal(restored.brief.product.keywords, '')
    assert.equal(restored.brief.draft!.hooks[0].text, 'Saved edited hook')
    assert.equal(restored.brief.draft!.talkingPoints[0].talkingPoint, 'Saved edited guidance')
    assert.equal(storage.getItem('creator-brief.current'), raw)
  })
})
test('English and Chinese hooks combine required Selling Points and description context without invented claims', async () => {
  const fixtures = [
    {
      context: { ...product, name: 'Everyday Running Shoes', keywords: 'Lightweight design, Everyday use, Commuting and casual walks', description: 'Lightweight running shoes designed for daily use, suitable for commuting and casual walks.' },
      points: ['Lightweight design', 'Everyday use', 'Commuting and casual walks'],
      contextThemes: ['Lightweight running shoes', 'daily use', 'commuting and casual walks'],
    },
    {
      context: { ...product, name: '日常跑鞋', keywords: '轻便设计，日常穿着，通勤和休闲散步', description: '轻便跑鞋，适合日常穿着、通勤和休闲散步。' },
      points: ['轻便设计', '日常穿着', '通勤和休闲散步'],
      contextThemes: ['轻便跑鞋', '日常穿着', '通勤和休闲散步'],
    },
  ]
  for (const { context, points, contextThemes } of fixtures) {
    const output = await mockService.generate({ product: context })
    const hooks = output.hooks.map(item => item.text).join(' ')
    const pairs = output.talkingPoints.map(item => item.talkingPoint).join(' ')
    assert.deepEqual(output.talkingPoints.map(item => item.sellingPoint), points)
    for (const point of points) assert.ok(pairs.includes(point), pairs)
    assert.ok(output.hooks.every(hook => !hook.text.includes(context.name)))
    assert.match(output.hooks[0].text, /[?？]/u)
    assert.match(output.hooks[2].text, /^POV[:：]/u)
    assert.doesNotMatch(hooks, /Product context:|Context:|产品背景：|Meet |近距离观察/iu)
    for (const theme of contextThemes) assert.ok(pairs.includes(theme), pairs)
    assert.doesNotMatch(JSON.stringify(output), /waterproof|cushioning|performance improvement|防水|缓震|提升性能/iu)
    assert.deepEqual(output, await mockService.generate({ product: context }))
  }
})
test('one or two supplied Selling Points yield three presentation angles around only those points', async () => {
  for (const points of [['Lightweight design'], ['Lightweight design', 'Daily use']]) {
    const output = await mockService.generate({ product: { ...product, keywords: points.join(', ') } })
    assert.equal(output.talkingPoints.length, 3)
    assert.ok(output.talkingPoints.every(pair => points.includes(pair.sellingPoint) && pair.talkingPoint.includes(pair.sellingPoint)))
    assert.equal(new Set(output.talkingPoints.map(pair => pair.talkingPoint)).size, 3)
  }
  const negative = await mockService.generate({
    product: { ...product, description: 'These shoes are not suitable for swimming.', keywords: 'Daily use' },
  })
  assert.ok(negative.talkingPoints.every(item => !item.talkingPoint.includes('swimming') || item.talkingPoint.includes('not suitable for swimming')))
})

test('optional product facts supplement description context for corresponding user Selling Points', async () => {
  const response = await mockService.generate({ product: {
    ...product, keywords: 'Price, Color, Size', price: '¥399', color: 'Navy', size: 'EU 42',
  } })
  assert.match(response.talkingPoints[0].talkingPoint, /¥399/)
  assert.match(response.talkingPoints[1].talkingPoint, /Navy/)
  assert.match(response.talkingPoints[2].talkingPoint, /EU 42/)
  assert.deepEqual(response.talkingPoints.map(pair => pair.sellingPoint), ['Price', 'Color', 'Size'])
})

test('blank saved image IDs enter recovery without overwriting the snapshot on repeated restoration', () => {
  for (const id of ['', '   ', '\t\n']) withStorage(storage => {
    const brief = structuredClone(initialBrief)
    brief.product.image = { id, name: 'product.png', type: 'image/png' }
    const raw = JSON.stringify({ brief, screen: 'preview' })
    storage.setItem('creator-brief.current', raw)
    for (let refresh = 0; refresh < 2; refresh++) {
      assert.equal(readCurrentBrief().blocked, true)
      assert.equal(storage.getItem('creator-brief.current'), raw)
    }
  })
})
test('valid image IDs are preserved exactly, without normalization or replacement', () => {
  for (const id of ['image-123', ' legacy-image-id ']) withStorage(storage => {
    const brief = structuredClone(initialBrief)
    brief.product.image = { id, name: 'product.png', type: 'image/png' }
    storage.setItem('creator-brief.current', JSON.stringify({ brief, screen: 'input' }))
    const restored = readCurrentBrief()
    assert.equal(restored.blocked, false)
    assert.deepEqual(restored.brief.product.image, brief.product.image)
  })
})

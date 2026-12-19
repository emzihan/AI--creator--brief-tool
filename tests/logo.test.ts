import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialBrief, type BriefDraft } from '../src/features/brief/model.ts'
import { parseBriefSnapshot } from '../src/features/brief/storage.ts'
import { imageAssetIds, validLogoReference } from '../src/features/brief/assets.ts'
import { buildBriefLayout, BriefOverflowError } from '../src/features/pdf/layout.ts'
const measure = (text: string, font: { size: number }) => [...text].length * font.size * .52
const draft: BriefDraft = { source: '', suggestions: [], hooks: [1, 2, 3].map(i => ({ id: 'h' + i, text: 'A natural opening for daily routines.' })), talkingPoints: [1, 2, 3].map(i => ({ id: 'p' + i, sellingPoint: 'Supplied feature', talkingPoint: 'Show this supplied detail close up.' })) }
const product = { ...initialBrief.product, name: 'Daily Product', description: 'A reusable product for daily routines.' }
test('optional logo references restore safely and invalid data enters recovery without rewriting snapshots', () => {
  for (const type of ['image/png', 'image/jpeg', 'image/webp']) {
    const logo = { id: 'logo-id', name: 'Logo', type }
    const raw = JSON.stringify({ brief: { ...initialBrief, logo }, screen: 'input' })
    assert.equal(validLogoReference(logo), true); assert.deepEqual(parseBriefSnapshot(raw).brief.logo, logo)
  }
  for (const change of [{ id: '' }, { id: '  ' }, { name: '' }, { type: 'image/svg+xml' }, { type: 2 }]) {
    const raw = JSON.stringify({ brief: { ...initialBrief, logo: { id: 'logo-id', name: 'Logo', type: 'image/png', ...change } }, screen: 'input' })
    assert.equal(parseBriefSnapshot(raw).blocked, true)
    assert.equal(JSON.parse(raw).brief.logo.id, change.id ?? 'logo-id')
  }
  assert.equal(parseBriefSnapshot(JSON.stringify({ brief: initialBrief, screen: 'input' })).brief.logo, undefined)
  assert.equal(parseBriefSnapshot(JSON.stringify({ brief: { ...initialBrief, logo: null }, screen: 'input' })).blocked, false)
  assert.deepEqual(imageAssetIds({ ...initialBrief, product: { ...product, image: { id: 'shared', name: 'Product', type: 'image/png' } }, logo: { id: 'shared', name: 'Logo', type: 'image/png' } }), ['shared'])
})
test('all footer combinations preserve logo proportions, wrapping, bounds, gaps and full-width hashtags without a logo', () => {
  for (const hashtags of ['', '#DailyProduct', '#EverydayUse #Reusable #ProductDetails #DailyRoutine #CreatorBrief #SavedHashtags #LongHashtagList']) {
    for (const [width, height] of [[400, 100], [200, 200], [100, 400], [1000, 80]]) {
      const logo = { width, height, transparent: true, crop: { x: 0, y: 0, width, height } }
      const layout = buildBriefLayout(measure, { ...product, hashtags }, draft, undefined, [], undefined, logo)
      const brand = layout.elements.find(e => e.kind === 'logo')!
      assert.ok(Math.abs(brand.width / brand.height - width / height) < .001)
      assert.ok(Math.abs(brand.x + brand.width - 516) < .001); assert.ok(brand.y + brand.height <= 936)
      assert.ok(brand.width <= 492 * .22 + .001); assert.ok(brand.height <= Math.max(44, layout.bodySize / .92 * 3) + 1)
      for (const text of layout.elements.filter(e => e.kind === 'text')) assert.ok(brand.x >= text.x + text.width + 1 || brand.y >= text.y + text.height || brand.y + brand.height <= text.y)
      const bar = layout.elements.find(e => e.kind === 'shape' && e.role === 'hashtag-background')
      assert.equal(!!bar, !!hashtags)
      if (bar) assert.ok(brand.x - (bar.x + bar.width) >= 11.99)
      assert.ok(layout.usedHeight <= 960)
    }
    const noLogo = buildBriefLayout(measure, { ...product, hashtags }, draft)
    assert.equal(noLogo.elements.some(e => e.kind === 'logo'), false)
    const bar = noLogo.elements.find(e => e.kind === 'shape' && e.role === 'hashtag-background')
    assert.equal(!!bar, !!hashtags); if (bar) assert.ok(Math.abs(bar.x + bar.width - 516) < .001)
  }
  assert.throws(() => buildBriefLayout(measure, { ...product, hashtags: '#LongSavedTag '.repeat(800) }, draft, undefined, [], undefined, { width: 300, height: 100, transparent: true, crop: { x: 0, y: 0, width: 300, height: 100 } }), BriefOverflowError)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatPdfPrice } from '../src/features/pdf/price.ts'
import { buildBriefLayout } from '../src/features/pdf/layout.ts'
import { initialBrief, type BriefDraft } from '../src/features/brief/model.ts'
import { parseBriefSnapshot } from '../src/features/brief/storage.ts'
import { generationSource, parseBriefRequest, parseRegenerateRequest, productContext } from '../shared/aiContracts.ts'
import { product, regenerationRequest } from './fixtures.ts'
import { mockService } from '../server/mockService.ts'

const measure = (value: string, font: { size: number }) => value.length * font.size * .5
const draft: BriefDraft = { source: '', hooks: ['One pair, a day of plans.', 'What’s your everyday pair?', 'POV: heading out.'].map((text, i) => ({ id: 'h' + i, text })), talkingPoints: [1, 2, 3].map(i => ({ id: 'p' + i, sellingPoint: 'Mesh upper', talkingPoint: 'Show the supplied mesh construction in close-up.' })), suggestions: [] }

test('PDF prices format only plain numbers and unambiguous ranges without changing saved values', () => {
  for (const [value, expected] of [
    ['', ''], ['  ', ''], ['45', '$45'], ['45.50', '$45.50'], ['.99', '$.99'],
    ['45-60', '$45-$60'], ['45.50 – 60.75', '$45.50 – $60.75'], ['45 to 60', '$45 to $60'],
    ['$45', '$45'], ['€45.50', '€45.50'], ['¥399', '¥399'], ['USD 45', 'USD 45'], ['45 CAD', '45 CAD'],
    ['$45–60', '$45–60'], ['1,299.00', '$1,299.00'], ['1,299–2,500.50', '$1,299–$2,500.50'], ['45,50', '45,50'], ['From 45', 'From 45'],
  ]) assert.equal(formatPdfPrice(value), expected)
  const saved = { ...initialBrief.product, name: 'Runner', description: 'Mesh running shoes.', price: '45' }
  const layout = buildBriefLayout(measure, saved, draft)
  assert.ok(layout.elements.some(e => e.kind === 'text' && e.role === 'attribute-value' && e.run.lines.includes('$45')))
  assert.equal(saved.price, '45')
})

test('Must Mention is retained only as inert legacy data through restore and request normalization', async () => {
  const legacy = { ...structuredClone(initialBrief), product: { ...initialBrief.product, ...product, mustMention: 'LEGACY DO NOT DISPLAY OR USE' }, draft }
  const raw = JSON.stringify({ brief: legacy, screen: 'editor' })
  const restored = parseBriefSnapshot(raw)
  assert.equal(restored.blocked, false); assert.equal(restored.brief.product.mustMention, legacy.product.mustMention)
  assert.equal(JSON.stringify(JSON.parse(raw)), raw)
  const modern = structuredClone(legacy) as typeof initialBrief; delete modern.product.mustMention
  assert.deepEqual(buildBriefLayout(measure, legacy.product, draft), buildBriefLayout(measure, modern.product, draft))
  assert.equal(generationSource(legacy.product), generationSource(modern.product))
  assert.ok(!('mustMention' in productContext(legacy.product)))
  const parsed = parseBriefRequest({ product: { ...product, mustMention: legacy.product.mustMention } })
  assert.ok(!('mustMention' in parsed.product))
  assert.deepEqual(await mockService.generate(parsed), await mockService.generate({ product }))
  const request = await regenerationRequest()
  const restoredRequest = parseRegenerateRequest({ ...request, product: { ...request.product, mustMention: legacy.product.mustMention } })
  assert.ok(!('mustMention' in restoredRequest.product))
  assert.deepEqual(await mockService.regenerate(restoredRequest), await mockService.regenerate(request))
  assert.equal(parseBriefSnapshot(JSON.stringify({ brief: modern, screen: 'editor' })).blocked, false)
  assert.equal(parseBriefSnapshot(JSON.stringify({ brief: { ...legacy, product: { ...legacy.product, mustMention: 123 } }, screen: 'editor' })).blocked, true)
})

test('balanced headers use equal copy/image areas and the connected Hashtag Bar shares subtitle typography', () => {
  const saved = { ...initialBrief.product, brandName: 'STRIDE', name: 'Everyday Runner', description: 'A lightweight everyday shoe with a mesh upper.', price: '45', color: 'Red', size: '43', hashtags: '#DailyRunner #MeshUpper' }
  for (const [w, h] of [[600, 250], [250, 600], [400, 400]]) for (const transparent of [false, true]) {
    const layout = buildBriefLayout(measure, saved, draft, { width: w, height: h, transparent, crop: { x: 0, y: 0, width: w, height: h } })
    const description = layout.elements.find(e => e.kind === 'text' && e.role === 'description')!
    const image = layout.elements.find(e => e.kind === 'image')!
    assert.equal(description.width, 239); assert.ok(image.width <= 239 + .01)
    assert.ok(Math.abs(image.width / image.height - w / h) < .001)
    const header = layout.elements.filter(e => e.kind === 'text' && ['description', 'attribute-label', 'attribute-value'].includes(e.role))
    const top = Math.min(...header.map(e => e.y)), bottom = Math.max(...header.map(e => e.y + e.height))
    assert.ok(Math.abs((top + bottom) / 2 - image.y - image.height / 2) <= 33)
    for (const text of header) assert.ok(image.x >= text.x + text.width - .01)
    const headings = layout.elements.filter(e => e.kind === 'text' && e.role === 'section-heading')
    assert.ok(headings.every(e => e.kind === 'text' && e.run.font.size === 14 && e.x === 50))
    const tag = layout.elements.find(e => e.kind === 'text' && e.role === 'hashtag-heading')!
    assert.ok(tag.kind === 'text' && tag.run.font.size === 14); assert.equal(tag.x, 34)
    const bar = layout.elements.find(e => e.kind === 'shape' && e.role === 'hashtag-background')!
    const label = layout.elements.find(e => e.kind === 'shape' && e.role === 'hashtag-label')!
    for (const block of layout.elements.filter(e => e.kind === 'gradient')) { assert.equal(label.x, block.x); assert.equal(bar.x + bar.width, block.x + block.width) }
  }
  const missing = buildBriefLayout(measure, saved, draft)
  assert.equal(missing.elements.find(e => e.kind === 'text' && e.role === 'description')!.width, 492)
})

test('copy height alone controls the header for every aspect ratio, transparency and wrapped attribute combination', () => {
  for (const description of ['Mesh shoes.', 'A lightweight everyday running shoe with a mesh upper, made for commuting and casual walks. '.repeat(3)]) {
    for (const attributes of [{ price: '', color: '', size: '' }, { price: '45', color: 'Red and warm ivory with contrasting trim', size: 'EU 43; additional supplied sizing guidance for a comfortable fit' }]) {
      let firstTop: number | undefined
      for (const [width, height] of [[800, 200], [200, 800], [400, 400]]) for (const transparent of [true, false]) {
        const product = { ...initialBrief.product, name: 'Everyday Runner', description, ...attributes }
        const layout = buildBriefLayout(measure, product, draft, { width, height, transparent, crop: { x: 0, y: 0, width, height } })
        const copy = layout.elements.filter(e => e.kind === 'text' && ['description', 'attribute-label', 'attribute-value'].includes(e.role))
        const top = Math.min(...copy.map(e => e.y)), bottom = Math.max(...copy.map(e => e.y + e.height))
        const image = layout.elements.find(e => e.kind === 'image')!
        if (!transparent) {
          assert.ok(image.height <= bottom - top + .001)
          assert.ok(image.y >= top - .001 && image.y + image.height <= bottom + .001)
          assert.ok(Math.abs(image.y + image.height / 2 - (top + bottom) / 2) < .001)
        } else {
          const heading = layout.elements.find(e => e.kind === 'text' && e.role === 'section-heading')!
          assert.ok(image.y >= top - .001 && image.y + image.height <= heading.y + heading.height + .001)
          const firstHook = layout.elements.find(e => e.kind === 'text' && e.role === 'hook')!
          assert.ok(image.y + image.height < firstHook.y)
        }
        assert.ok(Math.abs(image.width / image.height - width / height) < .001)
        const hooks = layout.elements.find(e => e.kind === 'gradient' && e.variant === 'hooks')!
        assert.ok(Math.abs(hooks.y - bottom - layout.spacing) < .001)
        if (firstTop === undefined) firstTop = hooks.y
        else assert.equal(hooks.y, firstTop, 'image shape must not move the first block')
        assert.equal(layout.overlap, transparent && image.y + image.height > hooks.y)
      }
    }
  }
})

test('connected Hashtag Bar shares subtitle scale, has no surrounding label inset and preserves wrapped content', () => {
  for (const hashtags of ['#DailyRunner', '#DailyRunner #MeshUpper #EverydayUse #DailyCommute #CasualWalks #ProductDetails #LongerList #SavedHashtags']) {
    const product = { ...initialBrief.product, name: 'Runner', description: 'A mesh shoe for daily use.', hashtags }
    const layout = buildBriefLayout(measure, product, draft)
    const heading = layout.elements.find(e => e.kind === 'text' && e.role === 'section-heading')!
    const label = layout.elements.find(e => e.kind === 'text' && e.role === 'hashtag-heading')!
    assert.ok(heading.kind === 'text' && label.kind === 'text')
    assert.deepEqual(label.run.font, heading.run.font); assert.equal(label.height, heading.height)
    const dark = layout.elements.find(e => e.kind === 'shape' && e.role === 'hashtag-label')!
    const light = layout.elements.find(e => e.kind === 'shape' && e.role === 'hashtag-background')!
    const content = layout.elements.find(e => e.kind === 'text' && e.role === 'hashtags')!
    assert.ok(content.kind === 'text')
    assert.equal(dark.x, 24); assert.equal(light.x + light.width, 516)
    assert.ok(light.x < dark.x + dark.width, 'segments connect with no gap')
    assert.equal(label.x - dark.x, dark.x + dark.width - label.x - label.width)
    assert.ok(Math.abs(dark.y + dark.height / 2 - light.y - light.height / 2) < .001)
    assert.equal(content.run.lines.join(' '), hashtags)
    if (content.run.lines.length === 1) { assert.equal(dark.height, light.height); assert.equal(dark.y, light.y) }
    else { assert.ok(light.height > dark.height); assert.ok(light.x >= dark.x + dark.width / 2, 'no light inset around label') }
  }
  const empty = buildBriefLayout(measure, { ...initialBrief.product, name: 'Runner', description: 'Mesh shoes.', hashtags: '  ' }, draft)
  assert.ok(!empty.elements.some(e => e.kind === 'shape' && e.role?.startsWith('hashtag-')))
})

test('transparent images enlarge into safe Hook background while wide subjects fall back without shifting content', () => {
  const product = { ...initialBrief.product, name: 'Daily product', description: 'A compact product for daily routines.', price: '25', color: 'Ivory', size: '50 ml' }
  const geometry = { width: 200, height: 600, transparent: false, crop: { x: 0, y: 0, width: 200, height: 600 } }
  const opaque = buildBriefLayout(measure, product, draft, geometry)
  const transparent = buildBriefLayout(measure, product, draft, { ...geometry, transparent: true })
  const image = (layout: typeof opaque) => layout.elements.find(e => e.kind === 'image')!
  const hooks = (layout: typeof opaque) => layout.elements.find(e => e.kind === 'gradient' && e.variant === 'hooks')!
  assert.ok(image(transparent).height > image(opaque).height)
  assert.equal(transparent.overlap, true); assert.equal(opaque.overlap, false)
  assert.equal(hooks(transparent).y, hooks(opaque).y)
  const wide = buildBriefLayout(measure, product, draft, { ...geometry, width: 10000, height: 100, transparent: true })
  assert.equal(wide.overlap, false); assert.equal(hooks(wide).y, hooks(opaque).y)
  assert.ok(image(wide).width <= 239)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialBrief, type BriefDraft } from '../src/features/brief/model.ts'
import { BriefOverflowError, buildBriefLayout, semanticIcon } from '../src/features/pdf/layout.ts'
import { analyzeAlpha, containedImage } from '../src/features/pdf/productImage.ts'
import { contrast, extractProductPalette, type RGB } from '../src/features/pdf/palette.ts'
import { generationSource, parseBriefRequest } from '../shared/aiContracts.ts'
import { parseBriefSnapshot } from '../src/features/brief/storage.ts'
import { product as context } from './fixtures.ts'

const measure = (text: string, font: { size: number }) => [...text].reduce((sum, char) => sum + font.size * (/\p{Script=Han}/u.test(char) ? 1 : .52), 0)
const product = { ...initialBrief.product, name: 'Everyday Bottle', description: 'A reusable bottle for daily carry.', keywords: 'Reusable' }
const draft: BriefDraft = { source: '', hooks: [1, 2, 3].map(id => ({ id: 'h' + id, text: ['A simple daily carry?', 'What fits your routine?', 'POV: packing your bag.'][id - 1] })), talkingPoints: [1, 2, 3].map(id => ({ id: 'p' + id, sellingPoint: 'Reusable design', talkingPoint: 'Show the supplied feature in your daily routine.' })), suggestions: [] }
const rgb = (hex: string) => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)) as RGB
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width - .01 && b.x < a.x + a.width - .01 && a.y < b.y + b.height - .01 && b.y < a.y + a.height - .01

test('deterministic palette ignores white/neutral backgrounds and keeps foreground contrast', () => {
  const pixels = [...Array(100).fill([255, 255, 255, 255]), ...Array(25).fill([80, 65, 180, 255]), ...Array(12).fill([60, 170, 130, 255])].flat()
  const palette = extractProductPalette(pixels)
  assert.deepEqual(extractProductPalette(pixels), palette); assert.equal(palette.fallback, false)
  for (const bg of [...palette.gradient, palette.surface, palette.secondarySurface, palette.referenceSurface, '#FFFFFF']) assert.ok(contrast(rgb(palette.emphasis), rgb(bg)) >= 4.5)
  for (const bg of palette.gradient) assert.ok(contrast(rgb(palette.foreground), rgb(bg)) >= 4.5)
  assert.equal(extractProductPalette(Array(16).fill([230, 230, 230, 255]).flat()).fallback, false)
  assert.equal(extractProductPalette([]).fallback, true)
})
test('alpha-only preparation removes safe transparent padding, preserves opaque white pixels and aspect ratio', () => {
  const pixels = new Uint8ClampedArray(100 * 100 * 4)
  for (let y = 30; y < 70; y++) for (let x = 10; x < 90; x++) pixels.set([255, 255, 255, 255], (y * 100 + x) * 4)
  const analysis = analyzeAlpha(pixels, 100, 100)
  assert.equal(analysis.transparent, true); assert.deepEqual(analysis.crop, { x: 8, y: 28, width: 84, height: 44 })
  const opaque = analyzeAlpha(Array(100).fill([255, 255, 255, 255]).flat(), 10, 10)
  assert.equal(opaque.transparent, false); assert.equal(opaque.crop.width, 10)
  assert.throws(() => analyzeAlpha(new Uint8ClampedArray(16), 2, 2))
  const fitted = containedImage({ width: 400, height: 100, transparent: false, crop: { x: 0, y: 0, width: 400, height: 100 } }, { x: 0, y: 0, width: 200, height: 200 })
  assert.equal(fitted.width / fitted.height, 4); assert.equal(fitted.y, 75)
})
test('9:16 layout retains all content and keeps landscape/portrait/transparent images away from text', () => {
  for (const transparent of [true, false]) for (const [width, height] of [[600, 150], [150, 600], [200, 200]]) {
    const layout = buildBriefLayout(measure, product, draft, { width, height, transparent, crop: { x: 0, y: 0, width, height } })
    assert.equal(layout.page.width / layout.page.height, 9 / 16); assert.ok(layout.usedHeight <= layout.page.height)
    const image = layout.elements.find(element => element.kind === 'image')!
    assert.ok(Math.abs(image.width / image.height - width / height) < .001)
    for (const text of layout.elements.filter(element => element.kind === 'text')) { assert.equal(overlaps(image, text), false); assert.ok(text.y + text.height <= layout.page.height - layout.page.margin + .01) }
  }
  const noImage = buildBriefLayout(measure, product, draft)
  assert.equal(noImage.imageState, 'none'); assert.equal(noImage.elements.some(element => element.kind === 'image'), false)
  assert.equal(noImage.elements.filter(element => element.kind === 'text' && element.role === 'hook').length, 3)
  assert.equal(noImage.elements.filter(element => element.kind === 'text' && element.role === 'talking-point').length, 3)
  assert.equal(noImage.elements.filter(element => element.kind === 'gradient').length, 2)
})
test('long titles and reference counts wrap without data loss; excessive content produces bounded overflow', () => {
  for (const count of [0, 1, 2, 3, 4, 6]) {
    const layout = buildBriefLayout(measure, { ...product, name: 'Daily Carry Bottle with a Reusable Design and a Long Supplied Product Name', brandName: 'Example Brand' }, draft, undefined,
      Array.from({ length: count }, (_, index) => ({ title: 'Reference Video ' + (index + 1), description: '', url: 'https://www.tiktok.com/@example/video/' + index })))
    assert.equal(layout.elements.filter(element => element.kind === 'link').length, count)
    assert.ok(layout.elements.some(element => element.kind === 'text' && element.role === 'brand-title'))
    for (const element of layout.elements) { assert.ok(element.x >= 0); assert.ok(element.x + element.width <= layout.page.width + .01); assert.ok(element.y + element.height <= layout.page.height - 23.9) }
  }
  assert.throws(() => buildBriefLayout(measure, { ...product, description: 'Long saved content. '.repeat(600) }, draft), BriefOverflowError)
  assert.throws(() => buildBriefLayout(measure, { ...product, mustMention: 'Required words '.repeat(600), hashtags: '#verylong '.repeat(300) }, draft), BriefOverflowError)
  assert.equal(semanticIcon('Lightweight design'), 'feather'); assert.equal(semanticIcon('Not waterproof'), undefined); assert.equal(semanticIcon('ACE Technical Name'), undefined)
})
test('long saved descriptions, hooks, talking points and requirements are retained or explicitly rejected', () => {
  const longDraft: BriefDraft = { ...draft,
    hooks: draft.hooks.map(hook => ({ ...hook, text: hook.text + ' Show how the supplied item fits a usual daily routine, without adding unsupported claims.' })),
    talkingPoints: draft.talkingPoints.map(point => ({ ...point, talkingPoint: point.talkingPoint + ' Film the supplied detail close up and explain it using the saved product description.' })) }
  const expanded = { ...product, description: product.description.repeat(5), mustMention: 'Show the supplied feature and preserve its technical name.', hashtags: '#DailyCarry #CreatorBrief #Reusable' }
  const layout = buildBriefLayout(measure, expanded, longDraft)
  const text = layout.elements.filter(element => element.kind === 'text').map(element => element.run.lines.join(' ')).join(' ')
  for (const hook of longDraft.hooks) assert.ok(text.includes(hook.text))
  for (const point of longDraft.talkingPoints) assert.ok(text.includes(point.talkingPoint))
  assert.ok(!text.includes(expanded.mustMention)); assert.ok(text.includes(expanded.hashtags))
  assert.ok(layout.usedHeight <= 960); assert.ok(layout.bodySize >= 12.5)
  const withImage = buildBriefLayout(measure, { ...product, description: product.description.repeat(12) }, draft,
    { width: 600, height: 300, transparent: false, crop: { x: 0, y: 0, width: 600, height: 300 } })
  const image = withImage.elements.find(element => element.kind === 'image')!
  for (const element of withImage.elements.filter(element => element.kind === 'text')) assert.equal(overlaps(image, element), false)
  assert.ok(withImage.elements.some(element => element.kind === 'text' && element.role === 'description' && element.run.lines.join(' ').includes(product.description)))
  const excess = { ...longDraft, hooks: longDraft.hooks.map(hook => ({ ...hook, text: hook.text.repeat(30) })) }
  assert.throws(() => buildBriefLayout(measure, expanded, excess), BriefOverflowError)
})
test('optional Brand Name is validated, restored, passed to generation context and never invented', () => {
  const old = structuredClone(initialBrief) as unknown as { product: Record<string, unknown> }
  delete old.product.brandName
  const restored = parseBriefSnapshot(JSON.stringify({ brief: old, screen: 'input' }))
  assert.equal(restored.blocked, false); assert.equal(restored.brief.product.brandName, '')
  assert.equal(parseBriefRequest({ product: context }).product.brandName, undefined)
  assert.equal(parseBriefRequest({ product: { ...context, brandName: 'Example Brand' } }).product.brandName, 'Example Brand')
  assert.throws(() => parseBriefRequest({ product: { ...context, brandName: 123 } }))
  assert.equal(generationSource(context), generationSource({ ...context, brandName: '' }))
  assert.notEqual(generationSource(context), generationSource({ ...context, brandName: 'Example Brand' }))
})

test('refined header, modular blocks and compact requirements retain saved content without report labels', () => {
  const refined = { ...product, brandName: 'STRIDE', name: 'Everyday Runner', price: '$45', color: 'Red', size: '43', mustMention: 'Show the mesh upper.', hashtags: '#DailyRunner #MeshUpper' }
  const layout = buildBriefLayout(measure, refined, draft)
  const texts = layout.elements.filter(element => element.kind === 'text')
  const title = texts.filter(element => ['brand-title', 'product-title'].includes(element.role))
  assert.equal(new Set(title.map(element => element.y)).size, 1)
  assert.ok(title.every(element => element.run.font.size >= 26))
  assert.ok(!texts.some(element => ['info-label', 'format', 'hook-number', 'point-number'].includes(element.role)))
  assert.equal(texts.find(element => element.role === 'description')!.run.lines.join(' '), refined.description)
  const color = texts.find(element => element.role === 'attribute-label' && element.run.lines[0] === 'Color:')!
  const size = texts.find(element => element.role === 'attribute-label' && element.run.lines[0] === 'Size:')!
  assert.equal(color.y, size.y); assert.equal(color.run.font.weight, 700)
  assert.ok(texts.filter(element => element.role === 'attribute-value').every(element => element.run.font.weight === 400))
  const price = texts.find(element => element.role === 'attribute-label' && element.run.lines[0] === 'Price:')!
  assert.ok(price.y < color.y)
  const pills = texts.filter(element => element.role === 'section-heading')
  assert.equal(new Set(pills.map(element => element.x)).size, 1)
  assert.equal(new Set(pills.map(element => element.height)).size, 1)
  assert.ok(!texts.some(element => element.role === 'requirement'))
  assert.ok(!texts.some(element => element.run.lines.join(' ').includes(refined.mustMention)))
  assert.equal(texts.filter(element => element.role === 'hashtags').length, 1)
  assert.equal(buildBriefLayout(measure, product, draft).elements.filter(element => element.kind === 'text' && element.role === 'hashtags').length, 0)
  assert.ok(layout.elements.filter(element => element.kind === 'icon').every(element => element.symbol !== 'play'))
  const unknown = { ...draft, talkingPoints: draft.talkingPoints.map(point => ({ ...point, sellingPoint: 'Supplied technical feature' })) }
  assert.equal(buildBriefLayout(measure, product, unknown).elements.filter(element => element.kind === 'icon' && element.symbol === 'check').length, 3)
})

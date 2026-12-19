import assert from 'node:assert/strict'
import { test } from 'node:test'
import { measureShootingTips } from '../src/features/pdf/shootingTipLayout.ts'
import { buildBriefLayout } from '../src/features/pdf/layout.ts'
import { initialBrief } from '../src/features/brief/model.ts'
const font = { family: 'sans' as const, size: 12.88, weight: 700 as const }
const measure = (value: string, f: { size: number }) => [...value].reduce((sum, c) => sum + f.size * (c === 'W' ? .95 : c === 'i' ? .22 : .52), 0)
const tips = (count: number, description = 'Film the detail up close.') => Array.from({ length: count }, (_, i) => ({ title: 'Reference Video ' + String(i + 1).padStart(2, '0'), description, url: 'https://example.com/' + i }))
test('card counts choose full width, equal columns, 2x2, and full-width odd final rows', () => {
  for (const [count, widths] of [[1, [1]], [2, [2]], [3, [3]], [4, [2, 2]], [5, [2, 2, 1]], [7, [2, 2, 2, 1]]] as const) {
    const layout = measureShootingTips(measure, tips(count), 460, font)
    assert.deepEqual(layout.rows.map(row => row.cards.length), widths)
    for (const row of layout.rows) {
      assert.equal(new Set(row.cards.map(c => c.width)).size, 1)
      assert.equal(row.height, Math.max(...row.cards.map(c => c.height)))
      assert.ok(Math.abs(row.cards.reduce((n, c) => n + c.width, 0) + (row.cards.length - 1) * 8 - 460) < .001)
    }
  }
})
test('measured wrapping falls back without changing fonts, preserves all text, and compacts video labels', () => {
  const compact = measureShootingTips(measure, tips(3), 460, font)
  assert.equal(compact.rows[0].cards[0].title!.lines.join(' '), 'Video 01')
  const source = tips(3, 'Show the product in a familiar setting, then move the camera closer to the supplied details. '.repeat(2))
  const fallback = measureShootingTips(measure, source, 460, font)
  assert.ok(fallback.columns < 3)
  for (const card of fallback.rows.flatMap(r => r.cards)) {
    assert.equal(card.detail!.font.size, font.size)
    assert.equal(card.detail!.lines.join(' ').replace(/\s/g, ''), card.ref.description.replace(/\s/g, ''))
  }
  assert.equal(measureShootingTips(measure, tips(2), 130, font).columns, 1)
})
test('body typography shrinks 8 percent while title, section and hashtag type retain their configuration', () => {
  const product = { ...initialBrief.product, name: 'Lamp', description: 'A small desk lamp.', price: '$45', color: 'Blue', size: 'Small', hashtags: '#Studio' }
  const draft = { source: '', suggestions: [], hooks: [{ id: 'h', text: 'Look closer.' }], talkingPoints: [{ id: 'p', sellingPoint: 'Metal shade', talkingPoint: 'Show the shade in close-up.' }] }
  const layout = buildBriefLayout(measure, product, draft, undefined, tips(1))
  const text = layout.elements.filter(e => e.kind === 'text')
  for (const role of ['description', 'attribute-label', 'attribute-value', 'hook', 'talking-point']) assert.ok(text.filter(e => e.role === role).every(e => e.run.font.size === 17 * .92))
  assert.equal(text.find(e => e.role === 'selling-point')!.run.font.size, 16.56)
  assert.equal(text.find(e => e.role === 'reference-detail')!.run.font.size, 14 * .92)
  assert.equal(text.find(e => e.role === 'hashtags')!.run.font.size, 17)
  assert.equal(text.find(e => e.role === 'section-heading')!.run.font.size, 14)
  assert.equal(text.find(e => e.role === 'product-title')!.run.font.size, 52)
})

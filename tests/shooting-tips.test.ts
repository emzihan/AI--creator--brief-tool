import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialBrief } from '../src/features/brief/model.ts'
import { parseBriefSnapshot } from '../src/features/brief/storage.ts'
import { checkedShootingReferences, shootingTipCards, withShootingTips } from '../src/features/brief/shootingTips.ts'
import { hasMeaningfulDraft } from '../src/features/brief/navigation.ts'
import { assembleBrief } from '../src/features/brief/generation.ts'
import { generationSource, productContext } from '../shared/aiContracts.ts'
import { mockService } from '../server/mockService.ts'
import { product } from './fixtures.ts'
import { BriefOverflowError, buildBriefLayout } from '../src/features/pdf/layout.ts'

const cards = [
  { id: 'both', url: 'https://www.tiktok.com/@example/video/101', instruction: 'Slowly rotate the lamp to show the metal shade.' },
  { id: 'tip', url: '', instruction: 'Film the switch in close-up.' },
  { id: 'url', url: 'https://www.tiktok.com/@example/video/102', instruction: '' },
  { id: 'empty', url: '  ', instruction: '\n ' },
]
test('all three user-authored card scenarios survive storage; empty cards are ignored and URLs validated', () => {
  const input = withShootingTips({ ...initialBrief.product, ...product }, cards)
  assert.deepEqual(input.shootingTips, cards.slice(0, 3))
  assert.deepEqual(input.referenceUrls, [cards[0].url, cards[2].url])
  const restored = parseBriefSnapshot(JSON.stringify({ brief: { ...initialBrief, product: input }, screen: 'input' }))
  assert.equal(restored.blocked, false)
  assert.deepEqual(restored.brief.product.shootingTips, cards.slice(0, 3))
  const refs = checkedShootingReferences(restored.brief.product)
  assert.equal(refs[1].title, ''); assert.equal(refs[1].url, undefined)
  assert.equal(refs[0].description, cards[0].instruction)
  assert.throws(() => checkedShootingReferences(withShootingTips(input, [{ id: 'bad', url: 'not-a-url', instruction: 'Keep this instruction' }])), { name: 'ShootingTipValidationError' })
  assert.equal(hasMeaningfulDraft({ ...initialBrief, product: withShootingTips(initialBrief.product, [cards[1]]) }), true)
})
test('legacy URLs migrate without converting generated guidance into user-authored instructions', () => {
  const brief = structuredClone(initialBrief)
  brief.product.referenceUrls = [cards[0].url, '', cards[2].url]
  brief.draft = { source: 'legacy', hooks: [], talkingPoints: [], suggestions: [
    { id: 'old', title: 'Old title', description: 'Generated content must not become authored', url: 'https://example.com/video/3' },
    { id: 'mock', title: 'Mock Shooting Suggestion', description: 'Generated fallback must stay hidden' },
  ] }
  const raw = JSON.stringify({ brief, screen: 'editor' })
  const restored = parseBriefSnapshot(raw)
  assert.equal(restored.blocked, false)
  assert.deepEqual(shootingTipCards(restored.brief.product).map(c => c.url), [cards[0].url, cards[2].url, 'https://example.com/video/3'])
  assert.ok(shootingTipCards(restored.brief.product).every(c => c.instruction === ''))
  assert.deepEqual(restored.brief.draft, brief.draft)
  assert.deepEqual(shootingTipCards(withShootingTips(restored.brief.product, []), restored.brief.draft), [])
  const refreshed = parseBriefSnapshot(JSON.stringify({ brief: restored.brief, screen: 'editor' }))
  assert.deepEqual(refreshed.brief, restored.brief)
})
test('malformed card structures enter recovery rather than dropping stored content', () => {
  for (const invalid of [null, [{ ...cards[0], id: '' }], [cards[0], cards[0]], [{ ...cards[0], instruction: 42 }]]) {
    const raw = JSON.stringify({ brief: { ...initialBrief, product: { ...initialBrief.product, shootingTips: invalid } }, screen: 'input' })
    assert.equal(parseBriefSnapshot(raw).blocked, true)
    assert.equal(JSON.parse(raw).brief.product.shootingTips === null, invalid === null)
  }
})
test('generation and its source contract never contain authored instructions, links, or fallback suggestions', async () => {
  const input = withShootingTips({ ...initialBrief.product, ...product }, cards)
  assert.deepEqual(productContext(input), productContext(product))
  assert.equal(generationSource(input), generationSource(product))
  const response = await mockService.generate({ product: productContext(input) })
  const draft = assembleBrief(input, response, generationSource(input))
  assert.equal(draft.hooks.length, 3); assert.equal(draft.talkingPoints.length, 3)
  assert.deepEqual(draft.suggestions, [])
  assert.deepEqual(input.shootingTips, cards.slice(0, 3))
})
test('shared export layout measures all instructions, hides absent tips, retains links, and refuses excessive content', async () => {
  const input = withShootingTips({ ...initialBrief.product, ...product }, cards)
  const draft = assembleBrief(input, await mockService.generate({ product }), '')
  const measure = (value: string, font: { size: number }) => value.length * font.size * .52
  const layout = buildBriefLayout(measure, input, draft, undefined, checkedShootingReferences(input))
  const text = layout.elements.filter(e => e.kind === 'text').map(e => e.run.lines.join(' ')).join(' ')
  for (const card of cards.slice(0, 3)) if (card.instruction) assert.ok(text.includes(card.instruction))
  assert.ok(text.includes('Shooting Tips')); assert.ok(!text.includes('Reference Video 02'))
  assert.equal(layout.elements.filter(e => e.kind === 'link').length, 2)
  const links = layout.elements.filter(e => e.kind === 'link')
  for (const title of layout.elements.filter(e => e.kind === 'text' && e.role === 'reference-title')) {
    assert.ok(links.some(link => title.x >= link.x && title.y >= link.y && title.x + title.width <= link.x + link.width && title.y + title.height <= link.y + link.height))
  }
  const empty = buildBriefLayout(measure, input, draft, undefined, [])
  assert.equal(empty.elements.some(e => e.kind === 'text' && e.role === 'reference-heading'), false)
  const excessive = withShootingTips(input, [{ id: 'long', url: '', instruction: 'Film the supplied product in natural light. '.repeat(400) }])
  assert.throws(() => buildBriefLayout(measure, excessive, draft, undefined, checkedShootingReferences(excessive)), BriefOverflowError)
})

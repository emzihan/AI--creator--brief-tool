import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sellingPoints } from '../shared/aiContracts.ts'
import { mockService } from '../server/mockService.ts'
import { GENERATION_INSTRUCTIONS, HOOK_ANGLES } from '../server/generationGuidance.ts'
import { product, regenerationRequest } from './fixtures.ts'

test('hooks use short distinct pain-point, curiosity and POV openings across unrelated product categories', async () => {
  const cases = [
    { ...product, name: 'Daily Journal', description: 'A lightweight journal for daily writing and travel notes.', keywords: 'Lay-flat binding; Numbered pages' },
    { ...product, name: 'Ceramic Cup', description: 'A ceramic cup for everyday use at home.', keywords: 'Glazed surface; 300 ml capacity' },
    { ...product, name: '阅读台灯', description: '适合日常阅读和书写的小台灯。', keywords: '金属灯罩；简单开关' },
    { ...product, name: 'Storage Pouch', description: 'A small pouch for commuting and travel.', keywords: 'Lightweight design; Two pockets' },
  ]
  for (const context of cases) {
    const output = await mockService.generate({ product: context })
    assert.equal(output.hooks.length, 3)
    assert.equal(new Set(output.hooks.map(item => item.text)).size, 3)
    assert.match(output.hooks[0].text, /[?？]/u)
    assert.match(output.hooks[2].text, /^POV[:：]/u)
    for (const hook of output.hooks) {
      assert.ok(!hook.text.includes(context.name))
      assert.ok(hook.text.split(/\s+/u).length <= 14)
      assert.doesNotMatch(hook.text, /I tried|I used|my results|I love|changed my|Product context:|我用过|我的体验|效果提升/iu)
      assert.ok(!sellingPoints(context.keywords).some(point => hook.text.includes(point)))
    }
  }
})
test('technical names and specifications remain exact without invented mechanisms or performance', async () => {
  const name = 'HelixCore ZX-7 Technology Midsole'
  const output = await mockService.generate({ product: {
    ...product, name: 'Everyday Footwear', keywords: name + '; 21.5 mm profile; 1,200 mAh module',
    description: 'Everyday footwear for commuting and casual walks.',
  } })
  assert.equal(output.talkingPoints[0].sellingPoint, name)
  assert.ok(output.talkingPoints[0].talkingPoint.includes(name))
  assert.match(output.talkingPoints[0].talkingPoint, /brand|supporting information/iu)
  assert.ok(output.talkingPoints[1].talkingPoint.includes('21.5 mm'))
  assert.ok(output.talkingPoints[2].talkingPoint.includes('1,200 mAh'))
  assert.equal(sellingPoints('1,200 mAh module; 21.5 mm profile').length, 2)
  assert.doesNotMatch(JSON.stringify(output), /waterproof|shock absorption|energy return|certified|reduces fatigue|pain relief|health benefit|防水|缓震|回弹|认证|治疗/iu)
  const suppliedNumbers = new Set(['21.5', '1,200'])
  const generatedNumbers = JSON.stringify(output).match(/\d+(?:[.,]\d+)*/gu) ?? []
  // ZX-7's identifier is also supplied.
  assert.ok(generatedNumbers.every(value => suppliedNumbers.has(value) || value === '7'))
})
test('supporting explanations preserve decimal measurements and names without labeled context filler', async () => {
  const description = 'The VentGrid V2 panel has 3.5 mm openings that allow air to pass through.'
  const output = await mockService.generate({ product: {
    ...product, keywords: 'VentGrid V2 panel', description,
  } })
  assert.ok(output.talkingPoints.every(pair => pair.sellingPoint === 'VentGrid V2 panel'))
  assert.equal(new Set(output.talkingPoints.map(pair => pair.talkingPoint)).size, 3)
  for (const pair of output.talkingPoints) {
    assert.ok(pair.talkingPoint.includes(description))
    assert.doesNotMatch(pair.talkingPoint, /Product context:|Creator direction:|Introduce /iu)
  }
})
test('a technical name merely listed in the description still receives cautious guidance', async () => {
  const output = await mockService.generate({ product: {
    ...product, keywords: 'HelixCore ZX-7', description: 'Everyday footwear with HelixCore ZX-7 for casual walks.',
  } })
  assert.ok(output.talkingPoints.every(pair => /brand|supporting information/iu.test(pair.talkingPoint)))
})
test('metadata and sparse points still yield three different creator angles', async () => {
  for (const point of ['Color', 'Price', 'Size', 'UnknownCoat Q8', 'Everyday use']) {
    const output = await mockService.generate({ product: {
      ...product, keywords: point, color: 'Navy', price: '¥399', size: 'EU 42',
    } })
    assert.equal(new Set(output.talkingPoints.map(pair => pair.talkingPoint)).size, 3)
    assert.ok(output.talkingPoints.every(pair => pair.sellingPoint === point))
  }
})
test('regenerated hooks keep the selected creative role and regenerated pairs keep supplied feature names', async () => {
  for (const type of ['hook', 'pair'] as const) {
    const request = await regenerationRequest(type)
    const result = await mockService.regenerate(request)
    if (result.type === 'hook') assert.match(result.replacement.text, /[?？]/u)
    else assert.equal(result.replacement.sellingPoint, 'Metal shade')
  }
})
test('negated use cases do not become lifestyle recommendations', async () => {
  const output = await mockService.generate({ product: {
    ...product, keywords: 'Small size', description: 'A small item that is not intended for commuting.',
  } })
  assert.doesNotMatch(output.hooks[2].text, /commut/iu)
})
test('future LLM instructions specify creative roles, evidence, exact names and safe regeneration', () => {
  assert.deepEqual(HOOK_ANGLES, ['pain point', 'curiosity', 'lifestyle/POV'])
  assert.match(GENERATION_INSTRUCTIONS, /exactly 3 distinct Hooks and 3 Selling Point/u)
  assert.match(GENERATION_INSTRUCTIONS, /first 1–3 seconds/u)
  assert.match(GENERATION_INSTRUCTIONS, /technical\s+names and specifications exactly/u)
  assert.match(GENERATION_INSTRUCTIONS, /latest committed version/u)
  assert.match(GENERATION_INSTRUCTIONS, /personal testimonial/u)
})

test('a shortened title retains the complete supplied technical name and specifications in the Talking Point', async () => {
  const point = 'OptiGrid ZX-14 Composite Surface with user-specified 21.5 mm spacing and 1,200 indexed positions across the full panel'
  const output = await mockService.generate({ product: { ...product, keywords: point, description: 'A panel for use on a desk.' } })
  assert.ok(output.talkingPoints.every(pair => pair.talkingPoint.includes(point)))
  assert.ok(output.talkingPoints.every(pair => pair.sellingPoint.length <= 100))
})

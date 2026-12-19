import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialBrief } from '../src/features/brief/model.ts'
import { briefStatus, deleteBrief, duplicateBrief, loadWorkspace, newBrief, parseWorkspace, saveBrief, sortedBriefs, workspaceKey } from '../src/features/brief/workspace.ts'

const values = new Map<string, string>()
let fail = false
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { if (fail) throw new Error('Quota exceeded'); values.set(key, value) } }, configurable: true })
Object.defineProperty(navigator, 'locks', { value: { request: async (_: string, work: () => unknown) => work() }, configurable: true })
function reset() { values.clear(); fail = false }
function populated() { const record = newBrief(); record.brief.product.name = 'Product'; record.brief.product.description = 'A supplied product'; record.brief.product.keywords = 'Feature'; return record }

test('Shooting Tips migration and preview-only normalization never count as content edits', async () => {
  reset(); await loadWorkspace()
  const rawRecord = populated()
  rawRecord.brief.product.referenceUrls = ['https://example.com/video/1']
  const first = (await saveBrief(rawRecord, undefined)).briefs[0]
  assert.equal(first.brief.product.shootingTips?.[0].url, 'https://example.com/video/1')
  const repeat = (await saveBrief({ ...first, brief: rawRecord.brief }, first.revision)).briefs[0]
  assert.equal(repeat.modifiedAt, first.modifiedAt)
  assert.equal(repeat.revision, first.revision)
  assert.deepEqual(repeat.brief, first.brief)
})

test('legacy migration preserves content, stage, fields and image; repeated opens are idempotent', async () => {
  reset(); const brief = structuredClone(initialBrief)
  brief.product.name = 'Legacy'; brief.product.image = { id: 'original-image', name: 'a.png', type: 'image/png' }
  const raw = JSON.stringify({ brief: { ...brief, version: 2, product: { ...brief.product, price: undefined, color: undefined, size: undefined, variants: 'Navy / Medium' } }, screen: 'preview' })
  values.set('creator-brief.current', raw)
  const first = await loadWorkspace(), second = await loadWorkspace()
  assert.deepEqual(first, second); assert.equal(first.briefs.length, 1)
  assert.equal(first.briefs[0].brief.product.image?.id, 'original-image')
  assert.equal(first.briefs[0].brief.product.variants, 'Navy / Medium')
  assert.equal(first.briefs[0].brief.product.price, '')
  assert.equal(values.get('creator-brief.current'), raw)
  assert.equal(first.briefs[0].stage, 'input')
})
test('failed migration retries without deleting legacy data or duplicating records', async () => {
  reset(); const record = populated(); const raw = JSON.stringify({ brief: record.brief, screen: 'input' }); values.set('creator-brief.current', raw)
  fail = true; await assert.rejects(loadWorkspace); assert.equal(values.get('creator-brief.current'), raw); assert.equal(values.has(workspaceKey), false)
  fail = false; assert.equal((await loadWorkspace()).briefs.length, 1); assert.equal((await loadWorkspace()).briefs.length, 1)
})
test('invalid legacy and invalid workspace are preserved and block unsafe overwrite', async () => {
  reset(); values.set('creator-brief.current', '{broken'); await assert.rejects(loadWorkspace); assert.equal(values.get('creator-brief.current'), '{broken'); assert.equal(values.has(workspaceKey), false)
  values.set(workspaceKey, '{broken workspace'); await assert.rejects(loadWorkspace); assert.equal(values.get(workspaceKey), '{broken workspace')
})
test('empty forms are not records; records save independently and only content changes modify timestamps', async () => {
  reset(); await loadWorkspace(); const blank = newBrief(); assert.equal((await saveBrief(blank, undefined)).briefs.length, 0)
  const a = populated(); let saved = await saveBrief(a, undefined); const first = saved.briefs[0]
  saved = await saveBrief({ ...first, stage: 'preview' }, first.revision); assert.equal(saved.briefs[0].modifiedAt, first.modifiedAt)
  const b = populated(); b.brief.product.name = 'Second'; saved = await saveBrief(b, undefined)
  assert.equal(saved.briefs.length, 2); assert.equal(saved.briefs.find(item => item.id === a.id)?.brief.product.name, 'Product')
  await assert.rejects(saveBrief({ ...first, brief: { ...first.brief, product: { ...first.brief.product, name: 'Conflict' } } }, 'stale-revision'))
  assert.equal((await loadWorkspace()).briefs.find(item => item.id === a.id)?.brief.product.name, 'Product')
})
test('duplicate names are distinct from product names; shared image references and saved content remain independent', async () => {
  reset(); await loadWorkspace(); const a = populated(); a.brief.product.image = { id: 'shared', name: 'a.png', type: 'image/png' }
  await saveBrief(a, undefined); const first = await duplicateBrief(a.id), second = await duplicateBrief(a.id)
  assert.equal(first.record.displayName, 'Product (Copy)'); assert.equal(second.record.displayName, 'Product (Copy) 2')
  assert.equal(first.record.brief.product.name, 'Product'); assert.equal(first.record.brief.product.image?.id, 'shared')
  first.record.brief.product.name = 'Changed copy'; await saveBrief(first.record, first.record.revision)
  assert.equal((await loadWorkspace()).briefs.find(item => item.id === a.id)?.brief.product.name, 'Product')
  await deleteBrief(second.record.id, second.record.revision); assert.equal((await loadWorkspace()).briefs.length, 2)
})
test('deletion conflicts, missing IDs and storage failures never claim success', async () => {
  reset(); await loadWorkspace(); const a = populated(); const saved = await saveBrief(a, undefined); const first = saved.briefs[0]
  await assert.rejects(deleteBrief(first.id, 'old')); await assert.rejects(duplicateBrief('missing'))
  fail = true; await assert.rejects(deleteBrief(first.id, first.revision)); fail = false
  assert.equal((await loadWorkspace()).briefs.length, 1)
  await deleteBrief(first.id, first.revision); assert.equal((await loadWorkspace()).briefs.length, 0)
})
test('statuses derive from valid content, preview status remains editable and equal timestamps sort deterministically', () => {
  const a = populated(); assert.equal(briefStatus(a), 'Draft')
  a.brief.draft = { source: '', hooks: [1, 2, 3].map(i => ({ id: 'h' + i, text: 'Hook ' + i })), talkingPoints: [1, 2, 3].map(i => ({ id: 'p' + i, sellingPoint: 'Feature', talkingPoint: 'Explain' })), suggestions: [] }
  a.stage = 'editor'; assert.equal(briefStatus(a), 'In progress'); a.stage = 'preview'; assert.equal(briefStatus(a), 'Ready to export')
  a.brief.product.keywords = ''; assert.equal(briefStatus(a), 'Draft')
  assert.deepEqual(sortedBriefs([{ ...a, id: 'b' }, { ...a, id: 'a' }]).map(item => item.id), ['a', 'b'])
  assert.throws(() => parseWorkspace(JSON.stringify({ version: 1, revision: 'r', briefs: [a, a] })))
})

test('invalid record writes and legacy resets cannot overwrite a migrated workspace', async () => {
  reset(); const loaded = await loadWorkspace(); const raw = values.get(workspaceKey)
  const invalid = populated(); invalid.brief.product.image = { id: ' ', name: 'bad.png', type: 'image/png' }
  await assert.rejects(saveBrief(invalid, undefined)); assert.equal(values.get(workspaceKey), raw)
  const { beginBriefReset, finishBriefReset } = await import('../src/features/brief/storage.ts')
  assert.throws(beginBriefReset); await assert.rejects(finishBriefReset(structuredClone(initialBrief)))
  assert.deepEqual(await loadWorkspace(), loaded)
})

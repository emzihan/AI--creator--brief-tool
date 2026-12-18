import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultDesign, normalizeHex, validDesign } from '../src/features/brief/design.ts'
import { initialBrief } from '../src/features/brief/model.ts'
import { parseBriefSnapshot } from '../src/features/brief/storage.ts'
import { newBrief, loadWorkspace, saveBrief, duplicateBrief, workspaceKey } from '../src/features/brief/workspace.ts'
import { extractProductColors, createProductPalette, contrast, luminance, type RGB } from '../src/features/pdf/palette.ts'
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB
const pixels = (colors: number[][]) => colors.flatMap(c => Array.from({ length: 100 }, () => [...c, 255])).flat()

test('auto extraction keeps one/two/three distinct product colors, merges close shades and ignores alpha-zero pixels', () => {
  for (const colors of [[[190, 45, 65]], [[190, 45, 65], [45, 135, 90]], [[190, 45, 65], [45, 135, 90], [65, 85, 195]]]) {
    const first = extractProductColors(pixels(colors)); assert.equal(first.colors.length, colors.length); assert.equal(first.fallback, false)
    assert.deepEqual(extractProductColors(pixels(colors)), first)
  }
  assert.equal(extractProductColors(pixels([[190, 45, 65], [194, 47, 67]])).colors.length, 1)
  assert.deepEqual(extractProductColors([...pixels([[40, 130, 80]]), ...Array(500).fill([220, 0, 0, 0]).flat()]).colors, ['#288250'])
  assert.equal(extractProductColors([...pixels([[190, 45, 65], [250, 250, 250]]), ...Array(100).fill([0, 0, 0, 0]).flat()]).colors.length, 2)
  assert.equal(extractProductColors([]).fallback, true)
  assert.equal(extractProductColors(Array(40).fill([255, 0, 0, 0]).flat()).colors.length, 1)
})
test('border heuristics reduce background influence while preserving neutral and white products', () => {
  for (const [bg, product] of [[[255, 255, 255], [70, 70, 70]], [[20, 20, 20], [245, 245, 245]], [[25, 90, 180], [190, 45, 65]]]) {
    const rgba: number[] = []
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) rgba.push(...(x >= 10 && x < 30 && y >= 8 && y < 32 ? product : bg), 255)
    const extracted = extractProductColors(rgba, 40, 40)
    assert.equal(extracted.fallback, false); assert.equal(extracted.colors.length, 1)
    assert.deepEqual(rgb(extracted.colors[0]), product)
  }
})
test('softness only lightens backgrounds monotonically, keeps foreground ink stable and protects contrast', () => {
  assert.notDeepEqual(createProductPalette(['#D63355'], 40).gradient, createProductPalette(['#D63355'], 65).gradient)
  for (const colors of [['#000000'], ['#FFFFFF'], ['#D63355', '#18295B', '#E6B847'], ['#526069', '#BCBCBC']]) {
    let previous: ReturnType<typeof createProductPalette> | undefined
    for (let softness = 40; softness <= 90; softness += 5) {
      const palette = createProductPalette(colors, softness)
      assert.deepEqual(palette.productColors, colors)
      for (const bg of [...palette.gradient, palette.referenceSurface]) {
        assert.ok(contrast(rgb(palette.emphasis), rgb(bg)) >= 4.5)
        assert.ok(contrast(rgb(palette.foreground), rgb(bg)) >= 4.5)
      }
      if (previous) { assert.equal(palette.primary, previous.primary); assert.equal(palette.emphasis, previous.emphasis); palette.gradient.forEach((color, i) => assert.ok(luminance(rgb(color)) >= luminance(rgb(previous!.gradient[i])))) }
      previous = palette
    }
  }
})
test('design restoration validates colors, bounds, ownership and legacy absence without overwriting stored data', () => {
  assert.equal(normalizeHex('abc'), '#AABBCC'); assert.equal(normalizeHex('#d63355'), '#D63355'); assert.equal(normalizeHex('#nope'), undefined)
  assert.equal(validDesign(defaultDesign()), true)
  for (const change of [{ colors: [] }, { colors: ['#123456', '#234567', '#345678', '#456789'] }, { colors: ['bad'] }, { softness: 39 }, { softness: 66 }, { mode: 'other' }, { imageId: '' }]) {
    const snapshot = JSON.stringify({ brief: { ...initialBrief, design: { ...defaultDesign(), ...change } }, screen: 'input' })
    assert.equal(parseBriefSnapshot(snapshot).blocked, true)
    assert.equal(JSON.parse(snapshot).brief.design.mode, (change as { mode?: string }).mode ?? 'auto')
  }
  const legacy = JSON.stringify({ brief: initialBrief, screen: 'input' })
  const restored = parseBriefSnapshot(legacy); assert.equal(restored.blocked, false); assert.equal(restored.brief.design, undefined)
})
test('auto palette snapshots preserve modified timestamps; manual design edits, duplication and no-ops stay independent', async () => {
  const data = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) } })
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: async (_: string, work: () => unknown) => work() } })
  await loadWorkspace(); const record = newBrief(); record.brief.product.name = 'Saved product'
  let workspace = await saveBrief(record, undefined); const first = workspace.briefs[0]
  workspace = await saveBrief({ ...first, brief: { ...first.brief, design: { ...defaultDesign(), colors: ['#D63355'] } } }, first.revision)
  let saved = workspace.briefs[0]; assert.equal(saved.modifiedAt, first.modifiedAt)
  const raw = data.get(workspaceKey)
  await saveBrief(saved, saved.revision); assert.equal(data.get(workspaceKey), raw)
  workspace = await saveBrief({ ...saved, brief: { ...saved.brief, design: { ...saved.brief.design!, mode: 'manual' } } }, saved.revision)
  saved = workspace.briefs[0]; assert.ok(saved.modifiedAt > first.modifiedAt)
  const duplicate = await duplicateBrief(saved.id)
  assert.deepEqual(duplicate.record.brief.design, saved.brief.design)
  const changed = { ...duplicate.record, brief: { ...duplicate.record.brief, design: { ...duplicate.record.brief.design!, colors: ['#123456'], softness: 80 } } }
  workspace = await saveBrief(changed, duplicate.record.revision)
  assert.deepEqual(workspace.briefs.find(item => item.id === saved.id)!.brief.design!.colors, ['#D63355'])
  assert.equal(workspace.briefs.find(item => item.id === saved.id)!.brief.design!.softness, 65)
  await assert.rejects(saveBrief(changed, 'outdated-revision'))
})

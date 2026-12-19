import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { chromium, type Page } from 'playwright-core'
import { createServer } from 'vite'
const JSZip = createRequire(import.meta.resolve('pptxgenjs'))('jszip')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const ready = async (page: Page) => { await page.locator('.pdf-paper[data-rendered=true]').waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('button')].find(b => b.textContent === 'Export PPTX')?.disabled) }
async function setup() {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
  return { page, origin: vite.resolvedUrls!.local[0], close: async () => { await browser.close(); await vite.close() } }
}
async function seed(page: Page, origin: string) {
  await page.goto(origin)
  await page.evaluate(async () => {
    const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
    const { saveImage } = await import('/src/features/brief/storage.ts' as string)
    const f = await pdfReviewFixture('running-shoe'); await saveImage('pptx-product', await (await fetch(f.imageUrl)).blob()); f.product.image = { id: 'pptx-product', name: 'Shoe.png', type: 'image/png' }
    const record = { id: 'pptx-qa', displayName: 'Editable Brief', brief: { version: 3, product: f.product, draft: f.draft }, stage: 'preview', revision: 'a', createdAt: '2026-01-01T00:00:00Z', modifiedAt: '2026-01-01T00:00:00Z' }
    localStorage.setItem('creator-brief.workspace', JSON.stringify({ version: 1, revision: 'a', briefs: [record] }))
  })
  await page.goto(origin + '?pptxQA=1#/brief/pptx-qa/preview'); await ready(page)
}
async function inspect(page: Page, bytes: Buffer) {
  const zip = await JSZip.loadAsync(bytes)
  assert.equal(zip.filter((path: string) => /^ppt\/slides\/slide\d+\.xml$/.test(path)).length, 1)
  const [slide, presentation, rels] = await Promise.all(['ppt/slides/slide1.xml', 'ppt/presentation.xml', 'ppt/slides/_rels/slide1.xml.rels'].map(path => zip.file(path).async('string')))
  const parsed = await page.evaluate(({ slide, presentation, rels }) => {
    const parse = (text: string) => new DOMParser().parseFromString(text, 'application/xml')
    const doc = parse(slide), pres = parse(presentation), rel = parse(rels)
    const p = 'http://schemas.openxmlformats.org/presentationml/2006/main', a = 'http://schemas.openxmlformats.org/drawingml/2006/main', r = 'http://schemas.openxmlformats.org/package/2006/relationships'
    const nodes = (name: string) => [...doc.getElementsByTagNameNS(a, name)]
    const shapeNames = [...doc.getElementsByTagNameNS(p, 'cNvPr')].map(e => e.getAttribute('name')!)
    const size = pres.getElementsByTagNameNS(p, 'sldSz')[0]
    const relationships = [...rel.getElementsByTagNameNS(r, 'Relationship')].map(e => ({ id: e.getAttribute('Id'), target: e.getAttribute('Target')!, type: e.getAttribute('Type')! }))
    const pictures = [...doc.getElementsByTagNameNS(p, 'pic')].map(e => ({ name: e.getElementsByTagNameNS(p, 'cNvPr')[0].getAttribute('name'), id: e.getElementsByTagNameNS(a, 'blip')[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') }))
    return { valid: ![doc, pres, rel].some(d => d.getElementsByTagName('parsererror').length), width: Number(size.getAttribute('cx')), height: Number(size.getAttribute('cy')),
      text: nodes('t').map(e => e.textContent).join(' '), textBoxes: doc.getElementsByTagNameNS(p, 'txBody').length, shapes: doc.getElementsByTagNameNS(p, 'sp').length,
      pictureCount: pictures.length, pictures, relationships, shapeNames, colors: nodes('srgbClr').map(e => e.getAttribute('val')),
      typography: [...doc.getElementsByTagNameNS(p, 'sp')].filter(e => e.getElementsByTagNameNS(p, 'txBody').length).map(e => {
        const name = e.getElementsByTagNameNS(p, 'cNvPr')[0].getAttribute('name')!, offset = e.getElementsByTagNameNS(a, 'off')[0]
        return { role: name.replace(/ \d+$/, ''), x: Number(offset.getAttribute('x')) / 12700, y: Number(offset.getAttribute('y')) / 12700,
          lines: [...e.getElementsByTagNameNS(a, 'p')].map(p => [...p.getElementsByTagNameNS(a, 't')].map(t => t.textContent).join('')),
          runs: [...e.getElementsByTagNameNS(a, 'rPr')].map(r => ({ font: r.getElementsByTagNameNS(a, 'latin')[0].getAttribute('typeface'), size: Number(r.getAttribute('sz')) / 100, bold: r.getAttribute('b') === '1' })),
          spacing: [...e.getElementsByTagNameNS(a, 'lnSpc')].map(p => Number(p.getElementsByTagNameNS(a, 'spcPts')[0].getAttribute('val')) / 100) }
      }),
      sizes: nodes('rPr').map(e => Number(e.getAttribute('sz'))), fonts: nodes('latin').map(e => e.getAttribute('typeface')), underline: nodes('rPr').filter(e => e.getElementsByTagNameNS(a, 'hlinkClick').length).map(e => e.getAttribute('u')) }
  }, { slide, presentation, rels })
  return { zip, ...parsed }
}

test('PPTX contains native editable text/shapes, independent images, current palette, transparent assets, links and all footer cases', async () => {
  const app = await setup(), { page } = app
  try {
    await page.goto(app.origin)
    for (const scenario of ['both', 'tags-only', 'logo-only', 'neither', 'portrait', 'long']) {
      const result = await page.evaluate(async scenario => {
        const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
        const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
        const { generateBriefPptx } = await import('/src/features/pptx/exportBrief.ts' as string)
        const f = await pdfReviewFixture(scenario === 'long' ? 'long' : scenario === 'portrait' ? 'skincare' : 'running-shoe')
        if (scenario === 'logo-only' || scenario === 'neither') f.product.hashtags = ''
        if (scenario === 'neither') f.imageUrl = undefined
        if (scenario === 'long') f.product.referenceUrls = Array.from({ length: 6 }, (_, i) => 'https://www.tiktok.com/@example/video/' + (10001 + i))
        f.product.brandName = 'FIELD & CO'
        let logoUrl: string | undefined
        if (!['tags-only', 'neither'].includes(scenario)) {
          const c = document.createElement('canvas'); c.width = scenario === 'portrait' ? 100 : 360; c.height = scenario === 'portrait' ? 250 : 100
          const ctx = c.getContext('2d')!; ctx.fillStyle = '#234D42'; ctx.fillRect(8, 8, c.width - 16, c.height - 16); logoUrl = c.toDataURL()
        }
        const saved = JSON.stringify(f)
        let pdf
        try { pdf = await generateBriefPdf(f.product, f.draft, f.imageUrl, { version: 1, mode: 'manual', colors: ['#437A63', '#D9AF83'], softness: 75, imageId: null }, logoUrl) }
        catch (error) {
          if (scenario !== 'long' || (error as Error).name !== 'BriefOverflowError') throw error
          return { capacityOverflow: true, preserved: saved === JSON.stringify(f) }
        }
        const snapshot = JSON.stringify(pdf.layout), pptx = await generateBriefPptx(pdf, f.imageUrl, logoUrl)
        let overflow = ''; try { await generateBriefPptx({ ...pdf, layout: { ...pdf.layout, usedHeight: 961 } }, f.imageUrl, logoUrl) } catch (e) { overflow = (e as Error).name }
        return { bytes: Array.from(new Uint8Array(await pptx.blob.arrayBuffer())), unchanged: snapshot === JSON.stringify(pdf.layout), palette: pdf.palette,
          expected: [f.product.brandName, f.product.name, f.product.description, ...f.draft.hooks.map((h: { text: string }) => h.text), ...f.draft.talkingPoints.flatMap((p: { sellingPoint: string; talkingPoint: string }) => [p.sellingPoint, p.talkingPoint]), f.product.hashtags], refs: f.product.referenceUrls, logo: Boolean(logoUrl), tags: Boolean(f.product.hashtags), product: Boolean(f.imageUrl), overflow }
      }, scenario)
      if ('capacityOverflow' in result) { assert.equal(result.preserved, true); continue }
      assert.equal(result.unchanged, true); assert.equal(result.overflow, 'BriefOverflowError')
      const file = await inspect(page, Buffer.from(result.bytes))
      assert.equal(file.valid, true); assert.equal(file.width / file.height, 9 / 16); assert.equal(file.width, 540 * 12700)
      assert.ok(file.textBoxes >= 20); assert.ok(file.shapes > file.textBoxes); assert.ok(file.pictureCount >= 2)
      for (const expected of result.expected) assert.ok(file.text.replace(/\s/g, '').includes(expected.replace(/\s/g, '')), expected)
      assert.equal(file.shapeNames.includes('Brand logo'), result.logo); assert.equal(file.shapeNames.includes('Product image'), result.product)
      assert.equal(file.shapeNames.some(name => name.startsWith('hashtag-heading')), result.tags)
      assert.equal(file.shapeNames.filter(name => name.includes('gradient background')).length, 2)
      assert.ok(file.colors.includes(result.palette.primary.slice(1))); assert.ok(file.colors.includes(result.palette.referenceSurface.slice(1)))
      assert.ok(file.fonts.includes('Arial')); assert.ok(file.fonts.includes('Georgia')); assert.ok(file.sizes.every(size => size >= 1150))
      for (const ref of result.refs) assert.ok(file.relationships.some(r => r.type.endsWith('/hyperlink') && r.target === ref))
      assert.ok(file.underline.every(value => value === 'none'))
      const product = file.pictures.find(p => p.name === 'Product image')
      if (product) {
        const rel = file.relationships.find(r => r.id === product.id)!, data = await file.zip.file('ppt/' + rel.target.replace('../', '')).async('base64')
        const transparent = await page.evaluate(async data => {
          const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode(); const c = document.createElement('canvas'); c.width = image.width; c.height = image.height
          const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0); const pixels = ctx.getImageData(0, 0, c.width, c.height).data
          return pixels.some((value, i) => i % 4 === 3 && value === 0) && pixels.some((value, i) => i % 4 === 3 && value > 0)
        }, data)
        assert.equal(transparent, true)
      }
    }
  } finally { await app.close() }
})

test('PPTX controls prevent duplicates/stale export, recover errors, use current design, keep PDF preview/export and fit mobile', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin)
    await page.evaluate(async () => {
      const source = await (await fetch('/src/features/pptx/exportBrief.ts')).text(), url = source.match(/from ["']([^"']*pptxgenjs[^"']*)["']/)![1]
      const { default: Pptx } = await import(url), original = Pptx.prototype.write
      let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve })
      Object.assign(window, { releasePptx: release, pptxWrites: 0, originalPptxWrite: original, pptxConstructor: Pptx })
      Pptx.prototype.write = async function (...args: unknown[]) { const state = window as unknown as { pptxWrites: number }; state.pptxWrites++; if (state.pptxWrites === 1) await gate; return original.apply(this, args) }
      const el = [...document.querySelectorAll('button')].find(b => b.textContent === 'Export PPTX')!; el.click(); el.click()
    })
    await page.waitForFunction(() => (window as unknown as { pptxWrites: number }).pptxWrites === 1)
    assert.equal(await button(page, 'Preparing PPTX…').isDisabled(), true); assert.equal(await button(page, 'Export PDF').isDisabled(), true)
    let downloads = 0; page.on('download', () => downloads++)
    await button(page, 'Edit Design').click(); await button(page, 'Edit primary color').click(); await page.getByRole('textbox', { name: 'Primary Color HEX' }).fill('#365984')
    await page.waitForFunction(() => document.querySelector('.pdf-update-status')?.textContent === 'All changes saved')
    await page.evaluate(() => (window as unknown as { releasePptx: () => void }).releasePptx())
    await button(page, 'Export PPTX').waitFor(); await ready(page); assert.equal(downloads, 0)
    assert.equal(await page.getByRole('status').filter({ hasText: 'PPTX ready' }).count(), 0)
    // The next export uses the newly saved palette and existing committed text.
    let waiting = page.waitForEvent('download'); await button(page, 'Export PPTX').click(); let download = await waiting
    assert.ok(download.suggestedFilename().endsWith('.pptx'))
    const file = await inspect(page, await readFile((await download.path())!)); assert.ok(file.text.includes('Everyday Runner'))
    await page.getByRole('status').filter({ hasText: 'PPTX ready' }).waitFor()
    const source = await page.locator('.pdf-paper').getAttribute('data-pdf-url'); waiting = page.waitForEvent('download'); await button(page, 'Export PDF').click(); download = await waiting
    const bytes = await readFile((await download.path())!), displayed = await page.evaluate(async source => Array.from(new Uint8Array(await (await fetch(source!)).arrayBuffer())), source)
    assert.deepEqual(bytes, Buffer.from(displayed)); assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), source)
    await page.evaluate(() => { const w = window as unknown as { pptxConstructor: { prototype: { write: () => Promise<never> } } }; w.pptxConstructor.prototype.write = () => Promise.reject(new Error('Synthetic ZIP failure')) })
    await button(page, 'Export PPTX').click(); await page.getByRole('alert').filter({ hasText: 'PowerPoint export couldn’t be prepared' }).waitFor()
    assert.equal(await button(page, 'Export PPTX').isEnabled(), true)
    await page.evaluate(() => { const w = window as unknown as { pptxConstructor: { prototype: { write: unknown } }; originalPptxWrite: unknown }; w.pptxConstructor.prototype.write = w.originalPptxWrite })
    waiting = page.waitForEvent('download'); await button(page, 'Export PPTX').click(); await waiting
    for (const width of [375, 768, 1440]) { await page.setViewportSize({ width, height: 900 }); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); assert.equal(await button(page, 'Export PDF').isVisible(), true); assert.equal(await button(page, 'Export PPTX').isVisible(), true) }
  } finally { await app.close() }
})

test('English-only export rejects unsupported saved characters recoverably without changing the draft or downloading', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin)
    const original = await page.evaluate(() => { const saved = JSON.parse(localStorage.getItem('creator-brief.workspace')!); saved.briefs[0].brief.product.description = '中文 description'; const raw = JSON.stringify(saved); localStorage.setItem('creator-brief.workspace', raw); return raw })
    await page.reload(); await page.getByRole('alert').filter({ hasText: 'English-only export cannot render' }).waitFor()
    assert.equal(await button(page, 'Export PPTX').isDisabled(), true); assert.equal(await button(page, 'Export PDF').isDisabled(), true)
    assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.workspace')), original)
    await button(page, '← Back to Editor').click(); await button(page, '← Back to Input').click()
    await page.getByRole('textbox', { name: 'Product Description *', exact: true }).fill('Lightweight running shoes for everyday walks and commuting.')
    await button(page, 'Return to Editor →').click(); await button(page, 'Preview Brief →').click(); await ready(page)
    assert.equal(await button(page, 'Export PPTX').isEnabled(), true)
  } finally { await app.close() }
})


test('portable PPTX typography preserves PDF sizes, weights, hard line breaks, and fitting for short/typical/long briefs', async () => {
  const app = await setup(), { page } = app
  try {
    await page.goto(app.origin)
    for (const scenario of ['skincare-short', 'running-shoe', 'long']) {
      const result = await page.evaluate(async scenario => {
        const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
        const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
        const { generateBriefPptx } = await import('/src/features/pptx/exportBrief.ts' as string)
        const f = await pdfReviewFixture(scenario), pdf = await generateBriefPdf(f.product, f.draft, f.imageUrl), before = JSON.stringify(pdf.layout)
        const pptx = await generateBriefPptx(pdf, f.imageUrl)
        const source = pdf.layout.elements.filter((e: { kind: string }) => e.kind === 'text')
        const ctx = document.createElement('canvas').getContext('2d')!; ctx.fontKerning = 'none'
        const overflows = source.filter((e: { width: number; run: { lines: string[]; font: { family: string; weight: number; size: number } } }) => {
          ctx.font = `${e.run.font.weight} ${e.run.font.size}px ${e.run.font.family === 'serif' ? 'Georgia' : 'Arial'}`
          return e.run.lines.some(line => ctx.measureText(line).width > e.width + 2.01)
        }).map((e: { role: string; run: { lines: string[] } }) => ({ role: e.role, text: e.run.lines.join(' ') }))
        return { source, bytes: Array.from(new Uint8Array(await pptx.blob.arrayBuffer())), unchanged: before === JSON.stringify(pdf.layout), overflows }
      }, scenario)
      assert.equal(result.unchanged, true); assert.deepEqual(result.overflows, [], scenario + ' must fit the existing PDF boxes')
      const file = await inspect(page, Buffer.from(result.bytes))
      for (const box of file.typography) {
        const candidates = result.source.filter((e: { role: string; y: number }) => e.role === box.role && Math.abs(e.y - box.y) < .01)
        const source = candidates.find((e: { x: number }) => Math.abs(e.x - box.x) < .01)
        assert.ok(source, scenario + ': ' + box.role)
        const expectedFont = source.run.font.family === 'serif' ? 'Georgia' : 'Arial'
        for (const run of box.runs) { assert.equal(run.font, expectedFont); assert.equal(run.size, source.run.font.size); assert.equal(run.bold, source.run.font.weight === 700) }
        for (const spacing of box.spacing) assert.ok(Math.abs(spacing - source.run.lineHeight) < .011)
        if (!['brand-title', 'product-title'].includes(box.role)) assert.deepEqual(box.lines, source.run.lines)
      }
      const theme = await file.zip.file('ppt/theme/theme1.xml').async('string')
      assert.match(theme, /<a:majorFont>\s*<a:latin typeface="Georgia"/); assert.match(theme, /<a:minorFont>\s*<a:latin typeface="Arial"/)
      assert.ok(file.typography.some(e => e.role === 'selling-point' && e.runs.every(r => r.bold)))
      assert.ok(file.typography.some(e => e.role === 'talking-point' && e.runs.every(r => !r.bold)))
    }
  } finally { await app.close() }
})

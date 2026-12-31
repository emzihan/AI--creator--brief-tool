import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import type { PDFFont } from 'pdf-lib'
import type { FontSpec } from '../../src/features/pdf/text.ts'
type Fonts = Awaited<ReturnType<typeof import('../../src/features/pdf/nativeFonts.ts').nativeFonts>>

test('native width caching preserves exact metrics, isolates fonts/documents, bounds retention and keeps glyph errors', async () => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage(); await page.goto(vite.resolvedUrls!.local[0])
    const result = await page.evaluate(async () => {
      const { nativeFonts } = await import('/src/features/pdf/nativeFonts.ts' as string)
      const { PDFDocument } = await import('/node_modules/.vite/deps/pdf-lib.js' as string)
      const fonts: Fonts = await nativeFonts(await PDFDocument.create(), [])
      const specs: FontSpec[] = [
        { family: 'sans', size: 15.64, weight: 400 }, { family: 'sans', size: 15.64, weight: 700 },
        { family: 'serif', size: 28, weight: 700 }, { family: 'serif', size: 28, weight: 400 },
        { family: 'sans', size: 12.5, weight: 400 },
      ]
      const direct = new Map<PDFFont, PDFFont['widthOfTextAtSize']>(); let shapingCalls = 0
      for (const spec of specs) for (const run of fonts.runs('A ₹', spec)) if (!direct.has(run.pdf)) {
        const measure = run.pdf.widthOfTextAtSize.bind(run.pdf); direct.set(run.pdf, measure)
        run.pdf.widthOfTextAtSize = (value, size) => { shapingCalls++; return measure(value, size) }
      }
      let exact = true, repeatedWork = 0
      for (const spec of specs) for (const value of ['Repeated product detail.', '£45 · €50 · ¥299 · ₹399', '', 'Aa 123 — “film this”.']) {
        const uncached = fonts.runs(value, spec).reduce((sum, run) => sum + direct.get(run.pdf)!(run.text, spec.size), 0)
        exact &&= fonts.measure(value, spec) === uncached
        const before = shapingCalls
        for (let i = 0; i < 100; i++) exact &&= fonts.measure(value, spec) === uncached
        repeatedWork += shapingCalls - before
      }
      const spec = specs[0], sentinel = 'An early cached width'
      const width = fonts.measure(sentinel, spec)
      for (let i = 0; i < 4097; i++) fonts.measure('Unique retained measurement ' + i, spec)
      const beforeEvictionRead = shapingCalls
      const retainedWidth = fonts.measure(sentinel, spec)
      const evictionMiss = shapingCalls > beforeEvictionRead
      let unsupported = 0
      for (let i = 0; i < 2; i++) try { fonts.measure('Unsupported 🛸', spec) } catch (error) { if ((error as Error).name === 'PdfFontError') unsupported++ }
      const other: Fonts = await nativeFonts(await PDFDocument.create(), [])
      const otherFont = other.runs(sentinel, spec)[0].pdf, original = otherFont.widthOfTextAtSize.bind(otherFont)
      let otherCalls = 0; otherFont.widthOfTextAtSize = (value, size) => { otherCalls++; return original(value, size) }
      const otherWidth = other.measure(sentinel, spec)
      return { exact, repeatedWork, evictionMiss, retainedExact: retainedWidth === width, unsupported, otherCalls, otherExact: otherWidth === width }
    })
    assert.deepEqual(result, { exact: true, repeatedWork: 0, evictionMiss: true, retainedExact: true, unsupported: 2, otherCalls: 1, otherExact: true })
  } finally { await browser.close(); await vite.close() }
})

test('long-tip overflow performs bounded native shaping under CPU pressure without bypassing fitting profiles', async context => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage(), client = await page.context().newCDPSession(page)
    await client.send('Emulation.setCPUThrottlingRate', { rate: 2 })
    await page.goto(vite.resolvedUrls!.local[0])
    const result = await page.evaluate(async () => {
      const { nativeFonts } = await import('/src/features/pdf/nativeFonts.ts' as string)
      const { buildBriefLayout } = await import('/src/features/pdf/layout.ts' as string)
      const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
      const { PDFDocument } = await import('/node_modules/.vite/deps/pdf-lib.js' as string)
      const f = await pdfReviewFixture('no-image')
      const instruction = 'Film the supplied lamp in natural light, then move closer to show the metal shade. '.repeat(100)
      const fonts: Fonts = await nativeFonts(await PDFDocument.create(), [{ value: instruction, font: { family: 'sans', size: 17, weight: 400 } }])
      const tracked = new Set<PDFFont>(); let shapingCalls = 0, requests = 0
      for (const spec of [{ family: 'sans', size: 17, weight: 400 }, { family: 'sans', size: 17, weight: 700 }, { family: 'serif', size: 28, weight: 700 }] as FontSpec[]) {
        for (const run of fonts.runs('A ₹', spec)) if (!tracked.has(run.pdf)) {
          tracked.add(run.pdf); const original = run.pdf.widthOfTextAtSize.bind(run.pdf)
          run.pdf.widthOfTextAtSize = (value, size) => { shapingCalls++; return original(value, size) }
        }
      }
      const references = [{ title: '', description: instruction }, { title: 'Reference Video 02', description: '', url: 'https://example.com/video/2' }]
      const saved = JSON.stringify({ product: f.product, draft: f.draft, references })
      let error = ''
      try { buildBriefLayout((value: string, spec: FontSpec) => { requests++; return fonts.measure(value, spec) }, f.product, f.draft, undefined, references, fonts.ink) }
      catch (failure) { error = (failure as Error).name }
      return { error, shapingCalls, requests, preserved: saved === JSON.stringify({ product: f.product, draft: f.draft, references }) }
    })
    assert.equal(result.error, 'BriefOverflowError')
    assert.equal(result.preserved, true)
    assert.ok(result.requests > 70_000, 'the existing full fitting workload still runs')
    assert.ok(result.shapingCalls < 3_000, 'repeat widths must not invoke native shaping again')
    assert.ok(result.shapingCalls < result.requests / 10)
    context.diagnostic(JSON.stringify({ measurementRequests: result.requests, nativeShapingCalls: result.shapingCalls }))
  } finally { await browser.close(); await vite.close() }
})

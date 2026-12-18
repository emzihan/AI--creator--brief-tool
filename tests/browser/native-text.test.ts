import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

test('native PDF text extracts in reading order, embeds fonts, supports English/currency, and keeps links and overflow protection', async () => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage(); await page.goto(vite.resolvedUrls!.local[0])
    const result = await page.evaluate(async () => {
      const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
      const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
      const { getDocument, GlobalWorkerOptions, OPS } = await import('/node_modules/pdfjs-dist/build/pdf.mjs' as string)
      GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.min.mjs'
      const results = []
      for (const mixed of [false, true]) {
        const f = await pdfReviewFixture('running-shoe')
        if (mixed) {
          f.product.brandName = 'FIELD & CO'; f.product.name = 'Everyday Runner — Edition 2'
          f.product.description = 'Lightweight mesh shoes for daily commuting, casual walks, and everyday runs. Size 43; details matter.'
          f.product.price = '¥299 · €45 · £38 · $49 · ₹399'
          f.product.color = 'Red'; f.product.size = '43'
          f.draft.hooks[0].text = 'Your daily routine — where do your shoes fit in?'
          f.product.hashtags = '#EverydayStyle #DailyRunner'
        }
        // No visible lettering may remain in the decorative page raster.
        const fill = CanvasRenderingContext2D.prototype.fillText; let rasterText = 0
        CanvasRenderingContext2D.prototype.fillText = function (...args) { rasterText++; return Reflect.apply(fill, this, args) }
        let artifact
        try { artifact = await generateBriefPdf(f.product, f.draft, f.imageUrl) }
        finally { CanvasRenderingContext2D.prototype.fillText = fill }
        const document = await getDocument({ data: artifact.bytes.slice() }).promise
        const page = await document.getPage(1), content = await page.getTextContent(), ops = await page.getOperatorList()
        const text = content.items.map((item: { str?: string }) => item.str ?? '').join('')
        const annotations = await page.getAnnotations()
        // Exercise 4× painting and check visible ink in every non-blank text box.
        const viewport = page.getViewport({ scale: 4 }), canvas = window.document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height
        await page.render({ canvas, viewport }).promise
        const ctx = canvas.getContext('2d')!, ink = []
        for (const element of artifact.layout.elements.filter((e: { kind: string }) => e.kind === 'text')) {
          if (!element.run.lines.some((line: string) => line.trim())) continue
          const pixels = ctx.getImageData(Math.floor(element.x * 4), Math.floor(element.y * 4), Math.max(1, Math.ceil(element.width * 4)), Math.max(1, Math.ceil(element.height * 4))).data
          ink.push(pixels.some((v: number, i: number) => i % 4 !== 3 && v < 100))
        }
        results.push({ mixed, text, rasterText, hasInk: ink.every(Boolean), pageCount: document.numPages, width: artifact.width, height: artifact.height,
          textOperators: ops.fnArray.filter((op: number) => op === OPS.showText).length,
          links: annotations.filter((a: { subtype: string }) => a.subtype === 'Link').map((a: { url: string }) => a.url),
          styles: Object.keys(content.styles).length, expected: [f.product.brandName, f.product.name, f.product.description, f.product.price, f.product.color, f.product.size,
            'Hook Ideas', ...f.draft.hooks.map((h: { text: string }) => h.text), 'Selling & Talking Points', ...f.draft.talkingPoints.flatMap((p: { sellingPoint: string; talkingPoint: string }) => [p.sellingPoint, p.talkingPoint]), 'Reference Videos', 'Reference Video 01', 'Reference Video 02', 'Reference Video 03', 'Hashtags', f.product.hashtags] })
        await document.cleanup()
      }
      const f = await pdfReviewFixture('running-shoe'); f.product.name = 'Unsupported 🛸'
      let unsupported = ''; try { await generateBriefPdf(f.product, f.draft) } catch (error) { unsupported = (error as Error).name }
      f.product.name = '日常水瓶';
      let unsupportedChinese = ''; try { await generateBriefPdf(f.product, f.draft) } catch (error) { unsupportedChinese = (error as Error).name }
      f.product.name = 'Saved title'; f.product.description = 'Saved description. '.repeat(600)
      let overflow = ''; try { await generateBriefPdf(f.product, f.draft) } catch (error) { overflow = (error as Error).name }
      return { results, unsupported, unsupportedChinese, overflow }
    })
    for (const r of result.results) {
      assert.equal(r.rasterText, 0); assert.equal(r.hasInk, true); assert.equal(r.pageCount, 1); assert.equal(r.width / r.height, 9 / 16)
      assert.ok(r.textOperators > 30); assert.ok(r.styles >= 3); assert.equal(r.links.length, 3)
      let index = 0; const normalized = r.text.replace(/\s/g, '')
      for (const value of r.expected) { const next = normalized.indexOf(value.replace(/\s/g, ''), index); assert.ok(next >= 0, 'missing/out-of-order native text: ' + value); index = next + value.replace(/\s/g, '').length }
    }
    assert.equal(result.unsupported, 'PdfFontError'); assert.equal(result.unsupportedChinese, 'PdfFontError'); assert.equal(result.overflow, 'BriefOverflowError')
  } finally { await browser.close(); await vite.close() }
})

test('actual PDF preview allows mouse selection and clipboard copy, retains selection geometry through zoom, and exports the displayed bytes', async () => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const origin = vite.resolvedUrls!.local[0], context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, permissions: ['clipboard-read', 'clipboard-write'] }), page = await context.newPage()
    await page.goto(origin)
    await page.evaluate(async () => {
      const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
      const f = await pdfReviewFixture('no-image'); f.product.hashtags = '#DailyRunner'; f.product.referenceUrls = ['https://www.tiktok.com/@example/video/20001']
      const record = { id: 'native-qa', displayName: 'Native text QA', brief: { version: 3, product: f.product, draft: f.draft }, stage: 'preview', revision: 'a', createdAt: '2026-01-01T00:00:00Z', modifiedAt: '2026-01-01T00:00:00Z' }
      localStorage.setItem('creator-brief.workspace', JSON.stringify({ version: 1, revision: 'a', briefs: [record] }))
    })
    await page.goto(origin + '?nativeQA=1#/brief/native-qa/preview')
    const ready = async () => { await page.locator('.pdf-paper[data-rendered=true]').waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('button')].find(el => el.textContent === 'Export PDF')?.disabled) }
    await ready()
    const text = page.locator('.pdf-text-layer span').filter({ hasText: 'From your morning commute' }).first()
    await text.scrollIntoViewIfNeeded(); const rect = (await text.boundingBox())!
    await page.mouse.move(rect.x + 1, rect.y + rect.height / 2); await page.mouse.down(); await page.mouse.move(rect.x + rect.width - 1, rect.y + rect.height / 2, { steps: 15 }); await page.mouse.up()
    const selected = await page.evaluate(() => window.getSelection()!.toString()); assert.ok(selected.includes('morning commute'), selected)
    await page.keyboard.press('Meta+c'); assert.equal(await page.evaluate(() => navigator.clipboard.readText()), selected)
    const source = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    const hash = await page.evaluate(async source => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await fetch(source!)).arrayBuffer()))].join(','), source)
    await page.getByRole('combobox', { name: 'Zoom' }).selectOption('4'); await ready()
    assert.ok((await text.boundingBox())!.width > rect.width * 2)
    await page.getByRole('button', { name: 'Edit Design', exact: true }).click(); await ready()
    await page.getByRole('button', { name: 'Done', exact: true }).click(); await ready()
    const download = page.waitForEvent('download'); await page.getByRole('button', { name: 'Export PDF', exact: true }).click()
    const bytes = await readFile((await (await download).path())!)
    assert.equal([...createHash('sha256').update(bytes).digest()].join(','), hash)
    assert.equal(await page.locator('.pdf-links a').getAttribute('href'), 'https://www.tiktok.com/@example/video/20001')
    await page.reload(); await ready(); await page.locator('.pdf-text-layer span').filter({ hasText: 'From your morning commute' }).first().waitFor()
  } finally { await browser.close(); await vite.close() }
})

test('failed native font download is recoverable and does not change saved content', async () => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage(); await page.goto(vite.resolvedUrls!.local[0])
    await page.route('**/fonts/Inter-Regular.ttf.gz', route => route.fulfill({ status: 503, body: 'Synthetic font outage' }))
    const first = await page.evaluate(async () => {
      const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
      const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
      const f = await pdfReviewFixture('no-image'); localStorage.setItem('native-font-snapshot', JSON.stringify(f))
      try { await generateBriefPdf(f.product, f.draft); return '' } catch (error) { return (error as Error).name }
    })
    assert.equal(first, 'PdfFontError')
    await page.unroute('**/fonts/Inter-Regular.ttf.gz')
    const restored = await page.evaluate(async () => {
      const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
      const snapshot = localStorage.getItem('native-font-snapshot')!, f = JSON.parse(snapshot), artifact = await generateBriefPdf(f.product, f.draft)
      return { unchanged: localStorage.getItem('native-font-snapshot') === snapshot, pages: artifact.pageCount }
    })
    assert.equal(restored.unchanged, true); assert.equal(restored.pages, 1)
  } finally { await browser.close(); await vite.close() }
})

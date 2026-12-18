import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { PDFDocument } from 'pdf-lib'

test('uploaded opaque and padded transparent PNGs retain pixels, fit copy-driven headers and safely overlap only empty Hook backgrounds', async () => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage()
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    for (const portrait of [false, true]) for (const transparent of [false, true]) for (const long of [false, true]) {
      const name = `${portrait ? 'portrait' : 'landscape'}-${transparent ? 'transparent' : 'opaque'}-${long ? 'long' : 'short'}`
      const result = await page.evaluate(async ({ portrait, transparent, long }) => {
        const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
        const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
        const { prepareProductImage } = await import('/src/features/pdf/productImage.ts' as string)
        const fixture = await pdfReviewFixture(portrait ? 'skincare' : 'running-shoe')
        fixture.product.description = portrait ? 'A fragrance-free moisturizer in a 50 ml pump bottle.' : 'A mesh running shoe for everyday use.'
        if (long) fixture.product.description += portrait ? ' Show the pump dispenser, packaging and supplied size as part of a simple morning routine. Keep the explanation grounded in these saved details without adding treatment claims.' : ' The creator should show the upper texture and rubber outsole in close-up, then place the shoe in a familiar commuting or casual-walking setting. Focus on the supplied features without measured performance claims.'
        const source = new Image(); source.src = fixture.imageUrl!; await source.decode()
        const upload = document.createElement('canvas'); upload.width = source.width + 240; upload.height = source.height + 240
        const ctx = upload.getContext('2d')!; if (!transparent) { ctx.fillStyle = '#F6F1EC'; ctx.fillRect(0, 0, upload.width, upload.height) }
        ctx.drawImage(source, 120, 120)
        const original = upload.toDataURL(), image = await prepareProductImage(original)
        const artifact = await generateBriefPdf(fixture.product, fixture.draft, original)
        const placed = artifact.layout.elements.find((e: { kind: string }) => e.kind === 'image')!
        const hooks = artifact.layout.elements.find((e: { kind: string; variant?: string }) => e.kind === 'gradient' && e.variant === 'hooks')!
        const copy = artifact.layout.elements.filter((e: { kind: string; role?: string }) => e.kind === 'text' && ['description', 'attribute-label', 'attribute-value'].includes(e.role!))
        const top = Math.min(...copy.map((e: { y: number }) => e.y)), bottom = Math.max(...copy.map((e: { y: number; height: number }) => e.y + e.height))
        // All meaningful foreground bounds (including capsules, bullets and icons) remain protected.
        const obstacles = artifact.layout.elements.filter((e: { kind: string; role?: string }) => ['text', 'icon', 'shape'].includes(e.kind) && !['hashtag-background', 'hashtag-label'].includes(e.role ?? ''))
        const collisions = obstacles.some((e: { x: number; y: number; width: number; height: number }) => placed.x < e.x + e.width - .01 && placed.x + placed.width > e.x + .01 && placed.y < e.y + e.height - .01 && placed.y + placed.height > e.y + .01)
        let binary = ''; for (let i = 0; i < artifact.bytes.length; i += 8192) binary += String.fromCharCode(...artifact.bytes.slice(i, i + 8192))
        return { base64: btoa(binary), top, bottom, placed, hooksY: hooks.y, gap: artifact.layout.spacing, overlap: artifact.layout.overlap, collisions, originalUnchanged: upload.toDataURL() === original, image: { width: image!.width, height: image!.height, crop: image!.crop, transparent: image!.transparent }, uploadWidth: upload.width, uploadHeight: upload.height }
      }, { portrait, transparent, long })
      assert.equal(result.originalUnchanged, true); assert.equal(result.collisions, false)
      assert.equal(result.image.transparent, transparent)
      assert.ok(Math.abs(result.placed.width / result.placed.height - result.image.width / result.image.height) < .001)
      assert.ok(Math.abs(result.hooksY - result.bottom - result.gap) < .001)
      assert.ok(result.placed.y >= result.top - .01)
      if (!transparent) { assert.ok(result.placed.y + result.placed.height <= result.bottom + .01); assert.equal(result.overlap, false) }
      else { assert.ok(result.image.crop.width < result.uploadWidth); assert.ok(result.image.crop.height < result.uploadHeight) }
      const bytes = Buffer.from(result.base64, 'base64'), pdf = await PDFDocument.load(bytes)
      assert.equal(pdf.getPageCount(), 1); assert.equal(pdf.getPage(0).getWidth() / pdf.getPage(0).getHeight(), 9 / 16)
      if (process.env.IMAGE_LAYOUT_QA_DIR) { await mkdir(process.env.IMAGE_LAYOUT_QA_DIR, { recursive: true }); await writeFile(process.env.IMAGE_LAYOUT_QA_DIR + '/' + name + '.pdf', bytes) }
    }
    // Large transparent uploads are scanned in bounded tiles; isolated low-alpha details are retained.
    const large = await page.evaluate(async () => {
      const { prepareProductImage } = await import('/src/features/pdf/productImage.ts' as string)
      const c = document.createElement('canvas'); c.width = 4096; c.height = 2304; const ctx = c.getContext('2d')!
      ctx.fillStyle = '#C84957'; ctx.fillRect(1700, 900, 700, 300)
      ctx.fillStyle = 'rgba(20, 40, 60, 0.02)'; ctx.fillRect(1200, 600, 1, 1)
      const original = c.toDataURL(), result = await prepareProductImage(original)
      return { crop: result!.crop, unchanged: original === c.toDataURL() }
    })
    assert.deepEqual(large.crop, { x: 1198, y: 598, width: 1204, height: 604 }); assert.equal(large.unchanged, true)
  } finally { await browser?.close(); await vite.close() }
})

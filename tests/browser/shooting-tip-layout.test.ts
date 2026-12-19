import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const JSZip = createRequire(import.meta.resolve('pptxgenjs'))('jszip')
const directory = '/tmp/shooting-tips-1.1'

test('adaptive Shooting Tips render 1–5 cards, measured fallbacks, native text, hyperlinks and editable PPTX samples', async () => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await mkdir(directory, { recursive: true })
    const page = await browser.newPage(); await page.goto(vite.resolvedUrls!.local[0])
    for (const scenario of ['1', '2', '3', '4', '5', 'three-mixed', 'three-medium', 'three-long', 'one-long']) {
      const result = await page.evaluate(async scenario => {
        const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
        const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
        const { generateBriefPptx } = await import('/src/features/pptx/exportBrief.ts' as string)
        const { getDocument, GlobalWorkerOptions } = await import('/node_modules/pdfjs-dist/build/pdf.mjs' as string)
        GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.min.mjs'
        const f = await pdfReviewFixture('running-shoe')
        const count = scenario === 'one-long' ? 1 : scenario.startsWith('three') ? 3 : Number(scenario)
        f.product.shootingTips = Array.from({ length: count }, (_, index) => ({ id: 'shot-' + index, url: 'https://www.tiktok.com/@example/video/' + (101 + index), instruction: 'Film the supplied mesh texture up close.' }))
        if (scenario === 'three-mixed') f.product.shootingTips = [
          { id: 'both', url: 'https://www.tiktok.com/@example/video/101', instruction: 'Slowly rotate the shoe to show the mesh upper.' },
          { id: 'tip', url: '', instruction: 'Place the shoes beside a packed bag, then film a casual walking shot.' },
          { id: 'url', url: 'https://www.tiktok.com/@example/video/102', instruction: '' },
        ]
        if (scenario === 'three-medium') f.product.shootingTips[0].instruction = 'Place the shoes beside a packed bag, then move the camera slowly closer to show the supplied mesh texture and outsole details.'
        if (scenario === 'three-long' || scenario === 'one-long') f.product.shootingTips[0].instruction = 'Place the shoes beside a packed bag, then move the camera closer to show the supplied mesh upper. Keep the camera steady and frame the visible texture in natural light. Turn the shoe over to film the rubber outsole before cutting back to the complete pair. Keep the background simple so the product remains clearly visible throughout the shot.'
        const saved = JSON.stringify(f.product.shootingTips)
        const pdf = await generateBriefPdf(f.product, f.draft, f.imageUrl)
        const pptx = await generateBriefPptx(pdf, f.imageUrl)
        const document = await getDocument({ data: pdf.bytes.slice() }).promise, pdfPage = await document.getPage(1)
        const content = await pdfPage.getTextContent(), annotations = await pdfPage.getAnnotations()
        const canvas = window.document.createElement('canvas'), viewport = pdfPage.getViewport({ scale: 2 }); canvas.width = viewport.width; canvas.height = viewport.height
        await pdfPage.render({ canvas, viewport }).promise
        const cards = pdf.layout.elements.filter((e: { role?: string }) => e.role === 'shooting-tip-card') as { x: number; y: number; width: number; height: number }[]
        const fonts = pdf.layout.elements.filter((e: { kind: string; role?: string }) => e.kind === 'text' && ['reference-title', 'reference-detail'].includes(e.role!)).map((e: { run: { font: { size: number } } }) => e.run.font.size)
        return { cards, fonts, expected: f.product.shootingTips, preserved: saved === JSON.stringify(f.product.shootingTips), pages: document.numPages, page: pdf.layout.page,
          text: content.items.map((i: { str?: string }) => i.str ?? '').join(' '), links: annotations.map((a: { url?: string }) => a.url).filter(Boolean),
          png: canvas.toDataURL().split(',')[1], pdf: Array.from(pdf.bytes as Uint8Array), pptx: Array.from(new Uint8Array(await pptx.blob.arrayBuffer())) }
      }, scenario)
      assert.equal(result.pages, 1); assert.equal(result.page.width / result.page.height, 9 / 16); assert.equal(result.preserved, true)
      assert.equal(result.cards.length, result.expected.length)
      assert.equal(new Set(result.fonts).size, 1, 'no individual font shrinking')
      assert.ok(result.fonts.every((size: number) => size >= 12.5 && size <= 14 * .92))
      const rows = new Map<number, typeof result.cards>()
      for (const card of result.cards) rows.set(card.y, [...(rows.get(card.y) ?? []), card])
      const counts = [...rows.values()].map(cards => cards.length)
      const expectedRows: Record<string, number[]> = { '1': [1], '2': [2], '3': [3], '4': [2, 2], '5': [2, 2, 1] }
      if (expectedRows[scenario]) assert.deepEqual(counts, expectedRows[scenario])
      if (scenario === 'three-medium') assert.deepEqual(counts, [2, 1])
      if (scenario === 'three-long') assert.deepEqual(counts, [1, 1, 1])
      for (const cards of rows.values()) {
        assert.equal(new Set(cards.map(c => c.width)).size, 1); assert.equal(new Set(cards.map(c => c.height)).size, 1)
      }
      const zip = await JSZip.loadAsync(Buffer.from(result.pptx)), xml = await zip.file('ppt/slides/slide1.xml').async('string'), rels = await zip.file('ppt/slides/_rels/slide1.xml.rels').async('string')
      assert.equal(zip.filter((name: string) => /^ppt\/slides\/slide\d+\.xml$/.test(name)).length, 1)
      assert.equal((xml.match(/name="shooting-tip-card"/g) ?? []).length, result.expected.length)
      for (const card of result.expected) {
        if (card.instruction) {
          assert.ok(result.text.replace(/\s/g, '').includes(card.instruction.replace(/\s/g, '')))
          assert.ok(xml.replace(/<[^>]+>/g, '').replace(/\s/g, '').includes(card.instruction.replace(/\s/g, '')))
        }
        if (card.url) { assert.ok(result.links.includes(card.url)); assert.ok(rels.includes(card.url)) }
      }
      assert.ok(xml.includes('typeface="Georgia"')); assert.ok(xml.includes('typeface="Arial"'))
      await Promise.all([writeFile(directory + '/' + scenario + '.png', Buffer.from(result.png, 'base64')), writeFile(directory + '/' + scenario + '.pdf', Buffer.from(result.pdf)), writeFile(directory + '/' + scenario + '.pptx', Buffer.from(result.pptx))])
    }
  } finally { await browser.close(); await vite.close() }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { PDFDocument, PDFDict, PDFName, PDFString } from 'pdf-lib'

test('modular PDF uses measured aligned pills, prominent safe imagery and complete clickable references', async () => {
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0 } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage()
    page.setDefaultTimeout(10000)
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    for (const kind of ['running-shoe', 'skincare', 'skincare-short', 'opaque', 'square', 'no-image', 'long', 'long-image']) {
      const result = await page.evaluate(async kind => {
        const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
        const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
        const fixture = await pdfReviewFixture(kind)
        const saved = JSON.stringify(fixture)
        let artifact
        try { artifact = await generateBriefPdf(fixture.product, fixture.draft, fixture.imageUrl) }
        catch (error) {
          // Long briefs may reach capacity sooner with vertically stacked tips.
          // Explicit refusal is correct; dropping links/content is never allowed.
          if (!kind.startsWith('long') || (error as Error).name !== 'BriefOverflowError') throw error
          return { overflow: true, preserved: saved === JSON.stringify(fixture) }
        }
        const { nativeFonts } = await import('/src/features/pdf/nativeFonts.ts' as string)
        const { PDFDocument } = await import('/node_modules/.vite/deps/pdf-lib.js' as string)
        const metrics = await nativeFonts(await PDFDocument.create(), [])
        const headings = artifact.layout.elements.filter((e: { role?: string }) => e.role === 'section-heading')
        const pills = headings.map((heading: { run: { font: object; lines: string[] }; x: number; y: number; height: number; width: number; baselineOffset: number }) => {
          const value = heading.run.lines[0], m = metrics.ink(value, heading.run.font)
          return { x: heading.x, width: heading.width, height: heading.height, inkWidth: metrics.measure(value, heading.run.font),
            top: heading.baselineOffset - m.ascent, bottom: heading.height - heading.baselineOffset - m.descent }
        })
        const image = artifact.layout.elements.find((e: { kind: string }) => e.kind === 'image')
        const texts = artifact.layout.elements.filter((e: { kind: string }) => e.kind === 'text')
        const collision = image && texts.some((e: { x: number; y: number; width: number; height: number }) => image.x < e.x + e.width - .01 && e.x < image.x + image.width - .01 && image.y < e.y + e.height - .01 && e.y < image.y + image.height - .01)
        let binary = ''; for (let i = 0; i < artifact.bytes.length; i += 8192) binary += String.fromCharCode(...artifact.bytes.slice(i, i + 8192))
        const tagContent = artifact.layout.elements.find((e: { role?: string }) => e.role === 'hashtags')
        let tagInk
        if (tagContent?.run.lines.length === 1) {
          const m = metrics.ink(tagContent.run.lines[0], tagContent.run.font)
          tagInk = { top: tagContent.baselineOffset - m.ascent, bottom: tagContent.height - tagContent.baselineOffset - m.descent }
        }
        return { tagInk, base64: btoa(binary), pills, image, collision: !!collision, layout: artifact.layout, references: fixture.product.referenceUrls }
      }, kind)
      if ('overflow' in result) { assert.equal(result.preserved, true); continue }
      const pdf = await PDFDocument.load(Buffer.from(result.base64, 'base64'))
      assert.equal(pdf.getPageCount(), 1); assert.equal(pdf.getPage(0).getWidth(), 540); assert.equal(pdf.getPage(0).getHeight(), 960)
      assert.ok(result.layout.usedHeight <= 960, kind + ': ' + result.layout.usedHeight); assert.equal(result.collision, false)
      for (const pill of result.pills) { assert.equal(pill.x, 50); assert.ok(Math.abs(pill.width - pill.inkWidth) < .01); assert.ok(Math.abs(pill.top - pill.bottom) <= 2.5, 'pill text is optically centered using shared ink metrics') }
      assert.equal(new Set(result.pills.map((pill: { height: number }) => pill.height)).size, 1)
      if (kind === 'running-shoe' || kind === 'opaque') assert.ok(result.image.width >= (540 - 48) * .4)
      if (result.image && result.layout.imageState !== 'transparent') {
        const copy = result.layout.elements.filter((e: { kind: string; role?: string }) => e.kind === 'text' && ['description', 'attribute-label', 'attribute-value'].includes(e.role!))
        const top = Math.min(...copy.map((e: { y: number }) => e.y)), bottom = Math.max(...copy.map((e: { y: number; height: number }) => e.y + e.height))
        assert.ok(result.image.y >= top - .01 && result.image.y + result.image.height <= bottom + .01)
        assert.ok(Math.abs(result.image.y + result.image.height / 2 - (top + bottom) / 2) < .01)
      }
      const texts = result.layout.elements.filter((e: { kind: string }) => e.kind === 'text')
      assert.ok(!texts.some((e: { role: string }) => ['info-label', 'format', 'hook-number', 'point-number'].includes(e.role)))
      const all = texts.map((e: { run: { lines: string[] } }) => e.run.lines.join(' ')).join(' ')
      assert.ok(!all.includes('Product Description:')); assert.ok(!all.includes('Brand Requirements')); assert.ok(!all.includes('Watch video'))
      assert.equal(texts.filter((e: { role: string }) => e.role === 'hook').length, 3)
      assert.equal(texts.filter((e: { role: string }) => e.role === 'selling-point').length, 3)
      const tag = result.layout.elements.find((e: { role?: string }) => e.role === 'hashtag-heading')
      if (tag) {
        const dark = result.layout.elements.find((e: { role?: string }) => e.role === 'hashtag-label')
        const light = result.layout.elements.find((e: { role?: string }) => e.role === 'hashtag-background')
        assert.equal(dark.x, 24); assert.equal(light.x + light.width, 516)
        assert.equal(tag.run.font.size, 14); assert.equal(tag.height, result.pills[0].height)
        if (result.tagInk) {
          assert.equal(dark.height, light.height); assert.equal(dark.y, light.y)
          assert.ok(Math.abs(result.tagInk.top - result.tagInk.bottom) < .01)
          assert.ok(result.tagInk.top >= 0 && result.tagInk.bottom >= 0)
        }
      }
      const annotations = pdf.getPage(0).node.Annots()
      assert.equal(annotations?.size() ?? 0, result.references.length)
      for (let index = 0; index < result.references.length; index++) {
        const link = annotations!.lookup(index, PDFDict)
        assert.equal(link.lookup(PDFName.of('A'), PDFDict).lookup(PDFName.of('URI'), PDFString).decodeText(), result.references[index])
      }
      if (process.env.PDF_QA_DIR) { await mkdir(process.env.PDF_QA_DIR, { recursive: true }); await writeFile(process.env.PDF_QA_DIR + '/' + kind + '.pdf', Buffer.from(result.base64, 'base64')) }
    }
  } finally { await browser?.close(); await vite.close() }
})

test('Preview defaults to viewport Fit Page, contains zoom scrolling and keeps actions accessible on desktop/mobile', async () => {
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0 } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    page.setDefaultTimeout(10000)
    const origin = 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port
    await page.goto(origin)
    await page.getByRole('button', { name: 'Create New Brief', exact: true }).first().waitFor()
    await page.evaluate(async () => {
      const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
      const { saveImage } = await import('/src/features/brief/storage.ts' as string)
      const fixture = await pdfReviewFixture('running-shoe')
      await saveImage('synthetic-shoe', await (await fetch(fixture.imageUrl)).blob())
      fixture.product.image = { id: 'synthetic-shoe', name: 'Synthetic running shoe.png', type: 'image/png' }
      const now = new Date().toISOString()
      localStorage.setItem('creator-brief.workspace', JSON.stringify({ version: 1, revision: 'qa-workspace', briefs: [{ id: 'review', revision: 'qa', displayName: 'Synthetic review', createdAt: now, modifiedAt: now, stage: 'preview', brief: { version: 3, product: fixture.product, draft: fixture.draft } }] }))
    })
    await page.goto(origin + '/?review=1#/brief/review/preview')
    const paper = page.locator('.pdf-paper[data-rendered=true]'), zoom = page.getByRole('combobox', { name: 'Zoom' })
    await paper.waitFor().catch(async error => { throw new Error((await page.locator('body').innerText()) + String(error)) }); assert.equal(await zoom.inputValue(), 'page')
    await page.waitForFunction(() => { const p = document.querySelector('.pdf-paper')!.getBoundingClientRect(), v = document.querySelector('.pdf-scroll')!.getBoundingClientRect(); return p.height <= v.height && p.top >= v.top && p.bottom <= v.bottom && p.width > 100 })
    const screenshot = async (name: string) => { await page.waitForFunction(() => ![...document.querySelectorAll('button')].find(button => button.textContent === 'Export PDF')?.disabled); if (process.env.PDF_QA_DIR) { await mkdir(process.env.PDF_QA_DIR, { recursive: true }); await page.screenshot({ path: process.env.PDF_QA_DIR + '/' + name + '.png', fullPage: true }) } }
    await screenshot('workspace-desktop-fit-page')
    const artifact = await paper.getAttribute('data-pdf-url')
    const before = await page.evaluate(() => document.documentElement.scrollHeight)
    await zoom.selectOption('2')
    await page.waitForFunction(() => { const v = document.querySelector('.pdf-scroll')!; return v.scrollHeight > v.clientHeight })
    assert.ok(Math.abs(await page.evaluate(() => document.documentElement.scrollHeight) - before) < 3)
    const actions = await page.locator('.preview-actions').boundingBox(); assert.ok(actions && actions.y + actions.height <= 1000)
    await page.locator('.pdf-scroll').evaluate(el => { el.scrollTop = 350; el.scrollLeft = 80 })
    await screenshot('workspace-desktop-zoomed')
    await zoom.selectOption('width'); await page.waitForFunction(() => document.querySelector('.pdf-paper')!.getBoundingClientRect().width > 700)
    assert.equal(await paper.getAttribute('data-pdf-url'), artifact)
    await page.setViewportSize({ width: 390, height: 844 }); await zoom.selectOption('page')
    await page.waitForFunction(() => document.querySelector('.pdf-paper')!.getBoundingClientRect().width < 390)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await page.locator('.pdf-scroll').evaluate(el => { el.scrollTop = 0; el.scrollLeft = 0 })
    await page.waitForFunction(() => { const p = document.querySelector('.pdf-paper')!.getBoundingClientRect(), a = document.querySelector('.preview-actions')!.getBoundingClientRect(); return p.bottom <= a.top }).catch(async () => { throw new Error(JSON.stringify(await page.evaluate(() => Object.fromEntries(['.pdf-paper', '.pdf-scroll', '.preview-actions', '.pdf-workspace'].map(selector => [selector, document.querySelector(selector)!.getBoundingClientRect().toJSON()]))))) })
    const mobilePaper = await paper.boundingBox(), mobileActions = await page.locator('.preview-actions').boundingBox()
    assert.ok(mobilePaper && mobileActions && mobilePaper.y + mobilePaper.height <= mobileActions.y, 'mobile actions must not cover the PDF')
    await screenshot('workspace-mobile-fit-page')
    await zoom.selectOption('2'); await page.waitForFunction(() => document.querySelector('.pdf-scroll')!.scrollWidth > 390)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await screenshot('workspace-mobile-zoomed')
    assert.equal(await paper.getAttribute('data-pdf-url'), artifact)
    assert.equal(await page.getByRole('button', { name: 'Export PDF', exact: true }).isEnabled(), true)
    await page.setViewportSize({ width: 390, height: 600 }); await zoom.selectOption('page')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.preview-actions')!).position === 'static')
    await page.waitForFunction(() => { const p = document.querySelector('.pdf-paper')!.getBoundingClientRect(), a = document.querySelector('.preview-actions')!.getBoundingClientRect(); return p.bottom <= a.top })
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight), 'short mobile screens retain natural page scrolling')
  } finally { await browser?.close(); await vite.close() }
})

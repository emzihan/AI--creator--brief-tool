import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { PDFDocument, PDFDict, PDFName, PDFString } from 'pdf-lib'
import { createApiServer } from '../../server/api.ts'
import { product } from '../fixtures.ts'

test('actual PDF preview reuses bytes, preserves annotations/images, invalidates, retries and reports download initiation', async () => {
  const api = createApiServer()
  await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } })
  let browser
  try {
    await vite.listen()
    browser = await chromium.launch({ channel: 'chrome' })
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const field = (name: string) => page.getByRole('textbox', { name, exact: true })
    const ready = () => page.locator('.pdf-paper[data-rendered=true]')
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    await button('Create New Brief').click()
    await field('Product Name *').fill(product.name)
    await field('Product Description *').fill(product.description)
    await field('Selling Points *').fill(product.keywords)
    const referenceUrl = 'https://www.tiktok.com/@example/video/456'
    await field('Reference Video URL 1 (optional)').fill(referenceUrl)
    const imageData = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 200; canvas.height = 80
      const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#a32244'; ctx.fillRect(0, 0, 200, 80)
      return canvas.toDataURL('image/png').split(',')[1]
    })
    await page.locator('input[type=file]').setInputFiles({ name: 'hero.png', mimeType: 'image/png', buffer: Buffer.from(imageData, 'base64') })
    await page.getByText('hero.png', { exact: true }).waitFor()
    await button('Generate Brief →').click()
    await button('Edit Hook option 1').click()
    await field('Hook option 1').fill('Saved opening for the PDF')
    await page.getByRole('group', { name: 'Hook option 1', exact: true }).getByRole('button', { name: 'Save', exact: true }).click()
    await button('Edit Hook option 1').click()
    await field('Hook option 1').fill('UNSAVED EXCLUDED')
    await page.evaluate(() => {
      const painted: string[] = [], images: string[] = []
      Object.assign(window, { painted, images })
      const fill = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function(text, x, y, maxWidth) { painted.push(text); if (maxWidth === undefined) fill.call(this, text, x, y); else fill.call(this, text, x, y, maxWidth) }
      const draw = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function(...args: unknown[]) {
        if (args[0] instanceof HTMLImageElement) images.push(args[0].src)
        return Reflect.apply(draw, this, args)
      }
    })
    await button('Preview Brief →').click()
    await ready().waitFor()
    await page.getByText('A4 · PDF · Page 1 of 1', { exact: true }).waitFor()
    const source = await ready().getAttribute('data-pdf-url')
    const hash = await page.evaluate(async url => {
      const bytes = await (await fetch(url!)).arrayBuffer()
      return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(value => value.toString(16).padStart(2, '0')).join('')
    }, source)
    const imageAndText = await page.evaluate(() => ({ images: (window as unknown as { images: string[] }).images, painted: (window as unknown as { painted: string[] }).painted.join(' ') }))
    assert.ok(imageAndText.images.some(url => url.startsWith('blob:')))
    assert.ok(imageAndText.painted.includes('Saved opening for the PDF'))
    assert.ok(!imageAndText.painted.includes('UNSAVED EXCLUDED'))
    const beforeExport = imageAndText.painted
    const downloadReady = page.waitForEvent('download')
    await button('Export PDF').click()
    const download = await downloadReady
    const bytes = await readFile((await download.path())!)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash)
    assert.equal(await ready().getAttribute('data-pdf-url'), source)
    assert.equal(await page.evaluate(() => (window as unknown as { painted: string[] }).painted.join(' ')), beforeExport)
    await page.getByRole('status').filter({ hasText: 'Your download has been initiated.' }).waitFor()
    assert.ok(page.url().endsWith('/preview'))
    await button('Dismiss notification').click()
    assert.equal(await page.getByRole('status').filter({ hasText: 'PDF ready' }).count(), 0)
    const again = page.waitForEvent('download')
    await button('Export PDF').click(); await again
    await page.getByRole('status').filter({ hasText: 'Your download has been initiated.' }).waitFor()
    await page.getByRole('status').filter({ hasText: 'PDF ready' }).waitFor({ state: 'detached', timeout: 8000 })
    const pdf = await PDFDocument.load(bytes)
    assert.equal(pdf.getPageCount(), 1)
    assert.ok(Math.abs(pdf.getPage(0).getWidth() - 595.28) < .01)
    assert.ok(Math.abs(pdf.getPage(0).getHeight() - 841.89) < .01)
    const annotation = pdf.context.lookup(pdf.getPage(0).node.Annots()!.get(0), PDFDict)
    assert.equal(annotation.lookup(PDFName.of('A'), PDFDict).lookup(PDFName.of('URI'), PDFString).decodeText(), referenceUrl)
    const link = page.getByRole('link', { name: 'Open reference video 01 in a new tab' })
    assert.equal(await link.getAttribute('href'), referenceUrl)
    await page.context().route('https://www.tiktok.com/**', route => route.fulfill({ contentType: 'text/html', body: '<p>Test reference</p>' }))
    const popupReady = page.waitForEvent('popup'); await link.click(); const popup = await popupReady
    await popup.waitForLoadState(); assert.equal(popup.url(), referenceUrl); await popup.close()
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      const box = await ready().boundingBox(); assert.ok(box && Math.abs(box.width / box.height - 210 / 297) < .002)
    }
    await page.getByRole('combobox', { name: 'Zoom' }).selectOption('2')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    assert.equal(await page.locator('.pdf-scroll').evaluate(el => el.scrollWidth > el.clientWidth), true)
    await button('← Back to Editor').click()
    // Block obsolete generation results; the newer artifact must stay current.
    await page.evaluate(() => {
      const original = document.fonts.load.bind(document.fonts)
      let calls = 0
      let release: () => void = () => {}
      const gate = new Promise<void>(resolve => { release = resolve })
      Object.assign(window, { releasePdfFonts: release })
      document.fonts.load = async (...args) => {
        const call = ++calls
        Object.assign(window, { fontCalls: calls })
        const fonts = await original(...args)
        if (call <= 4) await gate
        return fonts
      }
    })
    await button('Preview Brief →').click()
    await page.waitForFunction(() => (window as unknown as { fontCalls: number }).fontCalls >= 4)
    await page.getByRole('status').filter({ hasText: 'Preparing your preview...' }).waitFor()
    assert.equal(await button('Export PDF').isDisabled(), true)
    await button('← Back to Editor').click()
    await button('Edit Hook option 1').click(); await field('Hook option 1').fill('Latest saved opening after invalidation')
    await page.getByRole('group', { name: 'Hook option 1', exact: true }).getByRole('button', { name: 'Save', exact: true }).click()
    await button('Preview Brief →').click()
    await ready().waitFor()
    const latestSource = await ready().getAttribute('data-pdf-url')
    assert.notEqual(latestSource, source)
    await page.evaluate(() => (window as unknown as { releasePdfFonts: () => void }).releasePdfFonts())
    assert.equal(await ready().getAttribute('data-pdf-url'), latestSource)
    const oldUrlAlive = await page.evaluate(async url => { try { return (await fetch(url!)).ok } catch { return false } }, source)
    assert.equal(oldUrlAlive, false)
    await button('← Back to Editor').click()
    await page.evaluate(() => { document.fonts.load = () => Promise.reject(new Error('Test font failure')) })
    await button('Preview Brief →').click()
    await page.getByRole('alert').filter({ hasText: 'couldn’t be prepared' }).waitFor()
    assert.equal(await button('Export PDF').isDisabled(), true)
    assert.equal(await ready().count(), 0)
    await page.evaluate(() => { delete (document.fonts as unknown as { load?: unknown }).load })
    await button('Retry').click(); await ready().waitFor()
  } finally {
    await browser?.close(); await vite.close()
    await new Promise<void>(resolve => api.close(() => resolve()))
  }
})

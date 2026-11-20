import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AddressInfo } from 'node:net'
import { chromium, type Page } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { createApiServer } from '../../server/api.ts'
import { product } from '../fixtures.ts'

function controls(page: Page) {
  return {
    button: (name: string) => page.getByRole('button', { name, exact: true }).first(),
    field: (name: string) => page.getByRole('textbox', { name, exact: true }),
    unit: (name: string) => page.getByRole('group', { name, exact: true }),
  }
}
test('Mock API workflow preserves editing, comparison, persistence and preview; rejects late and invalid responses', async () => {
  const api = createApiServer()
  await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const apiUrl = 'http://127.0.0.1:' + (api.address() as AddressInfo).port
  const vite = await createViteServer({
    server: { host: '127.0.0.1', port: 0, proxy: { '/api': apiUrl } },
  })
  let browser
  try {
    await vite.listen()
    const url = 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port
    browser = await chromium.launch(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage()
    const { button, field, unit } = controls(page)
    const pageErrors: string[] = []
    page.on('pageerror', error => pageErrors.push(error.message))
    await page.goto(url)
    await button('Create New Brief →').click()
    await field('Product Name *').fill(product.name)
    await field('Product Description *').fill(product.description)
    await field('Selling Points *').fill(product.keywords)
    const before = () => page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.current')!).brief)
    // Simulate backend failure, then retry manually using the same inputs.
    await page.route('**/api/brief', route => route.fulfill({
      status: 502, contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'GENERATION_FAILED', message: 'Mock service unavailable. Please retry.' } }),
    }))
    await button('Generate Brief →').click()
    await page.getByRole('heading', { name: 'Generation failed', exact: true }).waitFor()
    assert.equal((await before()).product.name, product.name)
    await page.unroute('**/api/brief')
    await button('Retry').click()
    await page.getByRole('heading', { name: 'Make the brief your own', exact: true }).waitFor()
    const initial = await before()
    assert.equal(initial.draft.hooks.length, 3)
    assert.equal(initial.draft.talkingPoints.length, 3)
    await field('Hook option 1').fill('Unsaved edit')
    assert.equal(await button('Regenerate Hook option 1').isDisabled(), true)
    assert.equal((await before()).draft.hooks[0].text, initial.draft.hooks[0].text)
    await unit('Hook option 1').getByRole('button', { name: 'Cancel', exact: true }).click()
    await field('Hook option 1').fill('   ')
    await unit('Hook option 1').getByRole('button', { name: 'Save', exact: true }).click()
    await unit('Hook option 1').getByRole('alert').waitFor()
    await field('Hook option 1').fill('Saved hook about the metal shade')
    await unit('Hook option 1').getByRole('button', { name: 'Save', exact: true }).click()
    await field('Pair 1 Selling Point').fill('Saved metal shade')
    await field('Pair 1 Talking Point').fill('Show the supplied metal shade detail.')
    await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).click()
    const committed = await before()
    await button('Regenerate Hook option 1').click()
    await page.getByText('Saved hook about the metal shade', { exact: true }).waitFor()
    await button('Keep Current').click()
    assert.equal(await field('Hook option 1').inputValue(), committed.draft.hooks[0].text)
    for (let i = 0; i < 2; i++) {
      const current = await before()
      await button('Regenerate Hook option 1').click()
      await button('Use New').click()
      const updated = await before()
      assert.notEqual(updated.draft.hooks[0].text, current.draft.hooks[0].text)
      assert.deepEqual(updated.draft.hooks.slice(1), current.draft.hooks.slice(1))
      assert.deepEqual(updated.draft.talkingPoints, current.draft.talkingPoints)
    }
    await button('Regenerate Pair 1').click()
    await page.getByText('Saved metal shade', { exact: true }).first().waitFor()
    await button('Use New').click()
    const accepted = await before()
    assert.deepEqual(accepted.draft.talkingPoints.slice(1), committed.draft.talkingPoints.slice(1))
    await page.reload()
    assert.equal(await field('Pair 1 Talking Point').inputValue(), accepted.draft.talkingPoints[0].talkingPoint)
    await field('Hook option 1').fill('Must stay temporary')
    await button('Visual Preview →').click()
    assert.equal(await page.getByText('Must stay temporary', { exact: true }).count(), 0)
    await page.getByText(accepted.draft.hooks[0].text, { exact: true }).waitFor()
    await button('← Back to Edit').click()
    // A malformed successful response must not replace saved content.
    await page.route('**/api/regenerate', route => route.fulfill({
      contentType: 'application/json', body: JSON.stringify({ mode: 'mock', replacement: {} }),
    }))
    await button('Regenerate Hook option 1').click()
    await page.getByRole('alert').filter({ hasText: 'invalid response' }).waitFor()
    assert.deepEqual((await before()).draft, accepted.draft)
    await page.unroute('**/api/regenerate')
    // Finish a regeneration only after navigating away. The old response cannot reopen comparison.
    let release: () => void = () => {}
    let arrived: () => void = () => {}
    let finished: () => void = () => {}
    const finishedResponse = new Promise<void>(resolve => { finished = resolve })
    const responseReady = new Promise<void>(resolve => { arrived = resolve })
    const gate = new Promise<void>(resolve => { release = resolve })
    await page.route('**/api/regenerate', async route => {
      const response = await route.fetch()
      arrived()
      await gate
      await route.fulfill({ response }).catch(() => {})
      finished()
    })
    await button('Regenerate Hook option 1').click()
    await responseReady
    await button('← Back to Input').click()
    release()
    await finishedResponse
    await page.getByRole('heading', { name: 'Tell us about your product', exact: true }).waitFor()
    assert.deepEqual((await before()).draft, accepted.draft)
    await page.unroute('**/api/regenerate')
    // Duplicate submit is locked synchronously; leaving initial generation preserves the old draft.
    let initialRelease: () => void = () => {}
    let initialArrived: () => void = () => {}
    const initialReady = new Promise<void>(resolve => { initialArrived = resolve })
    const initialGate = new Promise<void>(resolve => { initialRelease = resolve })
    let initialFinished: () => void = () => {}
    const finishedInitial = new Promise<void>(resolve => { initialFinished = resolve })
    let requestCount = 0
    await page.route('**/api/brief', async route => {
      requestCount++
      const response = await route.fetch()
      initialArrived()
      await initialGate
      await route.fulfill({ response }).catch(() => {})
      initialFinished()
    })
    await field('Color (optional)').fill('New variant')
    await page.locator('form').evaluate(form => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    await initialReady
    assert.equal(requestCount, 1)
    await button('← Back to Input').click()
    initialRelease()
    await finishedInitial
    await page.getByRole('heading', { name: 'Tell us about your product', exact: true }).waitFor()
    assert.deepEqual((await before()).draft, accepted.draft)
    assert.deepEqual(pageErrors, [])
  } finally {
    await browser?.close()
    await vite.close()
    await new Promise<void>(resolve => api.close(() => resolve()))
  }
})

test('Phase A.1 navigation, optional inputs, legacy migration, PDF data, confirmed reset and interrupted cleanup', async () => {
  const api = createApiServer()
  await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const apiUrl = 'http://127.0.0.1:' + (api.address() as AddressInfo).port
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': apiUrl } } })
  let browser
  try {
    await vite.listen()
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage({ acceptDownloads: true })
    const { button, field, unit } = controls(page)
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    const snapshot = () => page.evaluate(() => localStorage.getItem('creator-brief.current')!)
    const imageCount = () => page.evaluate(() => new Promise<number>((resolve, reject) => {
      const open = indexedDB.open('creator-brief', 1)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const request = db.transaction('images').objectStore('images').count()
        request.onsuccess = () => { resolve(request.result); db.close() }
        request.onerror = () => { reject(request.error); db.close() }
      }
    }))
    const upload = async () => {
      await page.locator('input[type=file]').setInputFiles({
        name: 'product.png', mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9Z0AAAAASUVORK5CYII=', 'base64'),
      })
      await page.getByText('product.png', { exact: true }).waitFor()
    }
    let generations = 0
    page.on('request', request => { if (request.url().endsWith('/api/brief')) generations++ })
    await button('Create New Brief →').click()
    await field('Product Name *').fill('Everyday Running Shoes')
    await field('Product Description *').fill('Lightweight running shoes designed for daily use, suitable for commuting and casual walks.')
    for (const value of ['', '   ', ', ， ; ；']) {
      await field('Selling Points *').fill(value)
      await button('Generate Brief →').click()
      await page.getByRole('alert').filter({ hasText: 'Add at least one Selling Point.' }).waitFor()
      assert.equal(generations, 0)
    }
    await field('Selling Points *').fill('Lightweight design, Everyday use, Commuting and casual walks')
    await field('Price (optional)').fill('x'.repeat(301))
    await button('Generate Brief →').click()
    await page.getByRole('alert').filter({ hasText: '300 characters' }).waitFor()
    assert.equal(generations, 0)
    await field('Price (optional)').fill('¥399 / US$55')
    await field('Color (optional)').fill('深蓝 / Navy')
    await field('Size (optional)').fill('EU 39–44')
    await upload()
    await button('Generate Brief →').click()
    await page.getByRole('heading', { name: 'Make the brief your own', exact: true }).waitFor()
    await field('Hook option 1').fill('My saved running shoe hook')
    await unit('Hook option 1').getByRole('button', { name: 'Save', exact: true }).click()
    const committed = JSON.parse(await snapshot()).brief
    assert.equal(await imageCount(), 1)
    await button('← Back to Input').click()
    assert.equal(await field('Price (optional)').inputValue(), '¥399 / US$55')
    assert.equal(await field('Color (optional)').inputValue(), '深蓝 / Navy')
    assert.equal(await field('Size (optional)').inputValue(), 'EU 39–44')
    await button('Return to Editor →').click()
    assert.equal(await field('Hook option 1').inputValue(), 'My saved running shoe hook')
    assert.equal(generations, 1)
    assert.deepEqual(JSON.parse(await snapshot()).brief, committed)
    await button('Visual Preview →').click()
    await page.getByRole('img', { name: 'Everyday Running Shoes', exact: true }).evaluate(image => (image as HTMLImageElement).decode())
    await page.evaluate(() => {
      const painted: string[] = []
      Object.assign(window, { painted })
      const original = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
        painted.push(text)
        if (maxWidth === undefined) original.call(this, text, x, y)
        else original.call(this, text, x, y, maxWidth)
      }
    })
    const downloading = page.waitForEvent('download')
    await button('Export PDF').click()
    const download = await downloading
    const { readFile } = await import('node:fs/promises')
    const { PDFDocument } = await import('pdf-lib')
    const pdf = await PDFDocument.load(await readFile((await download.path())!))
    assert.equal(pdf.getPageCount(), 1)
    const painted = await page.evaluate(() => (window as unknown as { painted: string[] }).painted.join(' '))
    assert.match(painted, /My saved running shoe hook/)
    assert.match(painted, /Price: ¥399/)
    assert.match(painted, /Color: 深蓝/)
    assert.match(painted, /Size: EU 39/)
    await button('← Back to Edit').click()
    assert.equal(await field('Hook option 1').inputValue(), 'My saved running shoe hook')
    // Emulate a saved V2 draft whose combined field cannot be safely split.
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('creator-brief.current')!)
      data.brief.version = 2
      data.brief.product.variants = 'Charcoal, Chalk · 750 ml / gift size'
      for (const key of ['price', 'color', 'size', 'keywords']) delete data.brief.product[key]
      localStorage.setItem('creator-brief.current', JSON.stringify(data))
    })
    await page.reload()
    assert.equal(await field('Hook option 1').inputValue(), 'My saved running shoe hook')
    await button('← Back to Input').click()
    assert.equal(await field('Colors/Sizes (legacy)').inputValue(), 'Charcoal, Chalk · 750 ml / gift size')
    assert.equal(await field('Color (optional)').inputValue(), '')
    assert.equal(await field('Size (optional)').inputValue(), '')
    assert.equal(await field('Selling Points *').inputValue(), '')
    await button('Return to Editor →').click()
    await button('Regenerate Hook option 1').click()
    await page.getByRole('alert').filter({ hasText: 'Add at least one Selling Point in Product Input' }).waitFor()
    assert.equal(await field('Hook option 1').inputValue(), 'My saved running shoe hook')
    await button('← Back to Input').click()
    await field('Selling Points *').fill('Lightweight design, Everyday use, Commuting and casual walks')
    await button('Return to Editor →').click()
    assert.equal(generations, 1)
    await field('Hook option 1').fill('Temporary edit kept on cancellation')
    const beforeCancel = await snapshot()
    await button('Create New Brief').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click()
    assert.equal(await field('Hook option 1').inputValue(), 'Temporary edit kept on cancellation')
    assert.equal(await snapshot(), beforeCancel)
    assert.equal(await imageCount(), 1)
    await unit('Hook option 1').getByRole('button', { name: 'Cancel', exact: true }).click()
    await button('Regenerate Hook option 1').click()
    await page.getByRole('heading', { name: 'Current Version', exact: true }).waitFor()
    await button('Create New Brief').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Replace Current Brief', exact: true }).click()
    await page.getByRole('heading', { name: 'Tell us about your product', exact: true }).waitFor()
    const reset = JSON.parse(await snapshot())
    assert.equal(reset.brief.version, 3)
    assert.equal(reset.brief.product.name, '')
    assert.equal(reset.brief.product.image, null)
    assert.equal(reset.brief.product.variants, '')
    assert.equal(reset.brief.draft, null)
    assert.equal(reset.resetPending, undefined)
    assert.equal(await imageCount(), 0)
    await page.reload()
    assert.equal(await field('Product Name *').inputValue(), '')
    assert.equal(await page.getByRole('button', { name: 'Return to Editor →', exact: true }).count(), 0)
    // Interrupt IDB cleanup. A reload must keep the reset marker and offer completion.
    await field('Product Name *').fill(product.name)
    await field('Product Description *').fill(product.description)
    await field('Selling Points *').fill(product.keywords)
    await upload()
    await button('Generate Brief →').click()
    await page.getByRole('heading', { name: 'Make the brief your own', exact: true }).waitFor()
    await page.evaluate(() => { IDBObjectStore.prototype.clear = () => { throw new Error('Simulated image cleanup failure') } })
    await button('Create New Brief').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Replace Current Brief', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'reset could not finish' }).waitFor()
    assert.equal(JSON.parse(await snapshot()).resetPending, true)
    await page.reload()
    await button('Retry Reset').click()
    await page.getByRole('heading', { name: 'Tell us about your product', exact: true }).waitFor()
    assert.equal(await imageCount(), 0)
    assert.equal(JSON.parse(await snapshot()).brief.draft, null)
    assert.equal(JSON.parse(await snapshot()).resetPending, undefined)
  } finally {
    await browser?.close()
    await vite.close()
    await new Promise<void>(resolve => api.close(() => resolve()))
  }
})

test('PDF Product Description, Color and Size occupy separate optional rows and overflow stays single-page gated', async () => {
  const api = createApiServer()
  await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: {
    host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port },
  } })
  let browser
  try {
    await vite.listen()
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage({ acceptDownloads: true })
    const { button, field, unit } = controls(page)
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    await button('Create New Brief →').click()
    await field('Product Name *').fill('Everyday Running Shoes')
    await field('Product Description *').fill('Lightweight running shoes designed for daily use, suitable for commuting and casual walks.')
    await field('Selling Points *').fill('Lightweight design, Everyday use, Commuting and casual walks')
    const cases = [
      { name: 'both', color: 'Navy blue', size: 'EU 39–44' },
      { name: 'color-only', color: '深蓝', size: '' },
      { name: 'size-only', color: '', size: 'EU 42' },
      { name: 'neither', color: '', size: '' },
    ]
    for (const entry of cases) {
      await field('Color (optional)').fill(entry.color)
      await field('Size (optional)').fill(entry.size)
      await button('Generate Brief →').click()
      await button('Visual Preview →').click()
      await page.evaluate(() => {
        const rows: { text: string; y: number }[] = []
        Object.assign(window, { pdfRows: rows })
        const original = CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
          rows.push({ text, y })
          if (maxWidth === undefined) original.call(this, text, x, y)
          else original.call(this, text, x, y, maxWidth)
        }
      })
      const downloading = page.waitForEvent('download')
      await button('Export PDF').click()
      const download = await downloading
      const { readFile, mkdir } = await import('node:fs/promises')
      const { join } = await import('node:path')
      const { PDFDocument } = await import('pdf-lib')
      const pdf = await PDFDocument.load(await readFile((await download.path())!))
      assert.equal(pdf.getPageCount(), 1)
      assert.ok(Math.abs(pdf.getPage(0).getWidth() - 595.28) < .01)
      const rows = await page.evaluate(() => (window as unknown as { pdfRows: { text: string; y: number }[] }).pdfRows)
      const description = rows.find(row => row.text.startsWith('Product Description:'))
      const color = rows.find(row => row.text.startsWith('Color:'))
      const size = rows.find(row => row.text.startsWith('Size:'))
      assert.ok(description)
      assert.equal(Boolean(color), Boolean(entry.color))
      assert.equal(Boolean(size), Boolean(entry.size))
      if (color) assert.ok(color.y > description.y)
      if (size) assert.ok(size.y > (color?.y ?? description.y))
      assert.ok(!rows.some(row => row.text.includes('Color:') && row.text.includes('Size:')))
      if (process.env.PDF_QA_DIR) {
        await mkdir(process.env.PDF_QA_DIR, { recursive: true })
        await download.saveAs(join(process.env.PDF_QA_DIR, entry.name + '.pdf'))
      }
      await button('← Back to Edit').click()
      await button('← Back to Input').click()
    }
    await button('Return to Editor →').click()
    await field('Pair 1 Talking Point').fill('Show the supplied selling point clearly in its intended context. '.repeat(180))
    await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).click()
    await button('Visual Preview →').click()
    let downloads = 0
    page.on('download', () => downloads++)
    await button('Export PDF').click()
    await page.getByRole('alert').filter({ hasText: 'too long to fit on one A4 page' }).waitFor()
    assert.equal(downloads, 0)
  } finally {
    await browser?.close()
    await vite.close()
    await new Promise<void>(resolve => api.close(() => resolve()))
  }
})

test('a blank saved image ID shows recoverable storage error after refresh instead of a stuck PDF button', async () => {
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0 } })
  let browser
  try {
    await vite.listen()
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage()
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    await page.getByRole('button', { name: 'Create New Brief →', exact: true }).waitFor()
    const { initialBrief } = await import('../../src/features/brief/model.ts')
    const { mockService } = await import('../../server/mockService.ts')
    const output = await mockService.generate({ product })
    const brief = structuredClone(initialBrief)
    brief.product = { ...brief.product, ...product, image: { id: '', name: 'product.png', type: 'image/png' } }
    brief.draft = {
      source: 'image-recovery-test',
      hooks: output.hooks.map((item, index) => ({ id: 'h-' + index, ...item })),
      talkingPoints: output.talkingPoints.map((item, index) => ({ id: 'p-' + index, ...item })),
      suggestions: [],
    }
    for (const id of ['', ' \t ']) {
      brief.product.image = { id, name: 'product.png', type: 'image/png' }
      const raw = JSON.stringify({ brief, screen: 'preview' })
      await page.evaluate(value => localStorage.setItem('creator-brief.current', value), raw)
      for (let refresh = 0; refresh < 2; refresh++) {
        await page.reload()
        await page.getByRole('heading', { name: 'Your saved brief needs attention', exact: true }).waitFor()
        assert.equal(await page.getByRole('button', { name: 'Export PDF', exact: true }).count(), 0)
        assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.current')), raw)
        await page.getByRole('button', { name: 'Retry Restore', exact: true }).click()
        assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.current')), raw)
      }
    }
    // A repaired reference lets the existing loader report a missing blob and enables export.
    brief.product.image = { id: 'repaired-image-id', name: 'product.png', type: 'image/png' }
    await page.evaluate(value => localStorage.setItem('creator-brief.current', JSON.stringify({ brief: value, screen: 'preview' })), brief)
    await page.getByRole('button', { name: 'Retry Restore', exact: true }).click()
    await page.getByRole('heading', { name: 'Your creator brief', exact: true }).waitFor()
    await page.getByRole('alert').filter({ hasText: 'saved product image couldn’t be opened' }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Export PDF', exact: true }).first().isEnabled(), true)
  } finally {
    await browser?.close()
    await vite.close()
  }
})

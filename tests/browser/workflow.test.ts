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
async function editUnit(page: Page, label: string) {
  const button = page.getByRole('button', { name: 'Edit ' + label, exact: true })
  if (await button.count()) await button.click()
}

async function contentValue(page: Page, label: string) {
  const field = page.getByRole('textbox', { name: label, exact: true })
  if (await field.count()) return field.inputValue()
  const pair = label.match(/^(Pair \d+) (Selling Point|Talking Point)$/)
  const unit = page.getByRole('group', { name: pair ? pair[1] : label, exact: true })
  return pair ? unit.locator('dd').nth(pair[2] === 'Selling Point' ? 0 : 1).innerText() : unit.locator(':scope > p').first().innerText()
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
    await button('Create a Brief').click()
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
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('Unsaved edit')
    assert.equal(await button('Regenerate Hook option 1').isDisabled(), true)
    assert.equal((await before()).draft.hooks[0].text, initial.draft.hooks[0].text)
    await unit('Hook option 1').getByRole('button', { name: 'Cancel', exact: true }).click()
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('   ')
    await unit('Hook option 1').getByRole('button', { name: 'Save', exact: true }).click()
    await unit('Hook option 1').getByRole('alert').waitFor()
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('Saved hook about the metal shade')
    await unit('Hook option 1').getByRole('button', { name: 'Save', exact: true }).click()
    await editUnit(page, 'Pair 1')
    await field('Pair 1 Selling Point').fill('Saved metal shade')
    await editUnit(page, 'Pair 1')
    await field('Pair 1 Talking Point').fill('Show the supplied metal shade detail.')
    await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).click()
    const committed = await before()
    await button('Regenerate Hook option 1').click()
    await page.getByRole('dialog').getByText('Saved hook about the metal shade', { exact: true }).waitFor()
    await button('Keep Current').click()
    assert.equal(await contentValue(page, 'Hook option 1'), committed.draft.hooks[0].text)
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
    assert.equal(await contentValue(page, 'Pair 1 Talking Point'), accepted.draft.talkingPoints[0].talkingPoint)
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('Must stay temporary')
    await button('Preview Brief →').click()
    assert.equal(await page.getByText('Must stay temporary', { exact: true }).count(), 0)
    await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    assert.ok((await page.getByRole('document', { name: 'Creator brief text alternative' }).textContent())!.includes(accepted.draft.hooks[0].text))
    await button('← Back to Editor').click()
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
    await button('Create a Brief').click()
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
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('My saved running shoe hook')
    await unit('Hook option 1').getByRole('button', { name: 'Save', exact: true }).click()
    const committed = JSON.parse(await snapshot()).brief
    assert.equal(await imageCount(), 1)
    await button('← Back to Input').click()
    assert.equal(await field('Price (optional)').inputValue(), '¥399 / US$55')
    assert.equal(await field('Color (optional)').inputValue(), '深蓝 / Navy')
    assert.equal(await field('Size (optional)').inputValue(), 'EU 39–44')
    await button('Return to Editor →').click()
    assert.equal(await contentValue(page, 'Hook option 1'), 'My saved running shoe hook')
    assert.equal(generations, 1)
    assert.deepEqual(JSON.parse(await snapshot()).brief, committed)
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
    await button('Preview Brief →').click()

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
    await button('← Back to Editor').click()
    assert.equal(await contentValue(page, 'Hook option 1'), 'My saved running shoe hook')
    // Emulate a saved V2 draft whose combined field cannot be safely split.
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('creator-brief.current')!)
      data.brief.version = 2
      data.brief.product.variants = 'Charcoal, Chalk · 750 ml / gift size'
      for (const key of ['price', 'color', 'size', 'keywords']) delete data.brief.product[key]
      localStorage.setItem('creator-brief.current', JSON.stringify(data))
    })
    await page.reload()
    assert.equal(await contentValue(page, 'Hook option 1'), 'My saved running shoe hook')
    await button('← Back to Input').click()
    assert.equal(await field('Colors/Sizes (legacy)').inputValue(), 'Charcoal, Chalk · 750 ml / gift size')
    assert.equal(await field('Color (optional)').inputValue(), '')
    assert.equal(await field('Size (optional)').inputValue(), '')
    assert.equal(await field('Selling Points *').inputValue(), '')
    await button('Return to Editor →').click()
    await button('Regenerate Hook option 1').click()
    await page.getByRole('alert').filter({ hasText: 'Add at least one Selling Point in Product Input' }).waitFor()
    assert.equal(await contentValue(page, 'Hook option 1'), 'My saved running shoe hook')
    await button('← Back to Input').click()
    await field('Selling Points *').fill('Lightweight design, Everyday use, Commuting and casual walks')
    await button('Return to Editor →').click()
    assert.equal(generations, 1)
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('Temporary edit kept on cancellation')
    const beforeCancel = await snapshot()
    await button('Create New Brief').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click()
    assert.equal(await contentValue(page, 'Hook option 1'), 'Temporary edit kept on cancellation')
    assert.equal(await snapshot(), beforeCancel)
    assert.equal(await imageCount(), 1)
    await unit('Hook option 1').getByRole('button', { name: 'Cancel', exact: true }).click()
    await button('Regenerate Hook option 1').click()
    await page.getByRole('heading', { name: 'Current Version', exact: true }).waitFor()
    await button('Close comparison').click()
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
    await button('Create a Brief').click()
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
      await button('Preview Brief →').click()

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
      await button('← Back to Editor').click()
      await button('← Back to Input').click()
    }
    await button('Return to Editor →').click()
    await editUnit(page, 'Pair 1')
    await field('Pair 1 Talking Point').fill('Show the supplied selling point clearly in its intended context. '.repeat(180))
    await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).click()
    await button('Preview Brief →').click()
    let downloads = 0
    page.on('download', () => downloads++)
    await page.getByRole('alert').filter({ hasText: 'too long to fit on one A4 page' }).waitFor()
    assert.equal(await button('Export PDF').isDisabled(), true)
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
    await page.getByRole('button', { name: 'Create a Brief', exact: true }).waitFor()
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
    await page.getByRole('heading', { name: 'Your creator brief.', exact: true }).waitFor()
    await page.getByRole('alert').filter({ hasText: 'saved product image couldn’t be opened' }).waitFor()
    await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Export PDF', exact: true }).first().isEnabled(), true)
  } finally {
    await browser?.close()
    await vite.close()
  }
})

test('Sprint 2 landing-first routes preserve drafts and images, safely resume, reset, validate and recover generation', async () => {
  const api = createApiServer()
  await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const apiUrl = 'http://127.0.0.1:' + (api.address() as AddressInfo).port
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': apiUrl } } })
  let browser
  try {
    await vite.listen()
    const url = 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage()
    const { button, field } = controls(page)
    const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.current')!).brief)
    let calls = 0
    page.on('request', request => { if (request.url().endsWith('/api/brief')) calls++ })
    await page.goto(url)
    assert.equal(await page.locator('.progress-step').count(), 0)
    await button('Create a Brief').click()
    assert.ok(page.url().endsWith('#/input'))
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 })
      const layout = await page.locator('form').evaluate(form => {
        const box = form.getBoundingClientRect()
        return { width: box.width, left: box.left, right: innerWidth - box.right,
          overflow: document.documentElement.scrollWidth > innerWidth,
          sidebars: document.querySelectorAll('aside').length, cards: form.querySelectorAll(':scope > section').length }
      })
      assert.equal(layout.overflow, false)
      assert.equal(layout.sidebars, 0)
      assert.equal(layout.cards, 3)
      assert.ok(Math.abs(layout.left - layout.right) < 1)
      assert.equal(layout.width, width === 1440 ? 800 : 343)
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.getByRole('link', { name: 'Skip to content' }).focus()
    await page.keyboard.press('Enter')
    assert.ok(page.url().endsWith('#/input'))
    // An untouched initialized form is not a meaningful saved draft.
    await button('Creator Brief home').click()
    assert.equal(await button('Create a Brief').count(), 1)
    await button('Create a Brief').click()
    await button('Generate Brief →').click()
    await page.getByRole('alert').filter({ hasText: 'Enter a product name.' }).waitFor()
    await field('Product Name *').fill(product.name)
    await field('Product Description *').fill('Small lamp')
    await field('Selling Points *').fill(product.keywords)
    await button('Add Selling Point').click()
    await field('Selling Point 2').fill('Simple switch')
    await button('Remove selling point 2').click()
    assert.equal((await snapshot()).product.keywords, product.keywords)
    await page.locator('input[type=file]').setInputFiles({ name: 'draft.png', mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9Z0AAAAASUVORK5CYII=', 'base64') })
    await page.getByText('draft.png', { exact: true }).waitFor()
    await button('Generate Brief →').click()
    await button('Add Details').click()
    assert.equal(await field('Product Description *').evaluate(el => el === document.activeElement), true)
    assert.equal(await field('Product Description *').inputValue(), 'Small lamp')
    await button('Generate Brief →').click()
    await button('Generate Anyway').click()
    await page.getByRole('heading', { name: 'Make the brief your own' }).waitFor()
    const saved = await snapshot()
    await button('Preview Brief →').click()
    await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    await page.reload()
    await page.getByRole('heading', { name: 'Your creator brief.', exact: true }).waitFor()
    assert.ok(page.url().endsWith('#/preview'))
    const previousCalls = calls
    await page.goto(url)
    await button('Continue Draft').waitFor()
    assert.equal(await page.locator('.progress-step').count(), 0)
    assert.match(await page.locator('.saved-draft-summary').innerText(), /Preview & Export/)
    assert.deepEqual(await snapshot(), saved)
    await page.reload()
    await button('Continue Draft').click()
    await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    assert.ok((await snapshot()).product.image)
    assert.equal(calls, previousCalls)
    await button('Creator Brief home').click()
    await button('Create New Brief').click()
    await button('Cancel').click()
    assert.deepEqual(await snapshot(), saved)
    await button('Continue Draft').click()
    await button('← Back to Editor').click()
    await button('← Back to Input').click()
    assert.equal(await field('Product Name *').inputValue(), product.name)
    await page.reload()
    assert.equal(await field('Product Name *').inputValue(), product.name)
    // Interrupted/transient and invalid locations always recover to safe input.
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('creator-brief.current')!)
      data.screen = 'loading'
      localStorage.setItem('creator-brief.current', JSON.stringify(data))
    })
    await page.goto(url + '#/loading')
    await field('Product Name *').waitFor()
    assert.ok(page.url().endsWith('#/input'))
    assert.deepEqual(await snapshot(), saved)
    await page.goto(url + '#/not-a-stage')
    await field('Product Name *').waitFor()
    assert.equal(calls, previousCalls)
    // Hold a genuine request, then refresh: keep draft and recover to input, not loading.
    await field('Product Description *').fill(product.description + ' More context for this draft.')
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => { release = resolve })
    await page.route('**/api/brief', async route => { await gate; await route.abort().catch(() => {}) })
    await button('Generate Brief →').click()
    await page.getByRole('status').filter({ hasText: 'Creating your brief...' }).waitFor()
    await page.reload()
    release()
    await page.unroute('**/api/brief')
    await field('Product Name *').waitFor()
    assert.deepEqual((await snapshot()).draft, saved.draft)
    // Verify actual timeout handling with an accelerated browser clock for this request only.
    await page.evaluate(() => {
      const original = AbortSignal.timeout.bind(AbortSignal)
      AbortSignal.timeout = ms => original(ms === 90_000 ? 50 : ms)
    })
    await page.route('**/api/brief', async route => {
      await new Promise(resolve => setTimeout(resolve, 200))
      await route.abort().catch(() => {})
    })
    await button('Generate Brief →').click()
    await page.getByText(/The request timed out/).waitFor()
    assert.deepEqual((await snapshot()).draft, saved.draft)
    await page.unroute('**/api/brief')
    await page.reload()
    await field('Product Name *').waitFor()
    await page.route('**/api/brief', route => route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: { code: 'GENERATION_FAILED', message: 'Please retry.' } }) }))
    await button('Generate Brief →').click()
    await page.getByRole('heading', { name: 'Generation failed', exact: true }).waitFor()
    await page.unroute('**/api/brief')
    await button('Retry').click()
    await page.getByRole('heading', { name: 'Make the brief your own' }).waitFor()
    await button('Creator Brief home').click()
    await button('Create New Brief').click()
    await button('Replace Current Brief').click()
    await field('Product Name *').waitFor()
    assert.equal(await field('Product Name *').inputValue(), '')
    assert.equal((await snapshot()).draft, null)
    assert.equal((await snapshot()).product.image, null)
    await page.reload()
    assert.equal(await field('Product Name *').inputValue(), '')
  } finally {
    await browser?.close()
    await vite.close()
    await new Promise<void>(resolve => api.close(() => resolve()))
  }
})

test('Sprint 3 read-first editor, local editing, comparison dismissal and explicit reference link saves', async () => {
  const api = createApiServer()
  await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const apiUrl = 'http://127.0.0.1:' + (api.address() as AddressInfo).port
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': apiUrl } } })
  let browser
  try {
    await vite.listen()
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
    const { button, field, unit } = controls(page)
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    await button('Create a Brief').click()
    await field('Product Name *').fill(product.name)
    await field('Product Description *').fill(product.description)
    await field('Selling Points *').fill(product.keywords)
    await button('Generate Brief →').click()
    await button('Edit Hook option 1').waitFor()
    const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.current')!).brief)
    const original = await snapshot()
    for (const label of ['Hook option 1', 'Hook option 2', 'Hook option 3', 'Pair 1', 'Pair 2', 'Pair 3']) {
      assert.equal(await unit(label).getByRole('textbox').count(), 0)
      assert.equal(await unit(label).getByRole('button', { name: 'Save', exact: true }).count(), 0)
      assert.equal(await unit(label).getByRole('button', { name: 'Cancel', exact: true }).count(), 0)
    }
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 })
      const layout = await page.locator('#main-content').evaluate(element => {
        const r = element.getBoundingClientRect()
        return { width: r.width, left: r.left, right: innerWidth - r.right, overflow: document.documentElement.scrollWidth > innerWidth, sidebars: document.querySelectorAll('aside').length }
      })
      assert.equal(layout.sidebars, 0); assert.equal(layout.overflow, false)
      assert.ok(Math.abs(layout.left - layout.right) < 1)
      assert.equal(layout.width, width === 1440 ? 860 : 343)
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
    assert.equal(await page.locator('details').evaluate(el => (el as HTMLDetailsElement).open), false)
    await page.locator('summary').click()
    assert.deepEqual(await snapshot(), original)
    await field('Must Mention').fill('Show the supplied metal shade.')
    await field('Hashtags').fill('#DeskSetup')
    await page.locator('summary').click()
    const saved = await snapshot()
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('Temporary hook')
    assert.equal(await button('Regenerate Hook option 1').isDisabled(), true)
    assert.deepEqual(await snapshot(), saved)
    await unit('Hook option 1').getByRole('button', { name: 'Cancel', exact: true }).click()
    assert.equal(await contentValue(page, 'Hook option 1'), saved.draft.hooks[0].text)
    await editUnit(page, 'Pair 1')
    await field('Pair 1 Selling Point').fill('  ')
    await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).click()
    await unit('Pair 1').getByRole('alert').waitFor()
    assert.deepEqual(await snapshot(), saved)
    await field('Pair 1 Selling Point').fill('Saved feature')
    await field('Pair 1 Talking Point').fill('  ')
    await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).click()
    await unit('Pair 1').getByRole('alert').waitFor()
    await unit('Pair 1').getByRole('button', { name: 'Cancel', exact: true }).click()
    assert.equal(await contentValue(page, 'Pair 1 Selling Point'), saved.draft.talkingPoints[0].sellingPoint)
    // An unrelated temporary edit must survive comparison opening and dismissal.
    await editUnit(page, 'Pair 2')
    await field('Pair 2 Talking Point').fill('Uncommitted pair content')
    for (const dismissal of ['Keep Current', 'Close comparison', 'Escape', 'Backdrop']) {
      await button('Regenerate Hook option 1').click()
      const modal = page.getByRole('dialog', { name: 'Compare versions' })
      await modal.waitFor()
      assert.deepEqual(await snapshot(), saved)
      assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden')
      for (let tab = 0; tab < 4; tab++) {
        await page.keyboard.press('Tab')
        assert.equal(await modal.evaluate(el => el.contains(document.activeElement)), true)
      }
      if (dismissal === 'Escape') await page.keyboard.press('Escape')
      else if (dismissal === 'Backdrop') await page.mouse.click(2, 2)
      else await modal.getByRole('button', { name: dismissal, exact: true }).click()
      await modal.waitFor({ state: 'detached' })
      assert.equal(await page.evaluate(() => document.body.style.overflow), '')
      assert.equal(await button('Regenerate Hook option 1').evaluate(el => el === document.activeElement), true)
      assert.equal(await field('Pair 2 Talking Point').inputValue(), 'Uncommitted pair content')
      assert.deepEqual(await snapshot(), saved)
    }
    await unit('Pair 2').getByRole('button', { name: 'Cancel', exact: true }).click()
    await button('Regenerate Hook option 1').click()
    await button('Use New').click()
    await unit('Hook option 1').getByRole('status').filter({ hasText: 'New version applied' }).waitFor()
    const accepted = await snapshot()
    assert.notEqual(accepted.draft.hooks[0].text, saved.draft.hooks[0].text)
    assert.deepEqual(accepted.draft.hooks.slice(1), saved.draft.hooks.slice(1))
    assert.deepEqual(accepted.draft.talkingPoints, saved.draft.talkingPoints)
    await page.setViewportSize({ width: 375, height: 1000 })
    await button('Regenerate Pair 1').click()
    const modal = page.getByRole('dialog', { name: 'Compare versions' })
    await modal.waitFor()
    assert.equal(await modal.locator('dt').filter({ hasText: 'Selling Point' }).count(), 2)
    assert.equal(await modal.evaluate(el => el.scrollWidth > el.clientWidth), false)
    await button('Use New').click()
    const pairAccepted = await snapshot()
    assert.deepEqual(pairAccepted.draft.hooks, accepted.draft.hooks)
    assert.deepEqual(pairAccepted.draft.talkingPoints.slice(1), accepted.draft.talkingPoints.slice(1))
    // Errors and loading are local; retry returns to comparison without losing content.
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => { release = resolve })
    await page.route('**/api/regenerate', async route => {
      await gate
      await route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: { code: 'GENERATION_FAILED', message: 'Try again.' } }) })
    })
    await button('Regenerate Hook option 2').click()
    await unit('Hook option 2').getByRole('status').waitFor()
    assert.equal(await button('Regenerate Hook option 2').isDisabled(), true)
    assert.equal(await page.getByRole('dialog').count(), 0)
    await button('Regenerate Hook option 3').click()
    assert.equal(await unit('Hook option 3').getByRole('status').count(), 0)
    release()
    await unit('Hook option 2').getByRole('alert').waitFor()
    assert.equal(await unit('Hook option 1').getByRole('alert').count(), 0)
    assert.deepEqual(await snapshot(), pairAccepted)
    await page.unroute('**/api/regenerate')
    await button('Regenerate Hook option 2').click()
    await button('Keep Current').click()
    await page.evaluate(() => {
      const original = AbortSignal.timeout.bind(AbortSignal)
      AbortSignal.timeout = ms => original(ms === 90_000 ? 50 : ms)
    })
    await page.route('**/api/regenerate', async route => {
      await new Promise(resolve => setTimeout(resolve, 200))
      await route.abort().catch(() => {})
    })
    await button('Regenerate Hook option 2').click()
    await unit('Hook option 2').getByRole('alert').filter({ hasText: 'timed out' }).waitFor()
    assert.deepEqual(await snapshot(), pairAccepted)
    await page.unroute('**/api/regenerate')
    await page.reload()
    assert.equal(await contentValue(page, 'Hook option 1'), accepted.draft.hooks[0].text)
    // Reference edits stay local until Save Links.
    await page.getByRole('heading', { name: 'Mock Shooting Suggestions', exact: true }).waitFor()
    assert.equal(await page.getByRole('textbox', { name: 'Reference Video URL 01', exact: true }).count(), 0)
    await button('Edit Links').click()
    await field('Reference Video URL 01').fill('not-a-url')
    await button('Save Links').click()
    await page.getByRole('group', { name: 'Edit reference links' }).getByRole('alert').waitFor()
    assert.deepEqual((await snapshot()).product.referenceUrls, pairAccepted.product.referenceUrls)
    await page.getByRole('group', { name: 'Edit reference links' }).getByRole('button', { name: 'Cancel', exact: true }).click()
    await button('Edit Links').click()
    await field('Reference Video URL 01').fill('https://www.tiktok.com/@example/video/123')
    await button('Save Links').click()
    const reference = page.getByRole('link', { name: /Reference Video 01/ })
    assert.equal(await reference.getAttribute('href'), 'https://www.tiktok.com/@example/video/123')
    assert.equal(await reference.getAttribute('target'), '_blank')
    assert.match((await reference.getAttribute('rel'))!, /noopener/)
    await page.context().route('https://www.tiktok.com/**', route => route.fulfill({ body: '<p>Test destination</p>', contentType: 'text/html' }))
    const opened = page.waitForEvent('popup')
    await reference.click()
    const popup = await opened
    await popup.waitForLoadState()
    assert.equal(popup.url(), 'https://www.tiktok.com/@example/video/123')
    await popup.close()
    await page.reload()
    await reference.waitFor()
    assert.equal(await page.getByRole('textbox', { name: 'Reference Video URL 01', exact: true }).count(), 0)
    await button('Edit Links').click()
    await field('Reference Video URL 01').fill('')
    await button('Save Links').click()
    await page.getByRole('heading', { name: 'Mock Shooting Suggestions', exact: true }).waitFor()
    assert.equal(await reference.count(), 0)
    // Export and preview must never read temporary editor text.
    await editUnit(page, 'Hook option 1')
    await field('Hook option 1').fill('UNSAVED_MUST_NOT_EXPORT')
    await page.evaluate(() => {
      const painted: string[] = []
      Object.assign(window, { painted })
      const original = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function(text, x, y, maxWidth) {
        painted.push(text)
        if (maxWidth === undefined) original.call(this, text, x, y)
        else original.call(this, text, x, y, maxWidth)
      }
    })
    await button('Preview Brief →').click()
    assert.equal(await page.getByText('UNSAVED_MUST_NOT_EXPORT', { exact: true }).count(), 0)

    const download = page.waitForEvent('download')
    await button('Export PDF').click()
    await download
    const painted = await page.evaluate(() => (window as unknown as { painted: string[] }).painted.join(' '))
    assert.ok(!painted.includes('UNSAVED_MUST_NOT_EXPORT'))
    assert.ok(painted.includes(accepted.draft.hooks[0].text))
  } finally {
    await browser?.close()
    await vite.close()
    await new Promise<void>(resolve => api.close(() => resolve()))
  }
})

test('horizontal point cards wrap long bilingual content and stack on mobile in reading and editing modes', async () => {
  const api = createApiServer()
  await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } })
  let browser
  try {
    await vite.listen()
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage()
    const { button, field, unit } = controls(page)
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    await button('Create a Brief').click()
    await field('Product Name *').fill(product.name)
    await field('Product Description *').fill(product.description)
    await field('Selling Points *').fill(product.keywords)
    await button('Generate Brief →').click()
    await button('Edit Pair 1').waitFor()
    for (const [index, text] of ['POINT 01', 'POINT 02', 'POINT 03'].entries()) {
      assert.equal(await unit('Pair ' + (index + 1)).getByRole('heading').innerText(), text)
    }
    const title = '轻巧设计 Lightweight metal shade — '.repeat(9)
    const talking = 'Show the supplied feature clearly. 展示产品细节，保持自然表达。'.repeat(20)
    await editUnit(page, 'Pair 1')
    await field('Pair 1 Selling Point').fill(title)
    await field('Pair 1 Talking Point').fill(talking)
    await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).click()
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 })
      for (const editing of [false, true]) {
        if (editing) await editUnit(page, 'Pair 1')
        const layout = await unit('Pair 1').locator('.point-split').evaluate(split => {
          const [a, b] = [...split.children].map(child => child.getBoundingClientRect())
          return { a: { x: a.x, y: a.y, width: a.width, bottom: a.bottom }, b: { x: b.x, y: b.y, width: b.width },
            overflow: split.scrollWidth > split.clientWidth || document.documentElement.scrollWidth > innerWidth,
            background: getComputedStyle(split.children[0]).backgroundColor }
        })
        assert.equal(layout.overflow, false)
        assert.equal(layout.background, 'rgb(233, 250, 248)')
        if (width === 1440) { assert.equal(layout.a.y, layout.b.y); assert.ok(Math.abs(layout.a.width / layout.b.width - 3 / 7) < .01) }
        else assert.ok(layout.b.y >= layout.a.bottom)
        if (editing) {
          assert.equal(await unit('Pair 1').getByRole('button', { name: 'Save', exact: true }).count(), 1)
          await unit('Pair 1').getByRole('button', { name: 'Cancel', exact: true }).click()
        }
      }
      assert.equal(await contentValue(page, 'Pair 1 Selling Point'), title.trim())
      assert.equal(await contentValue(page, 'Pair 1 Talking Point'), talking)
    }
  } finally {
    await browser?.close(); await vite.close()
    await new Promise<void>(resolve => api.close(() => resolve()))
  }
})

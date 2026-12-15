import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { createApiServer } from '../../server/api.ts'
import { initialBrief } from '../../src/features/brief/model.ts'

test('multi-brief management isolates saved content/images/PDFs, protects unsaved edits and handles deletion/conflicting tabs', async () => {
  const api = createApiServer(); await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } })
  let browser
  try {
    await vite.listen(); const url = 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port
    browser = await chromium.launch({ channel: 'chrome' }); const context = await browser.newContext(); const page = await context.newPage()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const field = (name: string) => page.getByRole('textbox', { name, exact: true })
    const snapshot = async () => { await page.waitForFunction(() => document.querySelector('[data-saving=true]') === null); return page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!)) }
    const id = () => page.url().split('#/brief/')[1]?.split('/')[0]
    const imageCount = () => page.evaluate(() => new Promise<number>((resolve, reject) => { const open = indexedDB.open('creator-brief', 1); open.onsuccess = () => { const db = open.result; const req = db.transaction('images').objectStore('images').count(); req.onsuccess = () => { resolve(req.result); db.close() }; req.onerror = () => reject(req.error) } }))
    await page.goto(url); await button('My Briefs').click(); await page.getByRole('heading', { name: 'No briefs yet', exact: true }).waitFor()
    assert.equal(await page.locator('.progress-step').count(), 0)
    await button('New Brief').click(); await field('Product Name *').waitFor(); await button('My Briefs').click()
    assert.equal((await snapshot()).briefs.length, 0)
    await button('New Brief').click(); const firstId = id()
    await field('Product Name *').fill('Original Product'); await field('Product Description *').fill('A desk lamp with a metal shade and simple switch for reading at home.'); await field('Selling Points *').fill('Metal shade; Simple switch')
    await page.locator('input[type=file]').setInputFiles({ name: 'original.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9Z0AAAAASUVORK5CYII=', 'base64') }); await page.getByText('original.png', { exact: true }).waitFor()
    await button('Generate Brief →').click(); await button('Edit Hook option 1').click(); await field('Hook option 1').fill('Original saved opening')
    await page.getByRole('group', { name: 'Hook option 1', exact: true }).getByRole('button', { name: 'Save', exact: true }).click()
    await button('Edit Hook option 1').click(); await field('Hook option 1').fill('DO NOT COPY THIS EDIT')
    await button('My Briefs').click(); await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click(); assert.equal(await field('Hook option 1').inputValue(), 'DO NOT COPY THIS EDIT')
    await button('My Briefs').click(); await button('Discard Changes').click(); await page.getByRole('heading', { name: 'My Briefs', exact: true }).waitFor()
    const beforeView = (await snapshot()).briefs[0].modifiedAt
    await button('Open Brief: Original Product').click(); await button('My Briefs').click(); assert.equal((await snapshot()).briefs[0].modifiedAt, beforeView)
    await button('Actions for Original Product').click(); await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click()
    await button('Edit Hook option 1').waitFor(); const copyId = id(); assert.notEqual(copyId, firstId)
    let records = (await snapshot()).briefs
    assert.equal(records.length, 2); assert.equal(records.find((r: { id: string }) => r.id === copyId).displayName, 'Original Product (Copy)')
    assert.equal(records.find((r: { id: string }) => r.id === copyId).brief.product.name, 'Original Product')
    assert.equal(await imageCount(), 1)
    await page.locator('summary').click(); await page.getByRole('img', { name: 'Original Product', exact: true }).waitFor()
    await button('Edit Hook option 1').click(); await field('Hook option 1').fill('Independent copy opening')
    await page.getByRole('group', { name: 'Hook option 1', exact: true }).getByRole('button', { name: 'Save', exact: true }).click()
    await button('Preview Brief →').click(); await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    const copyPdf = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    await button('My Briefs').click(); await button('Open Brief: Original Product').click()
    assert.equal(await page.getByRole('group', { name: 'Hook option 1', exact: true }).locator(':scope > p').first().innerText(), 'Original saved opening')
    await button('Preview Brief →').click(); await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    assert.notEqual(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), copyPdf)
    await button('My Briefs').click()
    for (const width of [1440, 375]) { await page.setViewportSize({ width, height: 1000 }); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false) }
    await button('Actions for Original Product (Copy)').focus(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('End'); await page.keyboard.press('Escape')
    assert.equal(await button('Actions for Original Product (Copy)').evaluate(el => el === document.activeElement), true)
    await button('Actions for Original Product').click(); await page.getByRole('menuitem', { name: 'Delete', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click(); assert.equal((await snapshot()).briefs.length, 2)
    await button('Actions for Original Product').click(); await page.getByRole('menuitem', { name: 'Delete', exact: true }).click(); await button('Delete Brief').click()
    await page.getByRole('status').filter({ hasText: 'Brief deleted' }).waitFor(); assert.equal(await imageCount(), 1)
    await button('Open Brief: Original Product (Copy)').click(); await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    await button('← Back to Editor').click(); await button('← Back to Input').click()
    await page.locator('input[type=file]').setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9Z0AAAAASUVORK5CYII=', 'base64') }); await page.getByText('replacement.png', { exact: true }).waitFor()
    await button('My Briefs').click(); assert.equal(await imageCount(), 2)
    await page.goto(url); await button('Continue Last Brief').click(); assert.ok(page.url().includes(copyId!))
    const other = await context.newPage(); await other.goto(page.url()); if (await other.getByRole('button', { name: '← Back to Input', exact: true }).count()) await other.getByRole('button', { name: '← Back to Input', exact: true }).click()
    await other.getByRole('textbox', { name: 'Product Name *', exact: true }).fill('Updated in another tab')
    await page.getByRole('alert').filter({ hasText: 'workspace changed in another tab' }).waitFor()
    records = (await snapshot()).briefs; assert.equal(records[0].brief.product.name, 'Updated in another tab')
    await other.close(); await button('Reload Workspace').click(); await button('My Briefs').click()
    const displayName = (await snapshot()).briefs[0].displayName
    await button('Actions for ' + displayName).click(); await page.getByRole('menuitem', { name: 'Delete', exact: true }).click(); await button('Delete Brief').click()
    await page.getByRole('heading', { name: 'No briefs yet', exact: true }).waitFor(); assert.equal((await snapshot()).briefs.length, 0)
  } finally { await browser?.close(); await vite.close(); await new Promise<void>(resolve => api.close(() => resolve())) }
})

test('browser migration preserves legacy image and generated content, is idempotent and blocks invalid snapshots without loss', async () => {
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0 } }); let browser
  try {
    await vite.listen(); const url = 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port
    browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage(); await page.goto(url)
    await page.getByRole('button', { name: 'Create New Brief', exact: true }).waitFor()
    const brief = structuredClone(initialBrief); brief.product.name = 'Legacy Product'; brief.product.description = 'A product supplied for use at home'; brief.product.keywords = 'Feature'
    brief.product.image = { id: 'legacy-image', name: 'legacy.png', type: 'image/png' }
    brief.draft = { source: 'legacy', hooks: [1, 2, 3].map(i => ({ id: 'h' + i, text: 'Saved legacy hook ' + i })), talkingPoints: [1, 2, 3].map(i => ({ id: 'p' + i, sellingPoint: 'Feature', talkingPoint: 'Saved explanation' })), suggestions: [] }
    const raw = JSON.stringify({ brief, screen: 'preview' })
    await page.evaluate(async raw => {
      localStorage.removeItem('creator-brief.workspace'); localStorage.setItem('creator-brief.current', raw)
      await new Promise<void>((resolve, reject) => { const open = indexedDB.open('creator-brief', 1); open.onupgradeneeded = () => open.result.createObjectStore('images'); open.onerror = () => reject(open.error); open.onsuccess = () => { const db = open.result; const tx = db.transaction('images', 'readwrite'); tx.objectStore('images').put(new Blob(['legacy'], { type: 'image/png' }), 'legacy-image'); tx.oncomplete = () => { db.close(); resolve() } } })
    }, raw)
    await page.reload(); await page.getByRole('button', { name: 'Continue Last Brief', exact: true }).waitFor()
    const records = await page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs)
    assert.equal(records.length, 1); assert.equal(records[0].stage, 'preview'); assert.equal(records[0].brief.product.image.id, 'legacy-image')
    await page.reload(); await page.getByRole('button', { name: 'Continue Last Brief', exact: true }).waitFor()
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs[0].id), records[0].id)
    assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.current')), raw)
    await page.evaluate(() => { localStorage.removeItem('creator-brief.workspace'); localStorage.setItem('creator-brief.current', '{corrupt') }); await page.reload()
    await page.getByRole('heading', { name: 'Your saved brief needs attention', exact: true }).waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.current')), '{corrupt')
    await page.evaluate(raw => localStorage.setItem('creator-brief.current', raw), raw); await page.getByRole('button', { name: 'Retry Restore', exact: true }).click()
    await page.getByRole('button', { name: 'Continue Last Brief', exact: true }).waitFor()
  } finally { await browser?.close(); await vite.close() }
})

test('switching brief IDs rejects stale generation/regeneration; quota failures keep saved data and allow retry', async () => {
  const api = createApiServer(); await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const field = (name: string) => page.getByRole('textbox', { name, exact: true })
    const snapshot = async () => { await page.waitForFunction(() => document.querySelector('[data-saving=true]') === null); return page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs) }
    async function create(name: string) {
      await button('Create New Brief').click(); await field('Product Name *').fill(name)
      await field('Product Description *').fill('A desk lamp with a metal shade for reading at home each evening.'); await field('Selling Points *').fill('Metal shade')
      await button('Generate Brief →').click(); await button('Edit Hook option 1').waitFor()
    }
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    await create('First'); await create('Second')
    const original = await snapshot()
    let release: () => void = () => {}, arrived: () => void = () => {}, finished: () => void = () => {}
    const gate = new Promise<void>(resolve => { release = resolve }), ready = new Promise<void>(resolve => { arrived = resolve }), done = new Promise<void>(resolve => { finished = resolve })
    await page.route('**/api/regenerate', async route => { const response = await route.fetch(); arrived(); await gate; await route.fulfill({ response }).catch(() => {}); finished() })
    await button('Regenerate Hook option 1').click(); await ready
    await button('My Briefs').click(); await button('Open Brief: First').click(); release(); await done
    assert.equal(await page.getByRole('dialog').count(), 0)
    assert.deepEqual((await snapshot()).map((r: { brief: unknown }) => r.brief), original.map((r: { brief: unknown }) => r.brief))
    await page.unroute('**/api/regenerate')
    await button('Create New Brief').click(); await field('Product Name *').fill('Third'); await field('Product Description *').fill('A third product supplied for reading at home in a room.'); await field('Selling Points *').fill('Feature')
    let releaseInitial: () => void = () => {}, arrivedInitial: () => void = () => {}, finishedInitial: () => void = () => {}
    const gateInitial = new Promise<void>(resolve => { releaseInitial = resolve }), readyInitial = new Promise<void>(resolve => { arrivedInitial = resolve }), doneInitial = new Promise<void>(resolve => { finishedInitial = resolve })
    await page.route('**/api/brief', async route => { const response = await route.fetch(); arrivedInitial(); await gateInitial; await route.fulfill({ response }).catch(() => {}); finishedInitial() })
    await button('Generate Brief →').click(); await readyInitial; await button('My Briefs').click(); await button('Open Brief: First').click(); releaseInitial(); await doneInitial
    const after = await snapshot(); assert.equal(after.find((r: { displayName: string }) => r.displayName === 'Third').brief.draft, null)
    assert.deepEqual(after.find((r: { displayName: string }) => r.displayName === 'First').brief, original.find((r: { displayName: string }) => r.displayName === 'First').brief)
    await page.evaluate(() => {
      Object.assign(window, { originalSetItem: Storage.prototype.setItem })
      Storage.prototype.setItem = function(key, value) { if (key === 'creator-brief.workspace') throw new DOMException('Test quota', 'QuotaExceededError'); (window as unknown as { originalSetItem: typeof Storage.prototype.setItem }).originalSetItem.call(this, key, value) }
    })
    await button('Edit Hook option 1').click(); await field('Hook option 1').fill('Recover this saved edit')
    await page.getByRole('group', { name: 'Hook option 1', exact: true }).getByRole('button', { name: 'Save', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'Browser storage is full' }).waitFor()
    assert.equal(await page.getByRole('group', { name: 'Hook option 1', exact: true }).getByRole('status').count(), 0)
    assert.notEqual((await snapshot()).find((r: { displayName: string }) => r.displayName === 'First').brief.draft.hooks[0].text, 'Recover this saved edit')
    await page.evaluate(() => { Storage.prototype.setItem = (window as unknown as { originalSetItem: typeof Storage.prototype.setItem }).originalSetItem })
    await button('Retry Save').click()
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs.some((r: { brief: { draft?: { hooks: { text: string }[] } } }) => r.brief.draft?.hooks[0].text === 'Recover this saved edit'))
  } finally { await browser?.close(); await vite.close(); await new Promise<void>(resolve => api.close(() => resolve())) }
})

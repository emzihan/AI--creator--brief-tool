import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { chromium, type Page } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { createApiServer } from '../../server/api.ts'

async function seed(page: Page, origin: string) {
  page.setDefaultTimeout(15000)
  await page.goto(origin)
  await page.getByRole('button', { name: 'Create New Brief', exact: true }).first().waitFor()
  await page.evaluate(async () => {
    const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
    const fixture = await pdfReviewFixture('running-shoe')
    // Deliberately keep a legacy requirement: it must survive, but stay inert.
    fixture.product.mustMention = 'LEGACY REQUIREMENT — DO NOT DISPLAY OR SEND'
    const { saveImage } = await import('/src/features/brief/storage.ts' as string)
    await saveImage('polish-shoe', await (await fetch(fixture.imageUrl)).blob())
    fixture.product.image = { id: 'polish-shoe', name: 'Synthetic shoe.png', type: 'image/png' }
    const now = new Date().toISOString()
    localStorage.setItem('creator-brief.workspace', JSON.stringify({ version: 1, revision: 'polish-qa', briefs: [{ id: 'polish', revision: 'saved', displayName: 'Synthetic review', createdAt: now, modifiedAt: now, stage: 'preview', brief: { version: 3, product: fixture.product, draft: fixture.draft } }] }))
  })
  await page.goto(origin + '/?polish=1#/brief/polish/preview')
  await page.locator('.pdf-paper[data-rendered=true]').waitFor()
}

test('viewer supports pointer-centered Ctrl/Cmd wheel, bounded pinch, Space-drag and ordinary scrolling without changing its artifact', async () => {
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0 } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    await seed(page, 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    const paper = page.locator('.pdf-paper'), viewer = page.locator('.pdf-scroll'), zoom = page.getByRole('combobox', { name: 'Zoom' })
    const source = await paper.getAttribute('data-pdf-url')
    const original = await page.evaluate(() => ({ scale: visualViewport!.scale, dpr: devicePixelRatio, y: scrollY }))
    await zoom.selectOption('1.5')
    await viewer.evaluate(el => { el.scrollTop = 150 })
    const rect = await viewer.boundingBox(); assert.ok(rect)
    const pointer = { x: rect.x + rect.width / 2, y: rect.y + rect.height * .45 }
    const coordinate = () => paper.evaluate((el, point) => { const r = el.getBoundingClientRect(); return { x: (point.x - r.left) / r.width, y: (point.y - r.top) / r.height } }, pointer)
    await page.mouse.move(pointer.x, pointer.y)
    for (const key of ['Control', 'Meta']) {
      const before = await coordinate(), prior = await zoom.inputValue()
      await page.keyboard.down(key); await page.mouse.wheel(0, -90); await page.keyboard.up(key)
      await page.waitForFunction(value => document.querySelector<HTMLSelectElement>('select')!.value !== value, prior)
      await page.waitForFunction(point => { const p = document.querySelector('.pdf-paper')!.getBoundingClientRect(); return Math.abs((point.x - p.left) / p.width - point.rx) < .003 && Math.abs((point.y - p.top) / p.height - point.ry) < .003 }, { ...pointer, rx: before.x, ry: before.y })
      const after = await coordinate(); assert.ok(Math.abs(before.x - after.x) < .003); assert.ok(Math.abs(before.y - after.y) < .003)
    }
    // Safari-style gesture events use the same bounded, viewer-only zoom path.
    await zoom.selectOption('1')
    const pinch = await viewer.evaluate((el, point) => {
      const gesture = (type: string, scale: number) => {
        const event = new Event(type, { bubbles: true, cancelable: true })
        Object.assign(event, { scale, clientX: point.x, clientY: point.y })
        el.dispatchEvent(event); return event.defaultPrevented
      }
      return [gesture('gesturestart', 1), gesture('gesturechange', 1.25), gesture('gestureend', 1.25)]
    }, pointer)
    assert.deepEqual(pinch, [true, true, true]); await page.waitForFunction(() => Number(document.querySelector<HTMLSelectElement>('select')!.value) === 1.25)
    // Pinch-equivalent Ctrl-wheel must stop at the explicit bounds.
    await zoom.selectOption('4'); await page.keyboard.down('Control'); await page.mouse.wheel(0, -1000); await page.keyboard.up('Control')
    assert.equal(Number(await zoom.inputValue()), 4)
    await zoom.selectOption('0.25'); await page.keyboard.down('Control'); await page.mouse.wheel(0, 1000); await page.keyboard.up('Control')
    assert.equal(Number(await zoom.inputValue()), .25)
    const defaultBehavior = await page.evaluate(() => {
      const inside = new WheelEvent('wheel', { ctrlKey: true, deltaY: 0, cancelable: true, bubbles: true })
      const normal = new WheelEvent('wheel', { deltaY: 5, cancelable: true, bubbles: true })
      const outside = new WheelEvent('wheel', { ctrlKey: true, deltaY: 0, cancelable: true, bubbles: true })
      document.querySelector('.pdf-scroll')!.dispatchEvent(inside); document.querySelector('.pdf-scroll')!.dispatchEvent(normal); document.querySelector('.preview-heading')!.dispatchEvent(outside)
      return { inside: inside.defaultPrevented, normal: normal.defaultPrevented, outside: outside.defaultPrevented }
    })
    assert.deepEqual(defaultBehavior, { inside: true, normal: false, outside: false })
    await zoom.selectOption('3'); await viewer.evaluate(el => { el.scrollTop = 220; el.scrollLeft = 100 })
    await viewer.focus(); await page.mouse.move(pointer.x, pointer.y)
    const panStart = await viewer.evaluate(el => ({ x: el.scrollLeft, y: el.scrollTop }))
    await page.keyboard.down('Space'); await page.mouse.down(); await page.mouse.move(pointer.x - 90, pointer.y - 70, { steps: 6 }); await page.mouse.up(); await page.keyboard.up('Space')
    const panEnd = await viewer.evaluate(el => ({ x: el.scrollLeft, y: el.scrollTop }))
    assert.ok(Math.abs(panEnd.x - panStart.x - 90) <= 2); assert.ok(Math.abs(panEnd.y - panStart.y - 70) <= 2)
    assert.equal(await viewer.evaluate(el => el.classList.contains('pdf-is-panning')), false)
    const prior = await zoom.inputValue(), scroll = panEnd.y
    await page.mouse.wheel(0, 100); await page.waitForFunction(value => document.querySelector('.pdf-scroll')!.scrollTop > value, scroll)
    assert.equal(await zoom.inputValue(), prior)
    const formSpace = await zoom.evaluate(el => { const event = new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }); el.dispatchEvent(event); return event.defaultPrevented })
    assert.equal(formSpace, false)
    assert.deepEqual(await page.evaluate(() => ({ scale: visualViewport!.scale, dpr: devicePixelRatio, y: scrollY })), original)
    assert.equal(await paper.getAttribute('data-pdf-url'), source)
    if (process.env.PDF_QA_DIR) { await mkdir(process.env.PDF_QA_DIR, { recursive: true }); await page.screenshot({ path: process.env.PDF_QA_DIR + '/workspace-pointer-zoom-and-pan.png', fullPage: true }) }
    await page.setViewportSize({ width: 390, height: 844 }); await zoom.selectOption('page')
    assert.equal(await viewer.evaluate(el => getComputedStyle(el).touchAction), 'auto')
    const touchPrevented = await viewer.evaluate(el => { const event = new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true, cancelable: true }); el.dispatchEvent(event); return event.defaultPrevented })
    assert.equal(touchPrevented, false)
  } finally { await browser?.close(); await vite.close() }
})

test('legacy Must Mention survives refresh and edits but is absent from UI, PDF text and generation/regeneration payloads', async () => {
  const api = createApiServer(); await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage()
    await seed(page, 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs[0].brief.product)
    assert.equal((await stored()).mustMention, 'LEGACY REQUIREMENT — DO NOT DISPLAY OR SEND')
    assert.ok(!(await page.locator('body').innerText()).includes('LEGACY REQUIREMENT'))
    await page.getByRole('button', { name: '← Back to Editor', exact: true }).click(); await page.locator('summary').click()
    assert.equal(await page.getByRole('textbox', { name: /Must Mention/ }).count(), 0)
    await page.getByRole('textbox', { name: 'Hashtags', exact: true }).fill('#Preserved #Edited')
    await page.waitForFunction(() => document.querySelector('[data-saving=true]') === null)
    const request = page.waitForRequest(request => request.url().endsWith('/api/regenerate'))
    await page.getByRole('button', { name: 'Regenerate Hook option 1', exact: true }).click()
    assert.ok(!('mustMention' in (await request).postDataJSON().product))
    await page.getByRole('button', { name: 'Keep Current', exact: true }).click()
    await page.getByRole('button', { name: '← Back to Input', exact: true }).click()
    assert.equal(await page.getByRole('textbox', { name: /Must Mention/ }).count(), 0)
    await page.getByRole('textbox', { name: 'Product Description *', exact: true }).fill('Lightweight running shoes with a mesh upper and rubber outsole, made for everyday commuting and casual walks.')
    const generation = page.waitForRequest(request => request.url().endsWith('/api/brief'))
    await page.getByRole('button', { name: 'Generate Brief →', exact: true }).click()
    assert.ok(!('mustMention' in (await generation).postDataJSON().product))
    await page.getByRole('button', { name: 'Preview Brief →', exact: true }).waitFor()
    await page.reload(); await page.getByRole('button', { name: 'Preview Brief →', exact: true }).waitFor()
    assert.equal((await stored()).mustMention, 'LEGACY REQUIREMENT — DO NOT DISPLAY OR SEND'); assert.equal((await stored()).hashtags, '#Preserved #Edited')
  } finally { await browser?.close(); await vite.close(); await new Promise<void>(resolve => api.close(() => resolve())) }
})

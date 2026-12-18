import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { chromium, type Page } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { createApiServer } from '../../server/api.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const ready = async (page: Page) => { await page.locator('.pdf-paper[data-rendered=true]').waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('button')].find(el => el.textContent === 'Export PDF')?.disabled) }
async function colorHex(page: Page, role: string) {
  const input = page.getByRole('textbox', { name: role + ' Color HEX' })
  if (!await input.isVisible()) await button(page, 'Edit ' + role.toLowerCase() + ' color').click()
  return input
}
const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs)
const design = async (page: Page, id = 'design-a') => (await state(page)).find((r: { id: string }) => r.id === id).brief.design
async function seed(page: Page, origin: string, wait = true) {
  page.setDefaultTimeout(20000); await page.goto(origin); await button(page, 'Create New Brief').first().waitFor()
  await page.evaluate(async () => {
    const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
    const { saveImage } = await import('/src/features/brief/storage.ts' as string)
    const fixture = await pdfReviewFixture('running-shoe')
    await saveImage('design-image', await (await fetch(fixture.imageUrl)).blob())
    fixture.product.image = { id: 'design-image', name: 'Product.png', type: 'image/png' }
    const brief = { version: 3, product: fixture.product, draft: fixture.draft }
    const record = (id: string, displayName: string, data: unknown) => ({ id, displayName, brief: data, stage: 'preview', revision: id, createdAt: '2025-01-01T00:00:00.000Z', modifiedAt: '2025-01-01T00:00:00.000Z' })
    localStorage.setItem('creator-brief.workspace', JSON.stringify({ version: 1, revision: 'design-qa', briefs: [record('design-a', 'Original', brief), record('design-b', 'Second', { ...structuredClone(brief), design: { version: 1, mode: 'manual', colors: ['#284C93'], softness: 80, imageId: 'design-image' } })] }))
  })
  await page.goto(origin + '/?design=1#/brief/design-a/preview'); if (wait) await ready(page)
}
async function setup() {
  const api = createApiServer(); await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } })
  await vite.listen(); const browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
  return { page, origin: 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port, close: async () => { await browser.close(); await vite.close(); await new Promise<void>(resolve => api.close(() => resolve())) } }
}

test('Edit Design validates palette controls, persists per brief, survives regeneration/image changes and duplicates independently', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin)
    assert.equal(await page.getByRole('complementary', { name: 'Edit Design' }).count(), 0)
    assert.equal((await state(page))[0].modifiedAt, '2025-01-01T00:00:00.000Z')
    const source = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    await button(page, 'Edit Design').click(); const panel = page.getByRole('complementary', { name: 'Edit Design' })
    const paperBox = await page.locator('.pdf-paper').boundingBox(), panelBox = await panel.boundingBox()
    assert.ok(paperBox && panelBox && paperBox.x + paperBox.width <= panelBox.x)
    assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), source)
    const hex = await colorHex(page, 'Primary'), old = await design(page)
    await hex.fill('#GGGGGG'); await page.getByRole('heading', { name: 'Color Palette', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: '3- or 6-digit' }).waitFor()
    assert.deepEqual(await design(page), old); assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), source)
    await hex.fill('#235C55'); assert.equal(await button(page, 'Export PDF').isDisabled(), true)
    assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), source); await ready(page)
    assert.equal((await design(page)).mode, 'manual')
    await panel.locator('input[type=color]').first().evaluate(el => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, '#5945a3')
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await ready(page); assert.equal((await design(page)).colors[0], '#5945A3')
    while ((await design(page)).colors.length > 1) { const role = (await design(page)).colors.length === 3 ? 'Accent' : 'Secondary'; await colorHex(page, role); await button(page, 'Remove ' + role.toLowerCase() + ' color').click(); await ready(page) }
    assert.equal(await page.getByRole('button', { name: 'Remove primary color', exact: true }).count(), 0)
    await button(page, '+ Add Color').click(); await button(page, '+ Add Color').click(); await ready(page)
    assert.equal((await design(page)).colors.length, 3); assert.equal(await button(page, '+ Add Color').count(), 0)
    await (await colorHex(page, 'Secondary')).fill('aBc'); await page.getByRole('heading', { name: 'Color Palette', exact: true }).click(); await ready(page)
    assert.equal((await design(page)).colors[1], '#AABBCC')
    assert.equal(await panel.locator('.design-swatch-control').count(), 4); assert.equal(await panel.locator('.design-base').count(), 1)
    const slider = page.getByRole('slider', { name: 'Background Softness' }); await slider.focus()
    for (let i = 0; i < 3; i++) await slider.press('ArrowRight')
    await ready(page); assert.equal((await design(page)).softness, 80)
    const manual = await design(page), beforeNoop = (await state(page))[0].modifiedAt
    await (await colorHex(page, 'Primary')).fill(manual.colors[0]); await page.getByRole('heading', { name: 'Color Palette', exact: true }).click()
    await ready(page); assert.equal((await state(page))[0].modifiedAt, beforeNoop)
    await button(page, 'Edit primary color').click()
    if (process.env.DESIGN_QA_DIR) { await mkdir(process.env.DESIGN_QA_DIR, { recursive: true }); await page.screenshot({ path: process.env.DESIGN_QA_DIR + '/desktop-panel.png', fullPage: true })
      const pdf = await page.evaluate(async () => { const url = document.querySelector<HTMLElement>('.pdf-paper')!.dataset.pdfUrl!; const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer()); let binary = ''; for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.slice(i, i + 8192)); return btoa(binary) })
      await writeFile(process.env.DESIGN_QA_DIR + '/custom-palette.pdf', Buffer.from(pdf, 'base64')) }
    await button(page, 'Done').click(); assert.equal(await panel.count(), 0)
    await page.reload(); await ready(page); assert.deepEqual(await design(page), manual)
    await button(page, '← Back to Editor').click(); await button(page, 'Regenerate Hook option 1').click(); await button(page, 'Use New').click()
    await button(page, 'Preview Brief →').click(); await ready(page); assert.deepEqual(await design(page), manual)
    await button(page, '← Back to Editor').click(); await button(page, '← Back to Input').click()
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 100; c.height = 100; const ctx = c.getContext('2d')!; ctx.fillStyle = '#278B57'; ctx.fillRect(0, 0, 100, 100); return c.toDataURL().split(',')[1] })
    await page.locator('input[type=file]').setInputFiles({ name: 'Green.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
    await page.getByText('Green.png', { exact: true }).waitFor(); await button(page, 'Return to Editor →').click(); await button(page, 'Preview Brief →').click(); await ready(page)
    assert.deepEqual((await design(page)).colors, manual.colors)
    await button(page, 'Edit Design').click(); await button(page, 'Reset to Auto').click(); await ready(page)
    assert.equal((await design(page)).mode, 'auto'); assert.deepEqual((await design(page)).colors, ['#278B57']); assert.equal((await design(page)).softness, 80)
    await (await colorHex(page, 'Primary')).fill('#8E3457'); await ready(page)
    const original = await design(page)
    await button(page, 'Close Edit Design').click(); await button(page, 'My Briefs').click()
    await button(page, 'Actions for Original').click(); await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click()
    await button(page, 'Preview Brief →').click(); await ready(page)
    const duplicateId = page.url().split('#/brief/')[1].split('/')[0]; assert.deepEqual(await design(page, duplicateId), original)
    await button(page, 'Edit Design').click(); await (await colorHex(page, 'Primary')).fill('#284C93'); await ready(page)
    assert.deepEqual(await design(page), original); assert.notDeepEqual(await design(page, duplicateId), original)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForFunction(() => { const v = document.querySelector('.pdf-canvas-area')!.getBoundingClientRect(), p = document.querySelector('.design-panel')!.getBoundingClientRect(); return p.top >= v.bottom })
    await page.waitForFunction(() => { const p = document.querySelector('.pdf-paper')!.getBoundingClientRect(), v = document.querySelector('.pdf-scroll')!.getBoundingClientRect(); return p.bottom <= v.bottom && p.top >= v.top })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    if (process.env.DESIGN_QA_DIR) {
      // Full-page capture can resize the browser viewport; preserve the measured mobile viewer height.
      const height = await page.locator('.pdf-canvas-area').evaluate(el => el.getBoundingClientRect().height)
      const captureStyle = await page.addStyleTag({ content: `.is-design-open .pdf-canvas-area { height: ${height}px !important; }` })
      await ready(page)
      await page.screenshot({ path: process.env.DESIGN_QA_DIR + '/mobile-panel.png', fullPage: true })
      await captureStyle.evaluate(el => el.parentNode?.removeChild(el))
    }
    await button(page, 'Done').click(); assert.equal(await page.getByRole('complementary', { name: 'Edit Design' }).count(), 0)
  } finally { await app.close() }
})

test('continuous design changes debounce PDF work, retain the last valid preview, reject stale results and export only the latest displayed bytes', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin); await button(page, 'Edit Design').click()
    await page.getByRole('combobox', { name: 'Zoom' }).selectOption('2'); await page.locator('.pdf-scroll').evaluate(el => { el.scrollTop = 140 })
    await page.evaluate(() => {
      const load = document.fonts.load.bind(document.fonts); let calls = 0
      let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve })
      Object.assign(window, { releaseDesignPdf: release, originalFontLoad: load, designFontCalls: 0, designPaints: 0 })
      document.fonts.load = async (...args) => { const n = ++calls; Object.assign(window, { designFontCalls: calls }); const result = await load(...args); if (n <= 3) await gate; return result }
      const original = HTMLCanvasElement.prototype.toDataURL
      HTMLCanvasElement.prototype.toDataURL = function (...args) { if (this.width === 1620) Object.assign(window, { designPaints: (window as unknown as { designPaints: number }).designPaints + 1 }); return original.apply(this, args) }
    })
    const old = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    const canvas = await page.locator('.pdf-paper canvas').evaluate(el => (el as HTMLCanvasElement).toDataURL())
    await (await colorHex(page, 'Primary')).fill('#8C345B')
    await page.waitForFunction(() => (window as unknown as { designFontCalls: number }).designFontCalls >= 3)
    assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), old)
    assert.equal(await page.locator('.pdf-paper canvas').evaluate(el => (el as HTMLCanvasElement).toDataURL()), canvas)
    assert.equal(await button(page, 'Export PDF').isDisabled(), true)
    await (await colorHex(page, 'Primary')).fill('#245A82'); await ready(page)
    const latest = await page.locator('.pdf-paper').getAttribute('data-pdf-url'); assert.notEqual(latest, old)
    const painted = await page.evaluate(() => (window as unknown as { designPaints: number }).designPaints)
    await page.evaluate(() => (window as unknown as { releaseDesignPdf: () => void }).releaseDesignPdf())
    await page.waitForFunction(n => (window as unknown as { designPaints: number }).designPaints > n, painted)
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), latest)
    assert.equal(await page.getByRole('combobox', { name: 'Zoom' }).inputValue(), '2')
    assert.equal(await page.locator('.pdf-scroll').evaluate(el => el.scrollTop), 140)
    await page.evaluate(() => { Object.assign(window, { designFontCalls: 0 }); const load = (window as unknown as { originalFontLoad: typeof document.fonts.load }).originalFontLoad; document.fonts.load = (...args) => { Object.assign(window, { designFontCalls: (window as unknown as { designFontCalls: number }).designFontCalls + 1 }); return load(...args) } })
    const slider = page.getByRole('slider', { name: 'Background Softness' }); await slider.focus()
    for (let i = 0; i < 5; i++) await slider.press('ArrowRight')
    await ready(page); assert.equal(await page.evaluate(() => (window as unknown as { designFontCalls: number }).designFontCalls), 3)
    const valid = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    await page.evaluate(() => { document.fonts.load = () => Promise.reject(new Error('Synthetic font failure')) })
    await (await colorHex(page, 'Primary')).fill('#365984')
    await page.getByRole('alert').filter({ hasText: 'couldn’t be prepared' }).waitFor()
    assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), valid); assert.equal(await page.locator('.pdf-paper canvas').isVisible(), true)
    assert.equal(await button(page, 'Export PDF').isDisabled(), true)
    await page.evaluate(() => { document.fonts.load = (window as unknown as { originalFontLoad: typeof document.fonts.load }).originalFontLoad })
    await button(page, 'Retry').click(); await ready(page)
    const url = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    const hash = await page.evaluate(async url => { const bytes = await (await fetch(url!)).arrayBuffer(); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(v => v.toString(16).padStart(2, '0')).join('') }, url)
    const downloading = page.waitForEvent('download'); await button(page, 'Export PDF').click(); const download = await downloading
    assert.equal(createHash('sha256').update(await readFile((await download.path())!)).digest('hex'), hash)
  } finally { await app.close() }
})

test('switching briefs during a pending design render cannot replace the destination PDF or design settings', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin); await button(page, 'Edit Design').click()
    await page.evaluate(() => { const load = document.fonts.load.bind(document.fonts); let n = 0; let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve }); Object.assign(window, { releaseBriefPdf: release, pendingFontCalls: 0 }); document.fonts.load = async (...args) => { const call = ++n; Object.assign(window, { pendingFontCalls: n }); const result = await load(...args); if (call <= 3) await gate; return result } })
    await (await colorHex(page, 'Primary')).fill('#9B3458'); await page.waitForFunction(() => (window as unknown as { pendingFontCalls: number }).pendingFontCalls >= 3)
    await button(page, 'My Briefs').click(); await button(page, 'Open Brief: Second').click(); await ready(page)
    const destination = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    await page.evaluate(() => (window as unknown as { releaseBriefPdf: () => void }).releaseBriefPdf())
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), destination)
    assert.deepEqual((await design(page, 'design-b')).colors, ['#284C93'])
    assert.equal((await design(page)).colors[0], '#9B3458')
  } finally { await app.close() }
})

test('extraction failure uses a neutral palette and invalid persisted design data enters recovery without overwriting the snapshot', async () => {
  const app = await setup(), { page } = app
  try {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
        if (this.width === 96 && this.height === 96) return null
        return Reflect.apply(getContext, this, args)
      } as typeof getContext
    })
    await seed(page, app.origin); assert.deepEqual((await design(page)).colors, ['#526069'])
    await button(page, 'Edit Design').click(); await page.getByText('A neutral palette is available when product colors can’t be determined.', { exact: true }).waitFor()
    const raw = await page.evaluate(() => { const workspace = JSON.parse(localStorage.getItem('creator-brief.workspace')!); workspace.briefs[0].brief.design.colors = []; const raw = JSON.stringify(workspace); localStorage.setItem('creator-brief.workspace', raw); return raw })
    await page.reload(); await page.getByRole('heading', { name: 'Your saved brief needs attention', exact: true }).waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.workspace')), raw)
    assert.equal(await page.locator('.pdf-paper').count(), 0)
  } finally { await app.close() }
})

test('late image extraction cannot replace explicit manual colors or a newer product image', async () => {
  const app = await setup(), { page } = app
  try {
    await page.addInitScript(() => {
      const decode = HTMLImageElement.prototype.decode; let count = 0
      let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve })
      Object.assign(window, { releaseOldImage: release, decodedImages: 0 })
      HTMLImageElement.prototype.decode = async function (this: HTMLImageElement) { if (!this.src.startsWith('blob:')) return decode.call(this); const call = ++count; Object.assign(window, { decodedImages: count }); await decode.call(this); if (call === 1) await gate }
    })
    await seed(page, app.origin, false); await button(page, 'Edit Design').click()
    await page.waitForFunction(() => (window as unknown as { decodedImages: number }).decodedImages >= 1)
    await (await colorHex(page, 'Primary')).fill('#294572')
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs[0].brief.design?.mode === 'manual')
    await button(page, '← Back to Editor').click(); await button(page, '← Back to Input').click()
    const image = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 50; c.height = 50; const ctx = c.getContext('2d')!; ctx.fillStyle = '#42965B'; ctx.fillRect(0, 0, 50, 50); return c.toDataURL().split(',')[1] })
    await page.locator('input[type=file]').setInputFiles({ name: 'Newer image.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
    await page.getByText('Newer image.png', { exact: true }).waitFor(); await button(page, 'Return to Editor →').click(); await button(page, 'Preview Brief →').click(); await ready(page)
    const latest = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    await page.evaluate(() => (window as unknown as { releaseOldImage: () => void }).releaseOldImage())
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), latest)
    assert.deepEqual((await design(page)).colors, ['#294572']); assert.equal((await design(page)).mode, 'manual')
    const saved = (await state(page))[0].brief.product.image; assert.notEqual(saved.id, 'design-image'); assert.equal(saved.name, 'Newer image.png')
  } finally { await app.close() }
})

test('natural design columns fit the document, scroll with the page and preserve intentional zoom', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin)
    const fullWidth = await page.locator('.pdf-workspace').evaluate(el => el.getBoundingClientRect().width)
    await button(page, 'Edit Design').click()
    for (const [width, height] of [[1440, 1000], [1280, 800], [1024, 768], [1920, 1080]]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(() => {
        const p = document.querySelector('.pdf-paper')!.getBoundingClientRect(), v = document.querySelector('.pdf-scroll')!.getBoundingClientRect()
        const workspace = document.querySelector('.pdf-workspace')!.getBoundingClientRect(), actions = document.querySelector('.preview-actions')!.getBoundingClientRect()
        return p.top >= v.top - 1 && p.bottom <= v.bottom + 1 && p.left >= v.left && p.right <= v.right && workspace.bottom <= actions.top + 1
      })
      const bounds = await page.evaluate(() => {
        const rect = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return { top: r.top, width: r.width, right: r.right, left: r.left, bottom: r.bottom } }
        return { main: rect('.preview-main'), panel: rect('.design-panel'), heading: rect('.preview-heading'), viewer: rect('.pdf-workspace'), actions: rect('.preview-actions'), overflowing: document.documentElement.scrollWidth > innerWidth }
      })
      assert.ok(Math.abs(bounds.main.width / (bounds.main.width + bounds.panel.width) - .65) < .01)
      assert.ok(Math.abs(bounds.heading.top - bounds.panel.top) < 1)
      assert.ok(bounds.panel.left > bounds.viewer.right)
      assert.ok(Math.abs(bounds.panel.bottom - bounds.viewer.bottom) < 1, JSON.stringify(bounds))
      assert.ok(bounds.actions.top >= Math.max(bounds.viewer.bottom, bounds.panel.bottom) - 1, JSON.stringify(bounds))
      assert.equal(bounds.overflowing, false)
      if (height <= 800) assert.ok(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight), 'short desktop viewports scroll instead of compressing controls')
      assert.equal(await page.locator('.design-panel-content').evaluate(el => el.scrollHeight <= el.clientHeight + 1), true)
      assert.equal(await page.locator('.design-panel-content').evaluate(el => getComputedStyle(el).overflowY), 'visible')
      assert.equal(await page.getByRole('textbox', { name: /Color HEX/ }).count(), 0)
      const swatches = await page.locator('.design-swatch-control').evaluateAll(elements => elements.map(el => el.getBoundingClientRect().top))
      assert.ok(swatches.every(top => Math.abs(top - swatches[0]) < 1))
      if (process.env.DESIGN_QA_DIR) {
        await page.screenshot({ path: process.env.DESIGN_QA_DIR + `/desktop-${width}.png` })
        if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)) {
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
          await page.screenshot({ path: process.env.DESIGN_QA_DIR + `/desktop-${width}-bottom.png` })
          await page.evaluate(() => window.scrollTo(0, 0))
        }
      }
    }
    // Longer controls grow the page, never an independently scrolling design panel.
    const beforeGrowth = await page.locator('.design-panel').evaluate(el => el.getBoundingClientRect().height)
    await page.locator('.design-panel-content').evaluate(el => { const section = document.createElement('section'); section.id = 'layout-overflow-fixture'; section.style.height = '2000px'; el.append(section) })
    await page.waitForFunction(before => document.querySelector('.design-panel')!.getBoundingClientRect().height > before + 1000, beforeGrowth)
    assert.equal(await page.locator('.design-panel-content').evaluate(el => el.scrollHeight <= el.clientHeight + 1), true)
    const controlsBottom = await page.locator('.design-panel-content').evaluate(el => el.getBoundingClientRect().bottom)
    assert.ok(await page.locator('.design-panel-footer').evaluate(el => el.getBoundingClientRect().top) >= controlsBottom - 1)
    await page.locator('#layout-overflow-fixture').evaluate(el => el.remove())
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.setViewportSize({ width: 1440, height: 800 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.locator('.pdf-scroll').hover(); const pageScroll = await page.evaluate(() => window.scrollY)
    await page.mouse.wheel(0, 250)
    await page.waitForFunction(before => window.scrollY > before + 50, pageScroll)
    assert.equal(await page.locator('.pdf-scroll').evaluate(el => el.scrollTop), 0)
    const extent = await page.evaluate(() => document.documentElement.scrollHeight)
    await page.getByRole('combobox', { name: 'Zoom' }).selectOption('2')
    await page.waitForFunction(() => { const v = document.querySelector('.pdf-scroll')!; return v.scrollHeight > v.clientHeight })
    assert.ok(Math.abs(await page.evaluate(() => document.documentElement.scrollHeight) - extent) < 2, 'zoom stays within the viewer, without enlarging the webpage')
    await page.getByRole('combobox', { name: 'Zoom' }).selectOption('page')
    await button(page, 'Done').click()
    await page.waitForFunction(expected => Math.abs(document.querySelector('.pdf-workspace')!.getBoundingClientRect().width - expected) < 1, fullWidth)
    await page.getByRole('combobox', { name: 'Zoom' }).selectOption('2')
    await page.locator('.pdf-scroll').evaluate(el => { el.scrollTop = 120 })
    await button(page, 'Edit Design').click()
    assert.equal(await page.getByRole('combobox', { name: 'Zoom' }).inputValue(), '2')
    assert.equal(await page.locator('.pdf-scroll').evaluate(el => el.scrollTop), 120)
    await colorHex(page, 'Primary'); await page.getByRole('textbox', { name: 'Primary Color HEX' }).press('Escape')
    assert.equal(await page.getByRole('textbox', { name: 'Primary Color HEX' }).count(), 0)
    assert.equal(await button(page, 'Edit primary color').evaluate(el => el === document.activeElement), true)
  } finally { await app.close() }
})

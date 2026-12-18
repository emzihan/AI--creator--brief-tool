import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium, type Page } from 'playwright-core'
import { createServer } from 'vite'
import { PDFDocument } from 'pdf-lib'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const ready = async (page: Page) => { await page.locator('.pdf-paper[data-rendered=true]').waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('button')].find(el => el.textContent === 'Export PDF')?.disabled) }
const records = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs)
async function setup() {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }); page.setDefaultTimeout(20000)
  return { page, origin: vite.resolvedUrls!.local[0], close: async () => { await browser.close(); await vite.close() } }
}
async function seed(page: Page, origin: string) {
  await page.goto(origin); await button(page, 'Create New Brief').first().waitFor()
  await page.evaluate(async () => {
    const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
    const { saveImage } = await import('/src/features/brief/storage.ts' as string)
    const fixture = await pdfReviewFixture('running-shoe'); await saveImage('product-original', await (await fetch(fixture.imageUrl!)).blob())
    fixture.product.image = { id: 'product-original', name: 'Product.png', type: 'image/png' }
    const brief = { version: 3, product: fixture.product, draft: fixture.draft }
    const record = (id: string, displayName: string) => ({ id, displayName, brief: structuredClone(brief), stage: 'preview', revision: id, createdAt: '2025-01-01T00:00:00Z', modifiedAt: '2025-01-01T00:00:00Z' })
    localStorage.setItem('creator-brief.workspace', JSON.stringify({ version: 1, revision: 'logo-test', briefs: [record('a', 'Original Brief'), record('b', 'Other Brief')] }))
  })
  await page.goto(origin + '?logoQA=1#/brief/a/preview'); await ready(page); await button(page, 'Edit Design').click()
}
async function logoFile(page: Page, name: string, mimeType = 'image/png', width = 400, height = 120) {
  const base64 = await page.evaluate(async ({ mimeType, width, height }) => {
    const c = document.createElement('canvas'); c.width = width; c.height = height; const ctx = c.getContext('2d')!
    if (mimeType === 'image/jpeg') { ctx.fillStyle = 'white'; ctx.fillRect(0, 0, width, height) }
    ctx.fillStyle = '#223D75'; ctx.fillRect(0, 0, width * .18, height)
    ctx.fillStyle = '#DF7259'; ctx.fillRect(width * .23, height * .16, width * .74, height * .12)
    ctx.fillStyle = '#223D75'; ctx.font = 'bold ' + Math.min(height * .4, width * .18) + 'px Georgia'; ctx.fillText('NORTH', width * .23, height * .78)
    return c.toDataURL(mimeType).split(',')[1]
  }, { mimeType, width, height })
  return { name, mimeType, buffer: Buffer.from(base64, 'base64') }
}

test('logo uploads validate formats, preserve bytes/palette, restore, duplicate independently and clean only unreferenced assets', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin); await page.getByRole('heading', { name: 'Brand Logo', exact: true }).waitFor()
    assert.equal(await button(page, 'Upload Brand Logo').isVisible(), true)
    const before = (await records(page))[0].brief, file = await logoFile(page, 'North.png')
    await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(file); await page.getByAltText('Uploaded brand logo').waitFor(); await ready(page)
    const saved = (await records(page))[0].brief, logoId = saved.logo.id
    assert.deepEqual(saved.product, before.product); assert.deepEqual(saved.design, before.design)
    const hash = await page.evaluate(async id => { const { readImage } = await import('/src/features/brief/storage.ts' as string); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await readImage(id))!.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('') }, logoId)
    assert.equal(hash, createHash('sha256').update(file.buffer).digest('hex'))
    const url = await page.locator('.pdf-paper').getAttribute('data-pdf-url')
    for (const bad of [{ name: 'Bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') }, { name: 'Broken.png', mimeType: 'image/png', buffer: Buffer.from('invalid bytes') }]) {
      await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(bad); await page.getByRole('alert').filter({ hasText: /Choose a PNG|not a valid/ }).waitFor()
      assert.equal((await records(page))[0].brief.logo.id, logoId); assert.equal(await page.locator('.pdf-paper').getAttribute('data-pdf-url'), url)
    }
    await page.reload(); await ready(page); await button(page, 'Edit Design').click(); await page.getByText('North.png', { exact: true }).waitFor(); await page.getByAltText('Uploaded brand logo').waitFor()
    if (process.env.LOGO_QA_DIR) { await mkdir(process.env.LOGO_QA_DIR, { recursive: true }); await page.locator('.brand-logo-controls').scrollIntoViewIfNeeded(); await page.screenshot({ path: process.env.LOGO_QA_DIR + '/desktop-logo-panel.png' }) }
    await button(page, 'Done').click(); await button(page, 'My Briefs').click(); await button(page, 'Actions for Original Brief').click(); await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click()
    await button(page, 'Preview Brief →').click(); await ready(page); await button(page, 'Edit Design').click()
    const copyId = page.url().split('#/brief/')[1].split('/')[0]; assert.equal((await records(page)).find((r: { id: string }) => r.id === copyId).brief.logo.id, logoId)
    await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(await logoFile(page, 'Portrait.webp', 'image/webp', 100, 260)); await page.getByText('Portrait.webp', { exact: true }).waitFor(); await ready(page)
    let all = await records(page), replacementId = all.find((r: { id: string }) => r.id === copyId).brief.logo.id
    assert.notEqual(replacementId, logoId); assert.equal(all[0].brief.logo.id, logoId)
    assert.equal(await page.evaluate(async id => { const { readImage } = await import('/src/features/brief/storage.ts' as string); return !!await readImage(id) }, logoId), true)
    await button(page, 'Remove Logo').click(); await ready(page); assert.equal((await records(page)).find((r: { id: string }) => r.id === copyId).brief.logo, null)
    assert.equal(await page.evaluate(async id => { const { readImage } = await import('/src/features/brief/storage.ts' as string); return !!await readImage(id) }, replacementId), false)
    await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(await logoFile(page, 'Square.jpg', 'image/jpeg', 180, 180)); await page.getByText('Square.jpg', { exact: true }).waitFor(); await ready(page)
    await page.setViewportSize({ width: 390, height: 844 }); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    if (process.env.LOGO_QA_DIR) { await page.locator('.brand-logo-controls').scrollIntoViewIfNeeded(); await page.screenshot({ path: process.env.LOGO_QA_DIR + '/mobile-logo-panel.png' }) }
    const bytes = await page.evaluate(async () => { const a = new Uint8Array(await (await fetch(document.querySelector<HTMLElement>('.pdf-paper')!.dataset.pdfUrl!)).arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.slice(i, i + 8192)); return btoa(s) })
    const downloading = page.waitForEvent('download'); await button(page, 'Export PDF').click(); const download = await downloading
    assert.deepEqual(await readFile((await download.path())!), Buffer.from(bytes, 'base64'))
    all = await records(page)
    await page.evaluate(async () => { const { deleteBrief, loadWorkspace } = await import('/src/features/brief/workspace.ts' as string); const workspace = await loadWorkspace(); const original = workspace.briefs.find((r: { id: string }) => r.id === 'a'); await deleteBrief('a', original.revision) })
    assert.equal(await page.evaluate(async id => { const { readImage } = await import('/src/features/brief/storage.ts' as string); return !!await readImage(id) }, logoId), false)
  } finally { await app.close() }
})

test('logo PDF footers cover all four scenarios and wide/square/tall logos without cropping or losing long hashtags', async () => {
  const app = await setup(), { page } = app
  try {
    await page.goto(app.origin)
    for (const scenario of ['neither', 'hashtags-only', 'logo-only', 'both-wide', 'both-square', 'both-tall', 'both-long-tags']) {
      const result = await page.evaluate(async scenario => {
        const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
        const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
        const fixture = await pdfReviewFixture('running-shoe')
        if (scenario === 'neither' || scenario === 'logo-only') fixture.product.hashtags = ''
        if (scenario === 'both-long-tags') fixture.product.hashtags = '#EverydayRunner #DailyCommute #RunningStyle #MeshUpper #CasualWalks #DailyRoutine #CreatorBrief #ProductDetails #SavedHashtags'
        let logoUrl: string | undefined, ratio: number | undefined
        if (scenario !== 'neither' && scenario !== 'hashtags-only') {
          const c = document.createElement('canvas'); c.width = scenario === 'both-tall' ? 100 : scenario === 'both-square' ? 200 : 480; c.height = scenario === 'both-tall' ? 280 : scenario === 'both-square' ? 200 : 130
          const ctx = c.getContext('2d')!; ctx.fillStyle = '#183A64'; ctx.fillRect(0, 0, c.width * .15, c.height); ctx.fillStyle = '#DF7259'; ctx.fillRect(c.width * .2, c.height * .1, c.width * .8, c.height * .13); ctx.fillStyle = '#183A64'; ctx.font = 'bold ' + Math.min(c.width * .18, c.height * .43) + 'px Georgia'; ctx.fillText('NORTH', c.width * .2, c.height * .8); logoUrl = c.toDataURL(); ratio = c.width / c.height
        }
        const artifact = await generateBriefPdf(fixture.product, fixture.draft, fixture.imageUrl, undefined, logoUrl)
        const baseline = await generateBriefPdf(fixture.product, fixture.draft, fixture.imageUrl)
        let binary = ''; for (let i = 0; i < artifact.bytes.length; i += 8192) binary += String.fromCharCode(...artifact.bytes.slice(i, i + 8192))
        return { base64: btoa(binary), layout: artifact.layout, paletteUnchanged: JSON.stringify(artifact.palette) === JSON.stringify(baseline.palette), ratio, hashtags: fixture.product.hashtags }
      }, scenario)
      assert.equal(result.paletteUnchanged, true)
      const logo = result.layout.elements.find((e: { kind: string }) => e.kind === 'logo'), bar = result.layout.elements.find((e: { role?: string }) => e.role === 'hashtag-background')
      assert.equal(!!logo, scenario !== 'neither' && scenario !== 'hashtags-only'); assert.equal(!!bar, !!result.hashtags)
      if (logo) { assert.ok(Math.abs(logo.width / logo.height - result.ratio!) < .001); assert.ok(logo.y + logo.height <= 936); if (bar) assert.ok(logo.x - bar.x - bar.width >= 11.99) }
      const tags = result.layout.elements.find((e: { role?: string }) => e.role === 'hashtags')
      if (tags?.kind === 'text') assert.equal(tags.run.lines.join(' '), result.hashtags)
      const bytes = Buffer.from(result.base64, 'base64'), pdf = await PDFDocument.load(bytes); assert.equal(pdf.getPageCount(), 1); assert.equal(pdf.getPage(0).getWidth() / pdf.getPage(0).getHeight(), 9 / 16)
      if (process.env.LOGO_QA_DIR) { await mkdir(process.env.LOGO_QA_DIR, { recursive: true }); await writeFile(process.env.LOGO_QA_DIR + '/' + scenario + '.pdf', bytes) }
    }
  } finally { await app.close() }
})

test('logo saving errors and missing assets recover without losing the committed brief', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin)
    const previous = await page.evaluate(() => { const raw = localStorage.getItem('creator-brief.workspace'); const set = Storage.prototype.setItem; Object.assign(window, { restoreLogoStorage: () => { Storage.prototype.setItem = set } }); Storage.prototype.setItem = function(key, value) { if (key === 'creator-brief.workspace') throw new DOMException('Synthetic quota', 'QuotaExceededError'); return set.call(this, key, value) }; return raw })
    await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(await logoFile(page, 'Recoverable.png')); await button(page, 'Retry Save').waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.workspace')), previous); assert.equal(await button(page, 'Export PDF').isDisabled(), true)
    await page.evaluate(() => (window as unknown as { restoreLogoStorage: () => void }).restoreLogoStorage()); await button(page, 'Retry Save').click(); await ready(page)
    const stored = (await records(page))[0].brief, id = stored.logo.id
    await page.evaluate(async id => { const { removeImage } = await import('/src/features/brief/storage.ts' as string); await removeImage(id) }, id)
    await page.reload(); await button(page, 'Edit Design').click(); await page.getByText('The saved logo could not be opened. Replace or remove it to continue.', { exact: true }).waitFor()
    assert.equal(await button(page, 'Export PDF').isDisabled(), true)
    await button(page, 'Remove Logo').click(); await ready(page)
    assert.deepEqual((await records(page))[0].brief.draft, stored.draft); assert.deepEqual((await records(page))[0].brief.product, stored.product)
  } finally { await app.close() }
})

test('upload and Remove races and cross-tab revisions cannot attach stale logo assets', async () => {
  const app = await setup(), { page } = app
  try {
    await seed(page, app.origin); await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(await logoFile(page, 'Original.png')); await ready(page)
    const previousId = (await records(page))[0].brief.logo.id
    await page.evaluate(() => {
      const decode = window.createImageBitmap.bind(window); let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve });
      Object.assign(window, { releaseLogoDecode: release, restoreLogoDecode: () => { window.createImageBitmap = decode }, logoDecodeStarted: false })
      window.createImageBitmap = (async (...args: Parameters<typeof createImageBitmap>) => { Object.assign(window, { logoDecodeStarted: true }); await gate; return Reflect.apply(decode, window, args) }) as typeof createImageBitmap
    })
    await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(await logoFile(page, 'Pending.png'))
    await page.waitForFunction(() => (window as unknown as { logoDecodeStarted: boolean }).logoDecodeStarted)
    await button(page, 'Remove Logo').click(); await page.evaluate(() => { const test = window as unknown as { releaseLogoDecode: () => void; restoreLogoDecode: () => void }; test.releaseLogoDecode(); test.restoreLogoDecode() }); await ready(page)
    assert.equal((await records(page))[0].brief.logo, null)
    assert.equal(await page.evaluate(async id => { const { readImage } = await import('/src/features/brief/storage.ts' as string); return !!await readImage(id) }, previousId), false)
    const external = await page.evaluate(() => { const workspace = JSON.parse(localStorage.getItem('creator-brief.workspace')!); workspace.revision = 'another-tab'; workspace.briefs[0].revision = 'other-revision'; workspace.briefs[0].brief.product.description = 'Saved in another tab.'; const raw = JSON.stringify(workspace); localStorage.setItem('creator-brief.workspace', raw); window.dispatchEvent(new StorageEvent('storage', { key: 'creator-brief.workspace', newValue: raw })); return raw })
    await page.getByLabel('Brand Logo file', { exact: true }).setInputFiles(await logoFile(page, 'Conflict.png')); await button(page, 'Retry Save').waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('creator-brief.workspace')), external); assert.equal(await button(page, 'Export PDF').isDisabled(), true)
  } finally { await app.close() }
})

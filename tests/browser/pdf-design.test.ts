import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { createApiServer } from '../../server/api.ts'
import { PDFDocument } from 'pdf-lib'

test('mobile PDF design measures real fonts, handles image states/brands/references and gates overflow', async () => {
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0 } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage()
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    const cases = [
      { name: 'transparent-portrait', transparent: true, width: 400, height: 600, brand: 'FIELDWORK', references: 2 },
      { name: 'opaque-landscape', transparent: false, width: 600, height: 300, brand: 'FIELDWORK', references: 1 },
      { name: 'transparent-landscape', transparent: true, width: 600, height: 300, brand: 'FIELDWORK', references: 3 },
      { name: 'opaque-portrait', transparent: false, width: 300, height: 600, brand: 'FIELDWORK', references: 4 },
      { name: 'no-image-no-brand', transparent: false, width: 0, height: 0, brand: '', references: 0 },
      { name: 'neutral-image', transparent: false, width: 400, height: 400, brand: 'FIELDWORK', references: 6 },
      { name: 'long-title', transparent: false, width: 0, height: 0, brand: 'FIELDWORK Everyday Essentials', references: 2 },
      { name: 'chinese-mixed', transparent: true, width: 400, height: 600, brand: '日常 FIELDWORK', references: 0 },
    ]
    for (const item of cases) {
      const result = await page.evaluate(async item => {
        const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
        const { initialBrief } = await import('/src/features/brief/model.ts' as string)
        const product = { ...initialBrief.product, brandName: item.brand, name: item.name === 'long-title' ? 'The Everyday Reusable Bottle with a Screw-top Lid for Your Daily Carry' : item.name === 'chinese-mixed' ? '日常随行水瓶 Daily Bottle' : 'Daily Bottle',
          description: item.name === 'chinese-mixed' ? '可重复使用的日常随行水瓶，配有旋盖，适合通勤携带。' : 'A reusable bottle with a screw-top lid for everyday carry.',
          price: item.width ? '$24' : '', color: item.width ? 'Forest green' : '', size: item.width ? '750 ml' : '',
          mustMention: 'Show the lid and the bottle in a daily carry setup.', hashtags: '#DailyCarry #ReusableBottle',
          referenceUrls: Array.from({ length: item.references }, (_, index) => 'https://www.tiktok.com/@example/video/' + (100 + index)) }
        const draft = { source: '', hooks: ['What goes in your bag every morning?', 'One small detail worth a closer look.', 'POV: packing for the day.'].map((text, index) => ({ id: 'h' + index, text })),
          talkingPoints: [
            { id: 'p1', sellingPoint: 'Reusable design', talkingPoint: 'Show the bottle as part of your usual daily carry.' },
            { id: 'p2', sellingPoint: 'Screw-top lid', talkingPoint: 'Film a close-up of opening and closing the supplied lid.' },
            { id: 'p3', sellingPoint: 'Everyday carry', talkingPoint: 'Place it alongside the things you take with you each day.' },
          ], suggestions: [{ id: 's1', title: 'Mock Shooting Suggestion', description: 'Film the supplied bottle and lid in a simple daily carry setup.' }] }
        let imageUrl: string | undefined
        if (item.width) {
          const c = document.createElement('canvas'); c.width = item.width; c.height = item.height
          const ctx = c.getContext('2d')!
          if (!item.transparent) { ctx.fillStyle = '#FAFAF8'; ctx.fillRect(0, 0, c.width, c.height) }
          const portrait = c.height > c.width
          const w = portrait ? c.width * .45 : c.width * .7, h = portrait ? c.height * .68 : c.height * .55
          const x = (c.width - w) / 2, y = (c.height - h) / 2
          const gradient = ctx.createLinearGradient(x, y, x + w, y + h)
          gradient.addColorStop(0, item.name === 'neutral-image' ? '#ABABAB' : '#557E70'); gradient.addColorStop(1, item.name === 'neutral-image' ? '#CCCCCC' : '#244D43')
          ctx.fillStyle = gradient; ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill()
          ctx.fillStyle = item.name === 'neutral-image' ? '#4B4B4B' : '#183D34'; ctx.fillRect(x + w * .15, y - 14, w * .7, 22)
          imageUrl = c.toDataURL('image/png')
        }
        // Inspect the rendered raster as well as layout boxes: fallback CJK fonts
        // must not paint above the declared title margin.
        const originalDataUrl = HTMLCanvasElement.prototype.toDataURL
        let firstInkRow = 200
        HTMLCanvasElement.prototype.toDataURL = function (...args) {
          if (this.width === 1620 && this.height === 2880) {
            const pixels = this.getContext('2d')!.getImageData(0, 0, this.width, 200).data
            for (let y = 0; y < 200; y++) for (let x = 0; x < this.width; x++) {
              const i = (y * this.width + x) * 4
              if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) < 200) firstInkRow = Math.min(firstInkRow, y)
            }
          }
          return originalDataUrl.apply(this, args)
        }
        let artifact
        try { artifact = await generateBriefPdf(product, draft, imageUrl) }
        finally { HTMLCanvasElement.prototype.toDataURL = originalDataUrl }
        const texts = artifact.layout.elements.filter((element: { kind: string }) => element.kind === 'text')
        const image = artifact.layout.elements.find((element: { kind: string }) => element.kind === 'image')
        const collision = image && texts.some((text: { x: number; y: number; width: number; height: number }) => image.x < text.x + text.width - .01 && text.x < image.x + image.width - .01 && image.y < text.y + text.height - .01 && text.y < image.y + image.height - .01)
        let binary = ''; for (let i = 0; i < artifact.bytes.length; i += 8192) binary += String.fromCharCode(...artifact.bytes.slice(i, i + 8192))
        return { firstInkRow, base64: btoa(binary), width: artifact.width, height: artifact.height, pageCount: artifact.pageCount, layout: artifact.layout, palette: artifact.palette, collision: !!collision,
          branded: texts.some((element: { role: string }) => element.role === 'brand-title') }
      }, item)
      assert.ok(result.firstInkRow >= 70, item.name + " title must respect the top margin")
      assert.equal(result.width / result.height, 9 / 16); assert.equal(result.pageCount, 1); assert.equal(result.collision, false)
      assert.equal(result.branded, Boolean(item.brand)); assert.ok(result.layout.bodySize >= 12.5)
      assert.equal(result.layout.elements.filter((element: { kind: string }) => element.kind === 'link').length, item.references)
      if (item.width) assert.equal(result.layout.imageState, item.transparent ? 'transparent' : 'opaque')
      else assert.equal(result.layout.imageState, 'none')
      if (item.name === 'neutral-image') assert.equal(result.palette.fallback, false)
      const bytes = Buffer.from(result.base64, 'base64'), pdf = await PDFDocument.load(bytes)
      assert.equal(pdf.getPageCount(), 1); assert.equal(pdf.getPage(0).getWidth(), 540); assert.equal(pdf.getPage(0).getHeight(), 960)
      if (process.env.PDF_QA_DIR) { await mkdir(process.env.PDF_QA_DIR, { recursive: true }); await writeFile(process.env.PDF_QA_DIR + '/' + item.name + '.pdf', bytes) }
    }
    const overflow = await page.evaluate(async () => {
      const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
      const { initialBrief } = await import('/src/features/brief/model.ts' as string)
      const product = { ...initialBrief.product, name: 'A long saved brief', description: 'Long saved product description. '.repeat(500), mustMention: 'Required brand information. '.repeat(200), hashtags: '#SavedHashtag '.repeat(100) }
      try { await generateBriefPdf(product, { source: '', hooks: [], talkingPoints: [], suggestions: [] }); return '' } catch (error) { return (error as Error).name }
    })
    assert.equal(overflow, 'BriefOverflowError')
  } finally { await browser?.close(); await vite.close() }
})

test('Brand Name persists/restores/duplicates independently of product and management names', async () => {
  const api = createApiServer(); await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } }); let browser
  try {
    await vite.listen(); browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage()
    await page.goto('http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port)
    await page.getByRole('button', { name: 'Create New Brief', exact: true }).click()
    await page.getByRole('textbox', { name: 'Product Name *', exact: true }).fill('Daily Bottle')
    await page.getByRole('textbox', { name: 'Brand Name (optional)', exact: true }).fill('FIELDWORK')
    await page.getByRole('textbox', { name: 'Product Description *', exact: true }).fill('A reusable bottle with a screw-top lid designed for daily carry.')
    await page.getByRole('textbox', { name: 'Selling Points *', exact: true }).fill('Reusable design; Screw-top lid')
    await page.getByRole('button', { name: 'Generate Brief →', exact: true }).click()
    await page.getByRole('button', { name: 'Edit Hook option 1', exact: true }).waitFor()
    await page.locator('summary').click(); await page.getByText('FIELDWORK', { exact: true }).waitFor()
    await page.reload(); await page.locator('summary').click(); await page.getByText('FIELDWORK', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'My Briefs', exact: true }).click()
    await page.getByRole('button', { name: 'Actions for Daily Bottle', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click()
    await page.getByRole('button', { name: 'Edit Hook option 1', exact: true }).waitFor()
    const names = await page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs.map((record: { displayName: string; brief: { product: { name: string; brandName: string } } }) => [record.displayName, record.brief.product.name, record.brief.product.brandName]))
    assert.deepEqual(names, [['Daily Bottle', 'Daily Bottle', 'FIELDWORK'], ['Daily Bottle (Copy)', 'Daily Bottle', 'FIELDWORK']])
  } finally { await browser?.close(); await vite.close(); await new Promise<void>(resolve => api.close(() => resolve())) }
})

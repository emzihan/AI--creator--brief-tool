import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { createApiServer } from '../../server/api.ts'

const JSZip = createRequire(import.meta.resolve('pptxgenjs'))('jszip')
const qa = '/tmp/shooting-tips-qa'

test('Shooting Tips support local Save/Cancel, validation, regeneration isolation, refresh and independent duplication', async () => {
  const api = createApiServer(); await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await mkdir(qa, { recursive: true })
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, acceptDownloads: true })
    const b = (name: string) => page.getByRole('button', { name, exact: true })
    const field = (name: string) => page.getByRole('textbox', { name, exact: true })
    const card = (number: number) => page.getByRole('group', { name: 'Shooting Tip ' + String(number).padStart(2, '0'), exact: true })
    const stored = async () => {
      await page.waitForFunction(() => document.querySelector('[data-saving=true]') === null)
      return page.evaluate(() => JSON.parse(localStorage.getItem('creator-brief.workspace')!).briefs)
    }
    const requests: Record<string, unknown>[] = []
    page.on('request', request => { if (/\/api\/(brief|regenerate)$/.test(request.url())) requests.push(request.postDataJSON()) })
    await page.goto(vite.resolvedUrls!.local[0]); await b('Create New Brief').click()
    await field('Product Name *').fill('Studio Lamp')
    await field('Product Description *').fill('A compact desk lamp with a metal shade and a simple switch for reading at home.')
    await field('Selling Points *').fill('Metal shade; Compact size; Simple switch')
    await card(1).getByLabel('Reference Video URL (Optional)', { exact: true }).fill('invalid-url')
    await b('Generate Brief →').click(); await card(1).getByRole('alert').waitFor()
    assert.equal(requests.length, 0)
    await card(1).getByLabel('Reference Video URL (Optional)', { exact: true }).fill('https://www.tiktok.com/@example/video/101')
    await card(1).getByLabel('Shooting Tip (Optional)', { exact: true }).fill('Slowly rotate the lamp to show the metal shade.')
    await b('Add Shooting Tip').click()
    await card(2).getByLabel('Shooting Tip (Optional)', { exact: true }).fill('Film the switch in close-up.')
    await b('Add Shooting Tip').click()
    await card(3).getByLabel('Reference Video URL (Optional)', { exact: true }).fill('https://www.tiktok.com/@example/video/102')
    await b('Add Shooting Tip').click()
    await card(4).getByLabel('Shooting Tip (Optional)', { exact: true }).fill('   ')
    assert.equal((await stored())[0].brief.product.shootingTips.length, 3)
    await page.screenshot({ path: qa + '/product-input.png', fullPage: true })
    await b('Generate Brief →').click(); await b('Edit Shooting Tips').waitFor()
    const originalId = page.url().split('#/brief/')[1].split('/')[0]
    const original = (await stored())[0].brief.product.shootingTips
    assert.equal(original.length, 3)
    assert.equal(await page.getByRole('region', { name: 'Shooting Tips', exact: true }).getByRole('button', { name: /Regenerate/ }).count(), 0)
    await b('Edit Shooting Tips').click()
    await card(2).getByLabel('Shooting Tip (Optional)', { exact: true }).fill('Unsaved filming instruction')
    assert.deepEqual((await stored())[0].brief.product.shootingTips, original)
    await page.getByRole('group', { name: 'Edit Shooting Tips', exact: true }).getByRole('button', { name: 'Cancel', exact: true }).click()
    assert.equal(await page.getByText('Unsaved filming instruction', { exact: true }).count(), 0)
    await b('Edit Shooting Tips').click()
    await card(2).getByLabel('Reference Video URL (Optional)', { exact: true }).fill('bad')
    await b('Save Shooting Tips').click(); await card(2).getByRole('alert').waitFor()
    assert.deepEqual((await stored())[0].brief.product.shootingTips, original)
    await card(2).getByLabel('Reference Video URL (Optional)', { exact: true }).fill('')
    await card(2).getByLabel('Shooting Tip (Optional)', { exact: true }).fill('Film the simple switch in close-up, then show it on the desk.')
    await b('Add Shooting Tip').click(); await b('Remove Shooting Tip 04').click()
    await b('Save Shooting Tips').click()
    const saved = (await stored())[0].brief.product.shootingTips
    await b('Regenerate Hook option 1').click(); await b('Use New').click()
    assert.deepEqual((await stored())[0].brief.product.shootingTips, saved)
    assert.ok(requests.length >= 2)
    for (const request of requests) {
      assert.equal('shootingTips' in (request.product as object), false)
      assert.ok(!JSON.stringify(request).includes('Film the simple switch'))
    }
    await page.reload(); await b('Edit Shooting Tips').waitFor()
    await page.getByText(saved[1].instruction, { exact: true }).waitFor()
    await page.screenshot({ path: qa + '/content-editor.png', fullPage: true })
    await b('Preview Brief →').click(); await page.locator('.pdf-paper[data-rendered=true]').waitFor()
    await page.screenshot({ path: qa + '/preview-desktop.png', fullPage: true })
    const downloaded = page.waitForEvent('download'); await b('Export PDF').click()
    const download = await downloaded; await download.saveAs(qa + '/shooting-tips.pdf')
    const pptxDownload = page.waitForEvent('download'); await b('Export PPTX').click()
    const pptx = await pptxDownload; await pptx.saveAs(qa + '/shooting-tips.pptx')
    const zip = await JSZip.loadAsync(await readFile(qa + '/shooting-tips.pptx'))
    const slide = await zip.file('ppt/slides/slide1.xml').async('string')
    for (const instruction of saved.map((c: { instruction: string }) => c.instruction).filter(Boolean)) assert.ok(slide.replace(/<[^>]+>/g, '').replace(/\s/g, '').includes(instruction.replace(/\s/g, '')))
    await b('← Back to Editor').click(); await b('My Briefs').click()
    await b('Actions for Studio Lamp').click(); await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click()
    await b('Edit Shooting Tips').waitFor()
    const copyId = page.url().split('#/brief/')[1].split('/')[0]; assert.notEqual(copyId, originalId)
    await b('Edit Shooting Tips').click(); await b('Remove Shooting Tip 01').click(); await b('Save Shooting Tips').click()
    const records = await stored()
    assert.deepEqual(records.find((r: { id: string }) => r.id === originalId).brief.product.shootingTips, saved)
    assert.equal(records.find((r: { id: string }) => r.id === copyId).brief.product.shootingTips.length, 2)
    await page.reload(); await b('Edit Shooting Tips').waitFor()
    assert.equal(await page.getByRole('link', { name: /Reference Video/ }).count(), 1)
    await page.setViewportSize({ width: 390, height: 844 }); await b('Edit Shooting Tips').click()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false)
    await page.screenshot({ path: qa + '/editor-mobile.png', fullPage: true })
    const longInstruction = 'Film the supplied lamp in natural light, then move closer to show the metal shade. '.repeat(100)
    await card(1).getByLabel('Shooting Tip (Optional)', { exact: true }).fill(longInstruction)
    await b('Save Shooting Tips').click(); await b('Preview Brief →').click()
    await page.getByRole('alert').filter({ hasText: 'too much content for a readable single-page' }).waitFor()
    assert.equal(await b('Export PDF').isDisabled(), true)
    assert.equal(await b('Export PPTX').isDisabled(), true)
    await page.reload()
    await page.getByRole('alert').filter({ hasText: 'too much content for a readable single-page' }).waitFor()
    assert.equal((await stored()).find((r: { id: string }) => r.id === copyId).brief.product.shootingTips[0].instruction, longInstruction)
    await page.screenshot({ path: qa + '/overflow-mobile.png', fullPage: true })
  } finally { await browser.close(); await vite.close(); await new Promise<void>(resolve => api.close(() => resolve())) }
})

test('native PDF and editable PPTX retain all manual tips and hyperlinks, omit empty blocks, and enforce overflow', async () => {
  const vite = await createServer({ server: { host: '127.0.0.1', port: 0 } }); await vite.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await mkdir(qa, { recursive: true })
    const page = await browser.newPage(); await page.goto(vite.resolvedUrls!.local[0])
    const result = await page.evaluate(async () => {
      const { pdfReviewFixture } = await import('/tests/browser/fixtures/pdfReview.ts' as string)
      const { generateBriefPdf } = await import('/src/features/pdf/exportBrief.ts' as string)
      const { generateBriefPptx } = await import('/src/features/pptx/exportBrief.ts' as string)
      const { getDocument, GlobalWorkerOptions } = await import('/node_modules/pdfjs-dist/build/pdf.mjs' as string)
      GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.min.mjs'
      const f = await pdfReviewFixture('running-shoe')
      const cards = [
        { id: 'both', url: 'https://www.tiktok.com/@example/video/101', instruction: 'Slowly rotate the shoe to show the mesh upper.' },
        { id: 'tip', url: '', instruction: 'Place the shoes beside a packed bag, then film a casual walking shot.' },
        { id: 'url', url: 'https://www.tiktok.com/@example/video/102', instruction: '' },
      ]
      f.product.shootingTips = cards
      const results = []
      for (const [name, tips] of [['all-three', cards], ['instruction-only', [cards[1]]], ['video-only', [cards[2]]], ['none', []]] as const) {
        f.product.shootingTips = [...tips]
        const artifact = await generateBriefPdf(f.product, f.draft, f.imageUrl)
        const pptx = await generateBriefPptx(artifact, f.imageUrl)
        const pdf = await getDocument({ data: artifact.bytes.slice() }).promise
        const pdfPage = await pdf.getPage(1), content = await pdfPage.getTextContent(), annotations = await pdfPage.getAnnotations()
        const canvas = document.createElement('canvas'), viewport = pdfPage.getViewport({ scale: 2 }); canvas.width = viewport.width; canvas.height = viewport.height
        await pdfPage.render({ canvas, viewport }).promise
        results.push({ name, pageCount: pdf.numPages, text: content.items.map((i: { str?: string }) => i.str ?? '').join(' '), links: annotations.map((a: { url?: string }) => a.url).filter(Boolean), png: canvas.toDataURL().split(',')[1], pptx: Array.from(new Uint8Array(await pptx.blob.arrayBuffer())) })
      }
      f.product.shootingTips = [{ id: 'long', url: '', instruction: 'Film the supplied product in natural light and show the details. '.repeat(120) }]
      let overflow = ''; try { await generateBriefPdf(f.product, f.draft, f.imageUrl) } catch (error) { overflow = (error as Error).name }
      return { results, overflow, cards }
    })
    assert.equal(result.overflow, 'BriefOverflowError')
    for (const sample of result.results) {
      assert.equal(sample.pageCount, 1)
      const zip = await JSZip.loadAsync(Buffer.from(sample.pptx))
      const xml = await zip.file('ppt/slides/slide1.xml').async('string')
      const rels = await zip.file('ppt/slides/_rels/slide1.xml.rels').async('string')
      assert.equal(zip.filter((p: string) => /^ppt\/slides\/slide\d+\.xml$/.test(p)).length, 1)
      if (sample.name === 'all-three') {
        for (const card of result.cards) {
          if (card.instruction) {
            assert.ok(sample.text.replace(/\s/g, '').includes(card.instruction.replace(/\s/g, '')))
            assert.ok(xml.replace(/<[^>]+>/g, '').replace(/\s/g, '').includes(card.instruction.replace(/\s/g, '')))
          }
          if (card.url) { assert.ok(sample.links.includes(card.url)); assert.ok(rels.includes(card.url)) }
        }
        assert.equal(sample.links.length, 2)
      }
      if (sample.name === 'instruction-only') { assert.equal(sample.links.length, 0); assert.ok(!sample.text.includes('Reference Video')) }
      if (sample.name === 'none') { assert.ok(!sample.text.includes('Shooting Tips')); assert.ok(!sample.text.includes('Mock Shooting')) }
      await writeFile(qa + '/' + sample.name + '.png', Buffer.from(sample.png, 'base64'))
    }
  } finally { await browser.close(); await vite.close() }
})

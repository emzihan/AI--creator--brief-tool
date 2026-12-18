import { prepareLogoImage } from './logo'
import { PDFDocument, PDFName, PDFString, rgb } from 'pdf-lib'
import type { BriefDraft, ProductInput } from '../brief/model'
import { referenceError } from '../brief/validation'
import { buildBriefLayout, type ColorRole } from './layout'
import { createProductPalette } from './palette'
import type { BriefDesign } from '../brief/design'
import { getProductAppearance } from './productAppearance'
import { cssFont, type FontSpec } from './text'
import { nativeFonts } from './nativeFonts'
import { drawBriefIcon, briefColor } from './drawing'
export { BriefOverflowError } from './layout'

export async function generateBriefPdf(product: ProductInput, draft: BriefDraft, imageUrl?: string, settings?: BriefDesign, logoUrl?: string) {
  const [{ image, auto }, logo] = await Promise.all([getProductAppearance(imageUrl), prepareLogoImage(logoUrl)])
  const palette = createProductPalette(settings?.mode === 'manual' ? settings.colors : auto.colors, settings?.softness ?? 65, settings?.mode === 'manual' ? false : auto.fallback)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('PDF drawing is unavailable in this browser.')
  const ctx = context
  const supplied = product.referenceUrls.flatMap((value, index) => {
    const url = value.trim()
    return url && !referenceError(url) ? [{ title: 'Reference Video ' + String(index + 1).padStart(2, '0'), description: '', url }] : []
  })
  const references = supplied.length ? supplied : draft.suggestions.map(ref => ({ title: ref.title, description: ref.description }))
  const pdf = await PDFDocument.create(); pdf.setTitle(product.name + ' — Creator Brief')
  const sans: FontSpec = { family: 'sans', size: 17, weight: 400 }, bold: FontSpec = { ...sans, weight: 700 }, serif: FontSpec = { ...bold, family: 'serif' }
  const fonts = await nativeFonts(pdf, [
    { value: [product.brandName, product.name].filter(Boolean).join(' '), font: serif },
    { value: [product.description, product.price, product.color, product.size, product.variants, product.hashtags, ...draft.hooks.map(hook => hook.text), ...draft.talkingPoints.map(pair => pair.talkingPoint), ...references.map(ref => ref.description)].join('\n'), font: sans },
    { value: [...draft.talkingPoints.map(pair => pair.sellingPoint), ...references.map(ref => ref.title)].join('\n'), font: bold },
  ])
  const design = buildBriefLayout(fonts.measure, product, draft, image, references, fonts.ink, logo)
  const scale = 3
  canvas.width = design.page.width * scale; canvas.height = design.page.height * scale
  ctx.scale(scale, scale)
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, design.page.width, design.page.height)
  const color = (role: ColorRole) => briefColor(palette, role)
  const ascents = new Map<string, number>()
  for (const element of design.elements) if (element.kind === 'text') {
    const font = cssFont(element.run.font)
    ctx.font = font; ctx.textBaseline = 'alphabetic'
    for (const line of element.run.lines) ascents.set(font, Math.max(ascents.get(font) ?? 0, fonts.ink(line, element.run.font).ascent))
  }
  for (const element of design.elements) {
    if (element.kind === 'text') {
      // Visible text is drawn natively below; the decorative raster contains no text.
    } else if (element.kind === 'gradient' || element.kind === 'shape') {
      if (element.kind === 'gradient') {
        const gradient = ctx.createLinearGradient(element.x, element.y, element.x + element.width, element.y + element.height)
        const stops = element.variant === 'points' ? palette.pointGradient : palette.gradient
        stops.forEach((stop, index) => gradient.addColorStop(index / (stops.length - 1), stop)); ctx.fillStyle = gradient
      } else ctx.fillStyle = color(element.fill)
      ctx.beginPath(); ctx.roundRect(element.x, element.y, element.width, element.height, element.radius); ctx.fill()
    } else if (element.kind === 'image' && image) {
      ctx.drawImage(image.source, image.crop.x, image.crop.y, image.crop.width, image.crop.height, element.x, element.y, element.width, element.height)
    } else if (element.kind === 'logo' && logo) {
      ctx.drawImage(logo.source, element.x, element.y, element.width, element.height)
    } else if (element.kind === 'icon') drawBriefIcon(ctx, palette, element)
  }
  const page = pdf.addPage([design.page.width, design.page.height])
  const raster = await pdf.embedPng(canvas.toDataURL('image/png'))
  page.drawImage(raster, { x: 0, y: 0, width: design.page.width, height: design.page.height })
  // Layout insertion order is the logical reading order, including rich titles/attributes.
  for (const element of design.elements) if (element.kind === 'text') {
    const hex = element.role === 'brand-title' ? '#111111' : element.color === 'primary' && element.role !== 'product-title' ? palette.emphasis : color(element.color)
    const tint = rgb(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255)
    element.run.lines.forEach((line, index) => {
      let x = element.x
      const baseline = element.y + index * element.run.lineHeight + (element.baselineOffset ?? ascents.get(cssFont(element.run.font)) ?? element.run.font.size * .8)
      for (const run of fonts.runs(line, element.run.font)) {
        page.drawText(run.text, { x, y: design.page.height - baseline, size: element.run.font.size, font: run.pdf, color: tint })
        x += run.pdf.widthOfTextAtSize(run.text, element.run.font.size)
      }
    })
  }
  for (const link of design.elements.filter(element => element.kind === 'link')) {
    const annotation = pdf.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [link.x, design.page.height - link.y - link.height, link.x + link.width, design.page.height - link.y], Border: [0, 0, 0], A: { S: 'URI', URI: PDFString.of(new URL(link.url).href) } })
    const key = PDFName.of('Annots'); if (!page.node.has(key)) page.node.set(key, pdf.context.obj([])); page.node.Annots()?.push(pdf.context.register(annotation))
  }
  const bytes = new Uint8Array(await pdf.save())
  return { bytes, blob: new Blob([bytes], { type: 'application/pdf' }), fileName: (product.name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '-').slice(0, 90) || 'Product') + ' - Creator Brief.pdf',
    pageCount: pdf.getPageCount(), width: design.page.width, height: design.page.height, layout: design, palette }
}
export function initiatePdfDownload(url: string, fileName: string) {
  const download = document.createElement('a'); download.href = url; download.download = fileName; document.body.append(download)
  try { download.click() } finally { download.remove() }
}

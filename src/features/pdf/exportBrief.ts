import { prepareLogoImage } from './logo'
import { PDFDocument, PDFName, PDFString } from 'pdf-lib'
import type { BriefDraft, ProductInput } from '../brief/model'
import { referenceError } from '../brief/validation'
import { buildBriefLayout, type LayoutElement, type ColorRole } from './layout'
import { createProductPalette } from './palette'
import type { BriefDesign } from '../brief/design'
import { getProductAppearance } from './productAppearance'
import { cssFont } from './text'
export { BriefOverflowError } from './layout'

export async function generateBriefPdf(product: ProductInput, draft: BriefDraft, imageUrl?: string, settings?: BriefDesign, logoUrl?: string) {
  await Promise.all([document.fonts.load('400 14px "Inter Variable"'), document.fonts.load('700 16px "Inter Variable"'), document.fonts.load('700 48px Georgia')])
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
  const design = buildBriefLayout((value, font) => { ctx.font = cssFont(font); return ctx.measureText(value).width }, product, draft, image, references, (value, font) => { ctx.font = cssFont(font); ctx.textBaseline = 'alphabetic'; const metric = ctx.measureText(value); return { ascent: metric.actualBoundingBoxAscent, descent: metric.actualBoundingBoxDescent } }, logo)
  const scale = 3
  canvas.width = design.page.width * scale; canvas.height = design.page.height * scale
  ctx.scale(scale, scale)
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, design.page.width, design.page.height)
  const color = (role: ColorRole) => role === 'ink' ? palette.foreground : role === 'white' ? palette.headingForeground : palette[role]
  function icon(element: Extract<LayoutElement, { kind: 'icon' }>) {
    ctx.save(); ctx.translate(element.x, element.y); ctx.scale(element.width / 24, element.height / 24)
    ctx.strokeStyle = element.color === 'primary' ? palette.emphasis : color(element.color); ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath()
    if (element.symbol === 'play') { ctx.moveTo(7, 4); ctx.lineTo(20, 12); ctx.lineTo(7, 20); ctx.closePath() }
    if (element.symbol === 'air') { for (const y of [6, 12, 18]) { ctx.moveTo(2, y); ctx.bezierCurveTo(8, y - 4, 14, y + 4, 21, y) } }
    if (element.symbol === 'feather') { ctx.moveTo(4, 21); ctx.lineTo(18, 5); ctx.moveTo(8, 17); ctx.bezierCurveTo(0, 8, 12, 0, 21, 3); ctx.bezierCurveTo(23, 13, 15, 19, 8, 17); ctx.moveTo(12, 11); ctx.lineTo(18, 11) }
    if (element.symbol === 'drop') { ctx.moveTo(12, 2); ctx.bezierCurveTo(8, 8, 4, 12, 4, 16); ctx.bezierCurveTo(4, 24, 20, 24, 20, 16); ctx.bezierCurveTo(20, 12, 16, 8, 12, 2) }
    if (element.symbol === 'shield') { ctx.moveTo(12, 2); ctx.lineTo(21, 6); ctx.lineTo(20, 15); ctx.quadraticCurveTo(17, 20, 12, 23); ctx.quadraticCurveTo(7, 20, 4, 15); ctx.lineTo(3, 6); ctx.closePath() }
    if (element.symbol === 'check') { ctx.arc(12, 12, 9, 0, Math.PI * 2); ctx.moveTo(7, 12); ctx.lineTo(10.5, 15.5); ctx.lineTo(17, 8.5) }
    if (element.symbol === 'external') { ctx.moveTo(5, 19); ctx.lineTo(19, 5); ctx.moveTo(7, 5); ctx.lineTo(19, 5); ctx.lineTo(19, 17) }
    if (element.symbol === 'cycle') { ctx.arc(12, 12, 8, .6, 5.8); ctx.moveTo(20, 4); ctx.lineTo(20, 10); ctx.lineTo(14, 8) }
    ctx.stroke(); ctx.restore()
  }
  const ascents = new Map<string, number>()
  for (const element of design.elements) if (element.kind === 'text') {
    const font = cssFont(element.run.font)
    ctx.font = font; ctx.textBaseline = 'alphabetic'
    for (const line of element.run.lines) ascents.set(font, Math.max(ascents.get(font) ?? 0, ctx.measureText(line).actualBoundingBoxAscent))
  }
  for (const element of design.elements) {
    if (element.kind === 'text') {
      ctx.font = cssFont(element.run.font); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = element.role === 'brand-title' ? '#111111' : element.color === 'primary' && element.role !== 'product-title' ? palette.emphasis : color(element.color)
      element.run.lines.forEach((line, index) => ctx.fillText(line, element.x, element.y + index * element.run.lineHeight + (element.baselineOffset ?? ascents.get(cssFont(element.run.font)) ?? element.run.font.size * .8)))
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
    } else if (element.kind === 'icon') icon(element)
  }
  const pdf = await PDFDocument.create(); pdf.setTitle(product.name + ' — Creator Brief')
  const page = pdf.addPage([design.page.width, design.page.height])
  const raster = await pdf.embedPng(canvas.toDataURL('image/png'))
  page.drawImage(raster, { x: 0, y: 0, width: design.page.width, height: design.page.height })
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

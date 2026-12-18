import pptxgen from 'pptxgenjs'
import { EXPORT_TYPOGRAPHY } from '../export/typography'
import { BriefOverflowError, MOBILE_PAGE, type TextElement, type LayoutElement } from '../pdf/layout'
import type { PdfArtifact } from '../pdf/usePdfArtifact'
import { getProductAppearance } from '../pdf/productAppearance'
import { prepareLogoImage } from '../pdf/logo'
import { briefColor, drawBriefIcon } from '../pdf/drawing'
import type { PreparedProductImage } from '../pdf/productImage'

export type PptxSource = Pick<PdfArtifact, 'layout' | 'palette' | 'fileName'>
const inches = (points: number) => points / 72
const hex = (value: string) => value.replace('#', '')
const geometry = (e: { x: number; y: number; width: number; height: number }) => ({ x: inches(e.x), y: inches(e.y), w: inches(e.width), h: inches(e.height) })
function raster(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.ceil(width * 3)); canvas.height = Math.max(1, Math.ceil(height * 3))
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Image export is unavailable in this browser.')
  ctx.scale(3, 3); draw(ctx); return canvas.toDataURL('image/png')
}
function picture(image: PreparedProductImage) {
  const c = image.crop, scale = Math.min(1, 2048 / Math.max(c.width, c.height))
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(c.width * scale)); canvas.height = Math.max(1, Math.round(c.height * scale))
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Image export is unavailable in this browser.')
  ctx.drawImage(image.source, c.x, c.y, c.width, c.height, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/png')
}
/** Join same-line title tokens, keeping brand/product titles separately editable.
 * Exceptional wrapped titles retain one editable box per line, without reflowing.
 */
function editableElements(elements: LayoutElement[]) {
  const result: LayoutElement[] = []
  for (const e of elements) {
    const previous = result.at(-1)
    if (e.kind === 'text' && ['brand-title', 'product-title'].includes(e.role) && previous?.kind === 'text' && previous.role === e.role && previous.y === e.y) {
      previous.run.lines[0] += e.run.lines[0]; previous.width = e.x + e.width - previous.x
    } else result.push(e.kind === 'text' ? { ...e, run: { ...e.run, lines: [...e.run.lines] } } : e)
  }
  return result
}
/** Adapt the displayed, overflow-checked PDF layout; never create a second layout. */
export async function generateBriefPptx(source: PptxSource, imageUrl?: string, logoUrl?: string) {
  const { layout, palette } = source
  if (layout.page.width !== MOBILE_PAGE.width || layout.page.height !== MOBILE_PAGE.height || layout.usedHeight > layout.page.height || layout.bodySize < 12.5) throw new BriefOverflowError()
  if (layout.elements.some(e => ![e.x, e.y, e.width, e.height].every(Number.isFinite) || e.x < 0 || e.y < 0 || e.x + e.width > layout.page.width + .1 || e.y + e.height > layout.page.height + .1)) throw new BriefOverflowError()
  const [{ image }, logo] = await Promise.all([getProductAppearance(imageUrl), prepareLogoImage(logoUrl)])
  if (layout.elements.some(e => e.kind === 'image') && !image) throw new Error('The product image is unavailable. Please retry after it loads.')
  if (layout.elements.some(e => e.kind === 'logo') && !logo) throw new Error('The brand logo is unavailable. Please replace it or retry.')
  const pptx = new pptxgen()
  pptx.defineLayout({ name: 'CREATOR_9_16', width: inches(layout.page.width), height: inches(layout.page.height) }); pptx.layout = 'CREATOR_9_16'
  pptx.author = 'Creator Brief'; pptx.subject = 'Editable creator brief'; pptx.title = source.fileName.replace(/\.pdf$/i, '')
  pptx.theme = { headFontFace: EXPORT_TYPOGRAPHY.serif.pptxFamily, bodyFontFace: EXPORT_TYPOGRAPHY.sans.pptxFamily }
  const slide = pptx.addSlide(); slide.background = { color: 'FFFFFF' }
  const links = layout.elements.filter((e): e is Extract<LayoutElement, { kind: 'link' }> => e.kind === 'link')
  function hyperlink(e: LayoutElement) {
    const link = links.find(l => e.x >= l.x - .1 && e.y >= l.y - .1 && e.x + e.width <= l.x + l.width + .1 && e.y + e.height <= l.y + l.height + .1)
    return link ? { url: link.url, tooltip: 'Open original reference video' } : undefined
  }
  function text(e: TextElement, index: number) {
    const value = e.run.lines.join('\n'); if (!value.trim()) return
    const color = e.role === 'brand-title' ? '#111111' : e.color === 'primary' && e.role !== 'product-title' ? palette.emphasis : briefColor(palette, e.color)
    // The measured hard line breaks are retained. No automatic shrinking/reflow.
    // A small right tolerance accommodates native Office font rounding.
    const centered = ['reference-heading', 'reference-title', 'hashtag-heading'].includes(e.role)
    const width = Math.min(layout.page.width - e.x, e.width + (centered ? 0 : 2))
    slide.addText(value, { ...geometry({ ...e, width }), objectName: e.role + ' ' + index,
      fontFace: EXPORT_TYPOGRAPHY[e.run.font.family].pptxFamily, fontSize: e.run.font.size, bold: e.run.font.weight === 700,
      color: hex(color), align: centered ? 'center' : 'left', charSpacing: 0, underline: { style: 'none' }, margin: 0, breakLine: false, valign: e.baselineOffset !== undefined ? 'middle' : 'top',
      lineSpacingMultiple: 1, lineSpacing: e.run.lineHeight, paraSpaceAfter: 0, paraSpaceBefore: 0,
      wrap: false, fit: 'none', isTextBox: true, hyperlink: hyperlink(e) })
  }
  for (const [index, e] of editableElements(layout.elements).entries()) {
    if (e.kind === 'text') text(e, index)
    else if (e.kind === 'shape') slide.addShape(pptx.ShapeType.roundRect, { ...geometry(e), objectName: e.role ?? 'Editable content block ' + index,
      rectRadius: inches(e.radius), line: { transparency: 100 }, fill: { color: hex(briefColor(palette, e.fill)) }, hyperlink: hyperlink(e) })
    else if (e.kind === 'gradient') {
      const data = raster(e.width, e.height, ctx => {
        const gradient = ctx.createLinearGradient(0, 0, e.width, e.height), stops = e.variant === 'points' ? palette.pointGradient : palette.gradient
        stops.forEach((stop, i) => gradient.addColorStop(i / (stops.length - 1), stop)); ctx.fillStyle = gradient
        ctx.beginPath(); ctx.roundRect(0, 0, e.width, e.height, e.radius); ctx.fill()
      })
      slide.addImage({ ...geometry(e), data, objectName: e.variant + ' gradient background (image)', altText: e.variant + ' gradient background' })
    } else if (e.kind === 'image' && image) slide.addImage({ ...geometry(e), data: picture(image), objectName: 'Product image', altText: 'Uploaded product image' })
    else if (e.kind === 'logo' && logo) slide.addImage({ ...geometry(e), data: picture(logo), objectName: 'Brand logo', altText: 'Uploaded brand logo' })
    else if (e.kind === 'icon') {
      const data = raster(e.width, e.height, ctx => drawBriefIcon(ctx, palette, { ...e, x: 0, y: 0 }))
      slide.addImage({ ...geometry(e), data, objectName: e.symbol + ' icon ' + index, altText: e.symbol + ' icon', hyperlink: hyperlink(e) })
    }
  }
  slide.addNotes('Editable creator brief. Text, capsules and solid blocks are native PowerPoint elements. Gradients, outline icons, product photography and logo are separate PNG assets. Fonts are referenced, not embedded. Georgia preserves the serif title treatment; Arial provides portable sans-serif body text. Exact font availability and typography must be checked after import. Independent-element Canva import was manually verified before this typography refinement.')
  const blob = await pptx.write({ outputType: 'blob', compression: true })
  if (!(blob instanceof Blob)) throw new Error('The PowerPoint file could not be generated in this browser.')
  return { blob, fileName: source.fileName.replace(/\.pdf$/i, '.pptx') }
}

import type { BriefDraft, ProductInput } from '../brief/model.ts'
import type { Bounds, ImageGeometry } from './productImage.ts'
import { containedImage } from './productImage.ts'
import { formatPdfPrice } from './price.ts'
import { wrapText, type FontSpec, type MeasureText, type TextRun } from './text.ts'

export const MOBILE_PAGE = { width: 540, height: 960, margin: 24, format: '9:16' } as const
export type ColorRole = 'ink' | 'primary' | 'white' | 'surface' | 'secondarySurface' | 'referenceSurface'
export type SemanticIcon = 'air' | 'feather' | 'drop' | 'shield' | 'cycle'
export interface TextElement extends Bounds { kind: 'text'; role: string; run: TextRun; color: ColorRole; baselineOffset?: number }
export type LayoutElement = TextElement
  | (Bounds & { kind: 'shape'; fill: ColorRole; radius: number; role?: string })
  | (Bounds & { kind: 'gradient'; radius: number; variant: 'hooks' | 'points' })
  | (Bounds & { kind: 'image' | 'logo' })
  | (Bounds & { kind: 'icon'; symbol: SemanticIcon | 'play' | 'check' | 'external'; color: ColorRole })
  | (Bounds & { kind: 'link'; url: string })
export interface BriefLayout { page: { width: number; height: number; margin: number; format: string }; elements: LayoutElement[]; bodySize: number; spacing: number; usedHeight: number; imageState: 'transparent' | 'opaque' | 'none'; imagePlacement: 'side' | 'stacked' | 'none'; overlap: boolean }
export class BriefOverflowError extends Error {
  constructor() { super('This brief contains too much content for a readable single-page 9:16 export. Shorten the product title, description, hooks, talking points, references, or brand requirements, then try again. Your saved content has not been changed.'); this.name = 'BriefOverflowError' }
}
export function semanticIcon(value: string): SemanticIcon | undefined {
  if (/\b(?:not|no|without)\b|不|非|无|未/iu.test(value)) return
  const matches: [RegExp, SemanticIcon][] = [[/breathab|ventilat|透气|通风/iu, 'air'], [/lightweight|portable|轻量|轻巧|便携/iu, 'feather'], [/waterproof|防水/iu, 'drop'], [/durab|protect|耐用|防护/iu, 'shield'], [/recycl|reusab|循环|可重复|再生/iu, 'cycle']]
  return matches.find(([pattern]) => pattern.test(value))?.[1]
}
interface Reference { title: string; description: string; url?: string }
interface Profile { body: number; gap: number; pad: number }
// Tighten spacing before stepping down body typography; images follow measured copy.
const profiles: Profile[] = [
  { body: 17, gap: 14, pad: 18 },
  { body: 17, gap: 9, pad: 14 },
  { body: 17, gap: 7, pad: 12 },
  { body: 15, gap: 12, pad: 16 },
  { body: 15, gap: 7, pad: 12 },
  { body: 14, gap: 7, pad: 12 },
  { body: 13, gap: 6, pad: 11 },
  { body: 12.5, gap: 6, pad: 10 },
]
export type MeasureInk = (value: string, font: FontSpec) => { ascent: number; descent: number }
export function buildBriefLayout(measure: MeasureText, product: ProductInput, draft: BriefDraft, image?: ImageGeometry, references: Reference[] = [], ink: MeasureInk = (_value, font) => ({ ascent: font.size * .8, descent: font.size * .2 }), logo?: ImageGeometry): BriefLayout {
  const { width: pageWidth, height: pageHeight, margin } = MOBILE_PAGE
  const full = pageWidth - margin * 2
  function attempt(profile: Profile, spread = 0): BriefLayout {
    const elements: LayoutElement[] = []
    const backgrounds: LayoutElement[] = []
    let imageElement: (Bounds & { kind: 'image' }) | undefined
    let overlapsHook = false
    let infoBottom = 0
    const body = profile.body, innerX = margin + 16, innerWidth = full - 32
    const headingFont: FontSpec = { family: 'sans', size: 14, weight: 700 }
    // Section headings and the connected Hashtags label share typography and height.
    const headingInk = ink('Hook Ideas Selling & Talking Points', headingFont)
    const pillHeight = Math.ceil(headingInk.ascent + headingInk.descent + 8)
    const text = (value: string, x: number, y: number, width: number, size = body, weight: 400 | 700 = 400, color: ColorRole = 'ink', role = 'body', family: FontSpec['family'] = 'sans') => {
      const run = wrapText(measure, value, width, { family, size, weight })
      elements.push({ kind: 'text', role, x, y, width, height: run.height, run, color }); return run.height
    }
    const centered = (value: string, x: number, y: number, width: number, height: number, font: FontSpec, color: ColorRole, role: string) => {
      const metric = ink(value, font), w = measure(value, font)
      elements.push({ kind: 'text', role, x: x + (width - w) / 2, y, width: w, height, color, baselineOffset: (height - metric.ascent - metric.descent) / 2 + metric.ascent,
        run: { font, lines: [value], lineHeight: height, height } })
    }
    function pill(label: string, y: number) {
      const width = measure(label, headingFont) + 20
      const metric = ink(label, headingFont), baseline = (pillHeight - metric.ascent - metric.descent) / 2 + metric.ascent
      elements.push({ kind: 'shape', x: innerX, y, width, height: pillHeight, fill: 'primary', radius: pillHeight / 2 })
      elements.push({ kind: 'text', role: 'section-heading', x: innerX + 10, y, width: width - 20, height: pillHeight, color: 'white', baselineOffset: baseline,
        run: { font: headingFont, lines: [label], lineHeight: pillHeight, height: pillHeight } })
    }
    // Fit the complete rich title to one line down to a readable floor, then wrap.
    const combinedTitle = [product.brandName?.trim(), product.name].filter(Boolean).join(' ')
    let size = 52
    while (size > 26 && measure(combinedTitle, { family: 'serif', size, weight: 700 }) > full) size--
    const titleFont: FontSpec = { family: 'serif', size, weight: 700 }
    let x: number = margin, y: number = margin, lineHasText = false
    const titleParts = [{ value: product.brandName?.trim() ?? '', color: 'ink' as const, role: 'brand-title' }, { value: product.name, color: 'primary' as const, role: 'product-title' }].filter(part => part.value)
    for (const [index, part] of titleParts.entries()) {
      for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'word' }).segment((index ? ' ' : '') + part.value)) {
        const tokens = measure(segment, titleFont) > full ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(segment)].map(item => item.segment) : [segment]
        for (const token of tokens) {
          if (token.includes('\n')) { y += size * 1.18; x = margin; lineHasText = false; continue }
          const w = measure(token, titleFont)
          if (lineHasText && x + w > pageWidth - margin + .001) { y += size * 1.18; x = margin; lineHasText = false }
          if (!lineHasText && !token.trim()) continue
          elements.push({ kind: 'text', role: part.role, x, y, width: w, height: size * 1.18, run: { lines: [token], font: titleFont, lineHeight: size * 1.18, height: size * 1.18 }, color: part.color })
          x += w; lineHasText = true
        }
      }
    }
    y += size * 1.18 + 14
    const infoTop = y
    const imageColumn = image ? (full - 14) / 2 : 0
    const infoWidth = full - (imageColumn ? imageColumn + 14 : 0)
    y += text(product.description, margin, y, infoWidth, body, 400, 'ink', 'description')
    // Inline rich attributes retain exact values while making only labels bold.
    function attributes(parts: { value: string; bold?: boolean }[]) {
      y += 8
      const font: FontSpec = { family: 'sans', size: body, weight: 400 }
      let cursor = margin, rowY = y
      for (const part of parts) {
        const f = { ...font, weight: part.bold ? 700 as const : 400 as const }
        const segments = measure(part.value, f) <= infoWidth ? [part.value] : [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(part.value)].map(item => item.segment)
        for (const segment of segments) {
        const tokens = measure(segment, f) > infoWidth ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(segment)].map(item => item.segment) : [segment]
        for (const token of tokens) {
          const w = measure(token, f)
          if (token.includes('\n') || (cursor > margin && cursor + w > margin + infoWidth + .001)) { rowY += body * 1.34; cursor = margin; if (token.includes('\n')) continue }
          if (cursor === margin && !token.trim()) continue
          elements.push({ kind: 'text', role: part.bold ? 'attribute-label' : 'attribute-value', x: cursor, y: rowY, width: w, height: body * 1.34, color: 'ink', run: { font: f, lines: [token.trimEnd()], lineHeight: body * 1.34, height: body * 1.34 } })
          cursor += w
        }
      }
      }
      y = rowY + body * 1.34
    }
    if (product.price.trim()) attributes([{ value: 'Price: ', bold: true }, { value: formatPdfPrice(product.price) }])
    const details = []
    if (product.color.trim()) details.push({ value: 'Color: ', bold: true }, { value: product.color })
    if (product.size.trim()) { if (details.length) details.push({ value: ' · ' }); details.push({ value: 'Size: ', bold: true }, { value: product.size }) }
    if (details.length) attributes(details)
    if (product.variants.trim()) attributes([{ value: 'Colors/Sizes (legacy): ', bold: true }, { value: product.variants }])
    if (image) {
      // Copy owns the header height. Containment may leave space around narrow
      // products, but an image must never add height or move the text group.
      const infoHeight = y - infoTop
      const rect = containedImage(image, {
        x: pageWidth - margin - imageColumn, y: infoTop,
        width: imageColumn, height: infoHeight,
      })
      imageElement = { kind: 'image', ...rect }; elements.push(imageElement)
      infoBottom = y
    }
    y += profile.gap
    function section(label: string, variant: 'hooks' | 'points', content: () => void, reserve = 0) {
      const start = y
      y += profile.pad + reserve
      pill(label, y); y += pillHeight + profile.gap
      content()
      y += profile.pad + spread
      backgrounds.push({ kind: 'gradient', variant, x: margin, y: start, width: full, height: y - start, radius: 20 })
      y += profile.gap
    }
    section('Hook Ideas', 'hooks', () => {
      draft.hooks.forEach((hook, index) => {
        elements.push({ kind: 'shape', x: innerX + 2, y: y + body * .43, width: 5, height: 5, fill: 'primary', radius: 2.5 })
        y += text(hook.text, innerX + 17, y, innerWidth - 17, body, 400, 'ink', 'hook')
        if (index < draft.hooks.length - 1) y += profile.gap * .65
      })
    })
    // Only transparent subjects can use the measured empty right side of the
    // Hook header. Copy/block positions never move to accommodate enlargement.
    if (image?.transparent && imageElement) {
      const hook = backgrounds.find(element => element.kind === 'gradient' && element.variant === 'hooks')!
      const safety = 4
      let bottom = Math.min(pageHeight - margin, hook.y + profile.pad + pillHeight)
      const occupied = elements.filter(element => element !== imageElement).map(element => {
        if (element.kind !== 'text') return element
        const width = Math.max(...element.run.lines.map(line => measure(line, element.run.font)), 0)
        return { ...element, width: Math.min(element.width, width) }
      })
      const columnX = pageWidth - margin - imageColumn
      for (const obstacle of occupied) {
        if (obstacle.x + obstacle.width + safety <= columnX || obstacle.x - safety >= pageWidth - margin) continue
        if (obstacle.y + obstacle.height + safety > infoTop && obstacle.y - safety < bottom) bottom = Math.max(infoBottom, obstacle.y - safety)
      }
      const candidate = containedImage(image, { x: columnX, y: infoTop, width: imageColumn, height: Math.max(0, bottom - infoTop) })
      const collision = occupied.some(obstacle => candidate.x < obstacle.x + obstacle.width + safety && candidate.x + candidate.width + safety > obstacle.x && candidate.y < obstacle.y + obstacle.height + safety && candidate.y + candidate.height + safety > obstacle.y)
      if (!collision && candidate.height > imageElement.height + .01) {
        Object.assign(imageElement, candidate)
        overlapsHook = candidate.y + candidate.height > hook.y
      }
    }
    section('Selling & Talking Points', 'points', () => {
      draft.talkingPoints.forEach((pair, index) => {
        const symbol = semanticIcon(pair.sellingPoint) ?? 'check'
        elements.push({ kind: 'icon', symbol, x: innerX, y: y + 1, width: 20, height: 20, color: 'primary' })
        const h = text(pair.sellingPoint, innerX + 27, y, innerWidth - 27, body + 1, 700, 'ink', 'selling-point')
        y += h + 3 + text(pair.talkingPoint, innerX + 27, y + h + 3, innerWidth - 27, body, 400, 'ink', 'talking-point')
        if (index < draft.talkingPoints.length - 1) y += profile.gap
      })
    })
    if (references.length) {
      const start = y
      y += profile.pad
      const label = references.some(ref => ref.url) ? 'Reference Videos' : 'Mock Shooting Suggestions'
      const font = headingFont, heading = wrapText(measure, label, innerWidth, font)
      // Heading is centered directly on the section surface, never in a pill.
      for (const line of heading.lines) { centered(line, innerX, y, innerWidth, 20, font, 'primary', 'reference-heading'); y += 20 }
      y += profile.gap
      const linked = references.every(ref => ref.url)
      const columns = linked ? Math.min(3, references.length) : Math.min(2, references.length)
      const gap = 8, pad = 10, cardWidth = (innerWidth - gap * (columns - 1)) / columns
      for (let index = 0; index < references.length; index += columns) {
        const refs = references.slice(index, index + columns)
        const single = linked && references.length === 1
        const font: FontSpec = { family: 'sans', size: linked ? columns >= 3 ? 12.5 : 14 : Math.max(11.5, body - 1), weight: 700 }
        const cards = refs.map(ref => ({ ref, title: wrapText(measure, ref.title, cardWidth - pad * 2 - (single ? 64 : 0), font), detail: ref.url ? undefined : wrapText(measure, ref.description, cardWidth - pad * 2, { ...font, weight: 400 }) }))
        const height = Math.max(...cards.map(card => card.ref.url ? single ? Math.max(42, card.title.height + 16) : card.title.height + 43 : card.title.height + 6 + card.detail!.height + pad * 2))
        cards.forEach(({ ref, title }, column) => {
          const x = innerX + column * (cardWidth + gap)
          elements.push({ kind: 'shape', x, y, width: cardWidth, height, fill: 'white', radius: 12 })
          if (ref.url) {
            elements.push({ kind: 'icon', symbol: 'play', x: single ? x + 14 : x + (cardWidth - 18) / 2, y: single ? y + (height - 18) / 2 : y + 10, width: 18, height: 18, color: 'primary' })
            const titleY = single ? y + (height - title.height) / 2 : y + 32
            title.lines.forEach((line, lineIndex) => centered(line, single ? x + 42 : x + pad, titleY + lineIndex * title.lineHeight, single ? cardWidth - 78 : cardWidth - pad * 2, title.lineHeight, font, 'ink', 'reference-title'))
            elements.push({ kind: 'icon', symbol: 'external', x: x + cardWidth - 22, y: single ? y + (height - 12) / 2 : y + 9, width: 12, height: 12, color: 'primary' })
            elements.push({ kind: 'link', x, y, width: cardWidth, height, url: ref.url })
          } else {
            text(ref.title, x + pad, y + pad, cardWidth - pad * 2, font.size, 700, 'ink', 'reference-title')
            text(ref.description, x + pad, y + pad + title.height + 6, cardWidth - pad * 2, font.size, 400, 'ink', 'reference-detail')
          }
        })
        y += height + gap
      }
      y += profile.pad - gap + spread
      backgrounds.push({ kind: 'shape', x: margin, y: start, width: full, height: y - start, fill: 'referenceSurface', radius: 20 })
      y += profile.gap
    }
    // Footer uses only the space its saved hashtags/logo need. Branding never
    // changes the product header, and the fitting profiles include this height.
    const logoMaxHeight = Math.max(pillHeight * 2, body * 3)
    const logoWidth = logo ? Math.min(full * .22, logo.width / logo.height * logoMaxHeight) : 0
    const logoHeight = logo ? logoWidth * logo.height / logo.width : 0
    const hashtagWidth = logo ? full - logoWidth - 12 : full
    let tagHeight = 0
    if (product.hashtags.trim()) {
      const labelWidth = measure('Hashtags', headingFont) + 20
      const valueX = margin + labelWidth + 10, available = margin + hashtagWidth - 10 - valueX
      const run = wrapText(measure, product.hashtags, available, { family: 'sans', size: body, weight: 400 })
      const single = run.lines.length === 1
      const height = single ? pillHeight : Math.max(pillHeight, run.height + 12)
      tagHeight = height
      const tagY = y + (Math.max(height, logoHeight) - height) / 2
      const labelY = tagY + (height - pillHeight) / 2
      // The light segment joins behind the label's right cap. It never surrounds
      // the label's left/top/bottom edges, even when the content wraps to more rows.
      backgrounds.push({ kind: 'shape', role: 'hashtag-background', x: margin + labelWidth / 2, y: tagY, width: hashtagWidth - labelWidth / 2, height, fill: 'surface', radius: pillHeight / 2 })
      elements.push({ kind: 'shape', role: 'hashtag-label', x: margin, y: labelY, width: labelWidth, height: pillHeight, fill: 'primary', radius: pillHeight / 2 })
      centered('Hashtags', margin, labelY, labelWidth, pillHeight, headingFont, 'white', 'hashtag-heading')
      const metric = ink(run.lines[0], run.font)
      elements.push({ kind: 'text', role: 'hashtags', x: valueX, y: single ? tagY : tagY + 6, width: available, height: single ? height : run.height, color: 'ink', run: single ? { ...run, lineHeight: height, height } : run,
        ...(single ? { baselineOffset: (height - metric.ascent - metric.descent) / 2 + metric.ascent } : {}) })
    }
    const footerHeight = Math.max(tagHeight, logoHeight)
    if (logo) elements.push({ kind: 'logo', ...containedImage(logo, { x: pageWidth - margin - logoWidth, y, width: logoWidth, height: footerHeight }) })
    if (footerHeight) y += footerHeight + profile.gap
    return { page: MOBILE_PAGE, elements: [...backgrounds, ...elements], bodySize: body, spacing: profile.gap, usedHeight: y - profile.gap + margin, imageState: !image ? 'none' : image.transparent ? 'transparent' : 'opaque', imagePlacement: image ? 'side' : 'none', overlap: overlapsHook }
  }
  for (const profile of profiles) {
    const layout = attempt(profile)
    if (layout.usedHeight <= pageHeight) {
      // Share modest spare room among content blocks; never add a large empty tail.
      const blocks = references.length ? 3 : 2
      const spread = Math.floor(Math.min(18, Math.max(0, pageHeight - layout.usedHeight) / blocks) * 100) / 100
      const expanded = spread > 1 ? attempt(profile, spread) : layout
      return expanded.usedHeight <= pageHeight ? expanded : layout
    }
  }
  throw new BriefOverflowError()
}

import { PDFDocument, PDFName, PDFString } from 'pdf-lib'
import { briefFormat, creativeReferences, type BriefDraft, type ProductInput } from '../brief/model'
import { referenceError } from '../brief/validation'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 28
const WIDTH = PAGE_WIDTH - 2 * MARGIN
const FONT = '"Inter Variable", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'

type Link = { x: number; y: number; width: number; height: number; url: string }
type TextRun = { lines: string[]; size: number; weight: number; lineHeight: number; height: number }
type Palette = { ink: string; tint: string; light: string; accent: string }

export class BriefOverflowError extends Error {
  constructor(public readonly sections: string[]) {
    super('This brief is too long to fit on one A4 page at a readable size. Shorten ' + sections.join(' or ') + ' and try again.')
    this.name = 'BriefOverflowError'
  }
}

async function loadImage(url?: string) {
  if (!url) return
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

function paletteFrom(image?: HTMLImageElement): Palette {
  const neutral = { ink: '#24343B', tint: '#E9EEF0', light: '#F4F7F8', accent: '#546F7A' }
  if (!image) return neutral
  const sample = document.createElement('canvas')
  sample.width = 48
  sample.height = 48
  const context = sample.getContext('2d', { willReadFrequently: true })
  if (!context) return neutral
  context.drawImage(image, 0, 0, 48, 48)
  const pixels = context.getImageData(0, 0, 48, 48).data
  const colors = new Map<string, { weight: number; total: number[] }>()
  for (let i = 0; i < pixels.length; i += 4) {
    const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]]
    const low = Math.min(...rgb)
    const high = Math.max(...rgb)
    if (pixels[i + 3] < 180 || low > 220 || high - low < 19) continue
    const weight = (high - low) / 255
    const key = rgb.map(channel => Math.floor(channel / 40)).join(',')
    const bucket = colors.get(key) ?? { weight: 0, total: [0, 0, 0] }
    bucket.weight += weight
    rgb.forEach((channel, index) => { bucket.total[index] += channel * weight })
    colors.set(key, bucket)
  }
  const best = [...colors.values()].sort((a, b) => b.weight - a.weight)[0]
  if (!best || best.weight < 2) return neutral
  const mix = (target: number, amount: number) =>
    'rgb(' + best.total.map(sum => Math.round(sum / best.weight * (1 - amount) + target * amount)).join(',') + ')'
  return { ink: mix(0, .66), tint: mix(255, .83), light: mix(255, .94), accent: mix(0, .33) }
}

function measure(ctx: CanvasRenderingContext2D, value: string, width: number, size: number, weight = 400): TextRun {
  ctx.font = weight + ' ' + size + 'px ' + FONT
  const lines: string[] = []
  // Segment before measuring so Chinese break opportunities and long unbroken input both work.
  const words = new Intl.Segmenter(undefined, { granularity: 'word' })
  const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  for (const paragraph of value.split(/\r\n?|\n/)) {
    let line = ''
    const tokens: string[] = []
    for (const { segment } of words.segment(paragraph)) {
      if (tokens.length && /^[,.!?;:%，。！？；：、）】》]/u.test(segment)) {
        tokens[tokens.length - 1] += segment
      } else tokens.push(segment)
    }
    for (const segment of tokens) {
      if (ctx.measureText(line + segment).width <= width) {
        line += segment
        continue
      }
      if (line.trim()) lines.push(line.trimEnd())
      line = segment.trimStart()
      if (ctx.measureText(line).width <= width) continue
      const longWord = line
      line = ''
      for (const { segment: letter } of graphemes.segment(longWord)) {
        if (line && ctx.measureText(line + letter).width > width) {
          lines.push(line)
          line = ''
        }
        line += letter
      }
    }
    lines.push(line.trimEnd())
  }
  const lineHeight = size * 1.33
  return { lines, size, weight, lineHeight, height: lines.length * lineHeight }
}

function text(ctx: CanvasRenderingContext2D, run: TextRun, x: number, y: number, color = '#25282B') {
  ctx.font = run.weight + ' ' + run.size + 'px ' + FONT
  ctx.textBaseline = 'top'
  ctx.fillStyle = color
  run.lines.forEach((line, index) => ctx.fillText(line, x, y + index * run.lineHeight))
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, 9)
  ctx.fill()
}

function contain(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight)
  const w = image.naturalWidth * scale
  const h = image.naturalHeight * scale
  ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h)
}

function layout(ctx: CanvasRenderingContext2D, product: ProductInput, draft: BriefDraft, image: HTMLImageElement | undefined, density: number, bodySize: number) {
  const refs = creativeReferences(product, draft)
  const pad = 11 + density * 11
  const gap = 9 + density * 11
  const cardGap = 5 + density * 5
  const headerHeight = 46 + density * 7
  const heroImageHeight = 85 + density * 140
  const imageWidth = 173 + density * 26
  const copyWidth = WIDTH - 2 * pad - (image ? imageWidth + gap : 0)
  const title = measure(ctx, product.name, copyWidth, 21 + density * 8, 700)
  const description = measure(ctx, 'Product Description: ' + product.description, copyWidth, bodySize)
  const informationRows = [
    product.color.trim() && 'Color: ' + product.color,
    product.size.trim() && 'Size: ' + product.size,
    product.price.trim() && 'Price: ' + product.price,
    product.variants.trim() && 'Colors/Sizes (legacy): ' + product.variants,
  ].filter((value): value is string => Boolean(value)).map(value => measure(ctx, value, copyWidth, bodySize, 600))
  const heroCopyHeight = title.height + cardGap + description.height
    + informationRows.reduce((height, row) => height + cardGap + row.height, 0)
  const heroHeight = 2 * pad + Math.max(heroCopyHeight, image ? heroImageHeight : 37 + density * 42)

  const hooksWidth = Math.round((WIDTH - gap) * .39)
  const pointsWidth = WIDTH - gap - hooksWidth
  const hooks = draft.hooks.map(hook => measure(ctx, hook.text, hooksWidth - 2 * pad - 21, bodySize))
  const pairs = draft.talkingPoints.map(pair => ({
    title: measure(ctx, pair.sellingPoint, pointsWidth - 2 * pad - 21, bodySize + 1.2, 700),
    body: measure(ctx, pair.talkingPoint, pointsWidth - 2 * pad - 21, bodySize),
  }))
  const headingHeight = 25
  const hookHeights = hooks.map(hook => hook.height + 2 * pad)
  const pairHeights = pairs.map(pair => pair.title.height + pair.body.height + 2 * pad + 4)
  const scriptHeight = headingHeight + Math.max(
    hookHeights.reduce((sum, height) => sum + height, 0) + Math.max(0, hooks.length - 1) * cardGap,
    pairHeights.reduce((sum, height) => sum + height, 0) + Math.max(0, pairs.length - 1) * cardGap,
  )

  const referenceColumns = refs.length === 1 ? 1 : 2
  const refWidth = (WIDTH - (referenceColumns - 1) * gap) / referenceColumns
  const referenceCards = refs.map(ref => {
    const url = ref.url?.trim()
    const href = url && !referenceError(url) ? url : undefined
    const tiktok = href ? /(^|\.)tiktok\.com$/i.test(new URL(href).hostname) : false
    const textWidth = refWidth - 2 * pad - (tiktok ? 28 : 0)
    const title = measure(ctx, ref.title, textWidth, bodySize + .5, 700)
    const detail = measure(ctx, href ? (tiktok ? 'Open TikTok Video' : 'Open Reference Video') : (ref.description || url || ''), textWidth, bodySize)
    return { href, tiktok, title, detail, height: 2 * pad + Math.max(22, title.height + detail.height + 3) }
  })
  const referenceRows: number[] = []
  referenceCards.forEach((card, index) => {
    const row = Math.floor(index / referenceColumns)
    referenceRows[row] = Math.max(referenceRows[row] ?? 0, card.height)
  })
  const referencesHeight = refs.length ? headingHeight + referenceRows.reduce((sum, height) => sum + height, 0) + Math.max(0, referenceRows.length - 1) * cardGap : 0

  const brandFields = [['Must Mention', product.mustMention], ['Hashtags', product.hashtags]].filter(([, value]) => value.trim())
  const brandRuns = brandFields.map(([label, value]) => ({ label, run: measure(ctx, value, WIDTH - 2 * pad, bodySize) }))
  const brandHeight = brandRuns.length ? headingHeight + pad + brandRuns.reduce((sum, { run }) => sum + run.height + 14 + pad, 0) : 0
  const total = headerHeight + heroHeight + gap + scriptHeight
    + (referencesHeight ? gap + referencesHeight : 0) + (brandHeight ? gap + brandHeight : 0)

  return { total, headerHeight, pad, gap, cardGap, headingHeight, imageWidth, title, description, informationRows, heroCopyHeight, heroHeight,
    hooksWidth, pointsWidth, hooks, pairs, hookHeights, pairHeights, scriptHeight, refWidth, referenceCards, referenceRows, referencesHeight, brandRuns, brandHeight, referenceColumns }
}

export async function generateBriefPdf(product: ProductInput, draft: BriefDraft, imageUrl?: string) {
  const [image, logo] = await Promise.all([
    loadImage(imageUrl),
    loadImage(import.meta.env.BASE_URL + 'tiktok-logo.png'),
    document.fonts.load('400 12px "Inter Variable"'),
    document.fonts.load('700 12px "Inter Variable"'),
  ])
  const palette = paletteFrom(image)
  const canvas = document.createElement('canvas')
  const scale = 3
  canvas.width = Math.ceil(PAGE_WIDTH * scale)
  canvas.height = Math.ceil(PAGE_HEIGHT * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('PDF drawing is unavailable in this browser.')
  const ctx = context
  ctx.scale(scale, scale)
  const available = PAGE_HEIGHT - 2 * MARGIN
  let design = layout(ctx, product, draft, image, 0, 11)
  if (design.total > available) design = layout(ctx, product, draft, image, 0, 10)
  if (design.total > available) {
    const ranked = [
      { label: 'the product description', height: design.description.height },
      { label: 'the hooks and talking points', height: design.scriptHeight - design.headingHeight },
      { label: 'the creative references', height: design.referencesHeight },
      { label: 'the brand requirements', height: design.brandHeight },
    ].sort((a, b) => b.height - a.height)
    throw new BriefOverflowError(ranked.slice(0, 2).map(section => section.label))
  }
  const size = design.description.size
  let low = 0
  let high = 1
  for (let i = 0; i < 10; i++) {
    const middle = (low + high) / 2
    const candidate = layout(ctx, product, draft, image, middle, size)
    if (candidate.total <= available) {
      low = middle
      design = candidate
    } else high = middle
  }

  const links: Link[] = []
  const { pad, gap, cardGap, headingHeight } = design
  const remaining = Math.max(0, available - design.total)
  const sectionCount = 1 + Number(!!design.referencesHeight) + Number(!!design.brandHeight)
  const sectionGap = gap + remaining * .2 / sectionCount
  const heroHeight = design.heroHeight + remaining * .36
  let scriptHeight = design.scriptHeight + remaining * .44
  // Keep both columns aligned by distributing their spare height across the cards.
  if (!design.hooks.length && !design.pairs.length) scriptHeight = design.scriptHeight
  const stretch = (heights: number[]) => {
    const used = heights.reduce((sum, height) => sum + height, 0) + Math.max(0, heights.length - 1) * cardGap
    return heights.map(height => height + Math.max(0, scriptHeight - headingHeight - used) / heights.length)
  }
  const hookHeights = stretch(design.hookHeights)
  const pairHeights = stretch(design.pairHeights)

  let y = MARGIN
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT)
  ctx.fillStyle = palette.accent
  ctx.fillRect(MARGIN, y + 2, 4, 27)
  text(ctx, measure(ctx, 'CREATOR BRIEF', 290, 19, 700), MARGIN + 11, y + 1, palette.ink)
  const format = measure(ctx, briefFormat, 185, 10, 600)
  ctx.font = '600 10px ' + FONT
  text(ctx, format, PAGE_WIDTH - MARGIN - ctx.measureText(briefFormat).width, y + 9, palette.ink)
  y += design.headerHeight

  box(ctx, MARGIN, y, WIDTH, heroHeight, palette.tint)
  if (image) {
    box(ctx, MARGIN + pad, y + pad, design.imageWidth, heroHeight - pad * 2, palette.light)
    contain(ctx, image, MARGIN + pad + 6, y + pad + 6, design.imageWidth - 12, heroHeight - pad * 2 - 12)
  }
  const copyX = MARGIN + pad + (image ? design.imageWidth + gap : 0)
  let copyY = y + (heroHeight - design.heroCopyHeight) / 2
  text(ctx, design.title, copyX, copyY, palette.ink)
  copyY += design.title.height + cardGap
  text(ctx, design.description, copyX, copyY)
  copyY += design.description.height
  design.informationRows.forEach(row => {
    copyY += cardGap
    text(ctx, row, copyX, copyY, palette.ink)
    copyY += row.height
  })
  y += heroHeight + sectionGap

  function heading(label: string, x: number, top: number, width: number, icon: 'quote' | 'list' | 'play' | 'check') {
    ctx.strokeStyle = palette.accent
    ctx.lineWidth = 1.4
    ctx.lineJoin = 'round'
    const iy = top + 3
    ctx.beginPath()
    ctx.roundRect(x, iy, 13, 13, 3)
    ctx.stroke()
    ctx.beginPath()
    if (icon === 'quote') {
      ctx.moveTo(x + 5, iy + 4); ctx.lineTo(x + 4, iy + 8); ctx.lineTo(x + 6, iy + 8)
      ctx.moveTo(x + 9, iy + 4); ctx.lineTo(x + 8, iy + 8); ctx.lineTo(x + 10, iy + 8)
    } else if (icon === 'list') {
      for (const offset of [4, 7, 10]) { ctx.moveTo(x + 4, iy + offset); ctx.lineTo(x + 9, iy + offset) }
    } else if (icon === 'play') {
      ctx.moveTo(x + 5, iy + 4); ctx.lineTo(x + 9, iy + 6.5); ctx.lineTo(x + 5, iy + 9); ctx.closePath()
    } else {
      ctx.moveTo(x + 4, iy + 7); ctx.lineTo(x + 6, iy + 9); ctx.lineTo(x + 10, iy + 4)
    }
    ctx.stroke()
    text(ctx, measure(ctx, label, width - 20, 12, 700), x + 20, top, palette.ink)
  }

  heading('Hooks', MARGIN, y, design.hooksWidth, 'quote')
  const pointX = MARGIN + design.hooksWidth + gap
  heading('Selling Points & Talking Points', pointX, y, design.pointsWidth, 'list')
  let hookY = y + headingHeight
  design.hooks.forEach((hook, index) => {
    box(ctx, MARGIN, hookY, design.hooksWidth, hookHeights[index], palette.light)
    text(ctx, measure(ctx, String(index + 1).padStart(2, '0'), 19, 10, 700), MARGIN + pad, hookY + pad, palette.ink)
    text(ctx, hook, MARGIN + pad + 21, hookY + pad)
    hookY += hookHeights[index] + cardGap
  })
  let pointY = y + headingHeight
  design.pairs.forEach((pair, index) => {
    box(ctx, pointX, pointY, design.pointsWidth, pairHeights[index], palette.tint)
    text(ctx, measure(ctx, String(index + 1).padStart(2, '0'), 19, 10, 700), pointX + pad, pointY + pad, palette.ink)
    text(ctx, pair.title, pointX + pad + 21, pointY + pad, palette.ink)
    text(ctx, pair.body, pointX + pad + 21, pointY + pad + pair.title.height + 4)
    pointY += pairHeights[index] + cardGap
  })
  y += scriptHeight

  if (design.referencesHeight) {
    y += sectionGap
    heading(product.referenceUrls.some(url => url.trim()) ? 'Reference Videos' : 'Shooting Suggestions', MARGIN, y, WIDTH, 'play')
    const top = y + headingHeight
    let rowY = top
    design.referenceCards.forEach((card, index) => {
      const row = Math.floor(index / design.referenceColumns)
      const x = MARGIN + (index % design.referenceColumns) * (design.refWidth + gap)
      const height = design.referenceRows[row]
      box(ctx, x, rowY, design.refWidth, height, palette.light)
      if (card.tiktok && logo) contain(ctx, logo, x + pad, rowY + (height - 23) / 2, 23, 23)
      const textX = x + pad + (card.tiktok ? 28 : 0)
      const cardY = rowY + (height - card.title.height - card.detail.height - 3) / 2
      text(ctx, card.title, textX, cardY, palette.ink)
      text(ctx, card.detail, textX, cardY + card.title.height + 3, card.href ? palette.ink : '#25282B')
      if (card.href) links.push({ x, y: rowY, width: design.refWidth, height, url: card.href })
      if (index % design.referenceColumns === design.referenceColumns - 1) rowY += height + cardGap
    })
    y += design.referencesHeight
  }

  if (design.brandHeight) {
    y += sectionGap
    heading('Brand Requirements', MARGIN, y, WIDTH, 'check')
    box(ctx, MARGIN, y + headingHeight, WIDTH, design.brandHeight - headingHeight, palette.tint)
    let fieldY = y + headingHeight + pad
    design.brandRuns.forEach(({ label, run }) => {
      text(ctx, measure(ctx, label, WIDTH - 2 * pad, 10, 700), MARGIN + pad, fieldY, palette.ink)
      text(ctx, run, MARGIN + pad, fieldY + 14)
      fieldY += run.height + 14 + pad
    })
  }

  const pdf = await PDFDocument.create()
  pdf.setTitle(product.name + ' — Creator Brief')
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  const imageData = await pdf.embedPng(canvas.toDataURL('image/png'))
  page.drawImage(imageData, { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT })
  links.forEach(link => {
    const annotation = pdf.context.obj({
      Type: 'Annot', Subtype: 'Link',
      Rect: [link.x, PAGE_HEIGHT - link.y - link.height, link.x + link.width, PAGE_HEIGHT - link.y],
      Border: [0, 0, 0],
      A: { S: 'URI', URI: PDFString.of(new URL(link.url).href) },
    })
    const key = PDFName.of('Annots')
    if (!page.node.has(key)) page.node.set(key, pdf.context.obj([]))
    page.node.Annots()?.push(pdf.context.register(annotation))
  })
  const bytes = await pdf.save()
  return {
    bytes: new Uint8Array(bytes),
    blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    fileName: (product.name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '-').slice(0, 90) || 'Product') + ' - Creator Brief.pdf',
    pageCount: pdf.getPageCount(), width: PAGE_WIDTH, height: PAGE_HEIGHT,
  }
}

export function initiatePdfDownload(url: string, fileName: string) {
  const download = document.createElement('a')
  download.href = url
  download.download = fileName
  document.body.append(download)
  try { download.click() } finally { download.remove() }
}

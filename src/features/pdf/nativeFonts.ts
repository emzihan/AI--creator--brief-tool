import fontkit, { type Font } from '@pdf-lib/fontkit'
import type { PDFDocument, PDFFont } from 'pdf-lib'
import type { FontSpec } from './text'
import { pdfFontAsset, sansFontAsset, PDF_FONT_ASSETS } from '../export/typography'

export class PdfFontError extends Error {
  constructor(message: string) { super(message); this.name = 'PdfFontError' }
}
type Face = { bytes: Uint8Array; font: Font }
const cache = new Map<string, Promise<Face>>()
function load(name: string) {
  let pending = cache.get(name)
  if (!pending) {
    pending = fetch(import.meta.env.BASE_URL + 'fonts/' + name + '.ttf.gz').then(async response => {
      if (!response.ok) throw new PdfFontError('The PDF fonts could not be loaded. Please retry.')
      let buffer = await response.arrayBuffer()
      // Gzip is decoded once, before fontkit sees a normal, aligned TrueType file.
      // WOFF inflates its entire glyph table on every glyph access in this subsetter.
      const header = new Uint8Array(buffer)
      if (header[0] === 31 && header[1] === 139) {
        const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
        buffer = await new Response(stream).arrayBuffer()
      }
      const bytes = new Uint8Array(buffer)
      return { bytes, font: fontkit.create(bytes) }
    })
    cache.set(name, pending)
    void pending.catch(() => cache.delete(name))
  }
  return pending
}
const primaryName = pdfFontAsset
// A Latin sans fallback covers currency symbols absent from the serif face.
const fallbackName = (font: FontSpec) => sansFontAsset(font.weight)
const features = { liga: false, clig: false, kern: false }

/** Same embedded face and advance widths drive wrapping and visible PDF text.
 * Unsupported characters fail recoverably rather than silently painting tofu.
 */
export async function nativeFonts(pdf: PDFDocument, text: { value: string; font: FontSpec }[]) {
  pdf.registerFontkit(fontkit)
  const faces = new Map<string, Face>()
  const embedded = new Map<string, PDFFont>()
  // Fitting profiles repeatedly ask for identical line widths. Keep exact
  // results local to this PDF, bounded so authored text is not retained globally.
  const widths = new Map<string, number>()
  await Promise.all(PDF_FONT_ASSETS.map(async name => faces.set(name, await load(name))))
  for (const [name, face] of faces) embedded.set(name, await pdf.embedFont(face.bytes, { subset: true, features }))
  function runs(value: string, spec: FontSpec) {
    const result: { text: string; name: string; face: Face; pdf: PDFFont }[] = []
    for (const char of value) {
      const code = char.codePointAt(0)!, primary = primaryName(spec), fallback = fallbackName(spec)
      const name = faces.get(primary)!.font.hasGlyphForCodePoint(code) ? primary : fallback
      const face = faces.get(name)
      if (!face?.font.hasGlyphForCodePoint(code)) throw new PdfFontError('This English-only export cannot render “' + char + '” (U+' + code.toString(16).toUpperCase() + '). Please replace this character and retry. Your saved content is unchanged.')
      const last = result.at(-1)
      if (last?.name === name) last.text += char
      else result.push({ text: char, name, face, pdf: embedded.get(name)! })
    }
    return result
  }
  function measure(value: string, spec: FontSpec) {
    const key = JSON.stringify([spec.family, spec.weight, spec.size, value])
    const cached = widths.get(key)
    if (cached !== undefined) return cached
    const width = runs(value, spec).reduce((sum, run) => sum + run.pdf.widthOfTextAtSize(run.text, spec.size), 0)
    if (widths.size >= 4096) widths.delete(widths.keys().next().value!)
    widths.set(key, width)
    return width
  }
  function ink(value: string, spec: FontSpec) {
    let ascent = 0, descent = 0
    for (const run of runs(value, spec)) for (const glyph of run.face.font.layout(run.text, features).glyphs) {
      ascent = Math.max(ascent, glyph.bbox.maxY / run.face.font.unitsPerEm * spec.size)
      descent = Math.max(descent, -glyph.bbox.minY / run.face.font.unitsPerEm * spec.size)
    }
    return { ascent, descent }
  }
  for (const item of text) runs(item.value.replace(/[\r\n]/g, ''), item.font)
  return { runs, measure, ink }
}

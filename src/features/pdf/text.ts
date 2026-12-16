export const PDF_FONTS = { sans: '"Inter Variable", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif', serif: 'Georgia, "Noto Serif CJK SC", "Songti SC", SimSun, serif' }
export interface FontSpec { family: 'sans' | 'serif'; size: number; weight: 400 | 700 }
export type MeasureText = (text: string, font: FontSpec) => number
export interface TextRun { lines: string[]; font: FontSpec; lineHeight: number; height: number }
export const cssFont = (font: FontSpec) => `${font.weight} ${font.size}px ${PDF_FONTS[font.family]}`
export function wrapText(measure: MeasureText, value: string, width: number, font: FontSpec, leading = 1.34): TextRun {
  const lines: string[] = []
  const words = new Intl.Segmenter(undefined, { granularity: 'word' }), graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  for (const paragraph of value.split(/\r\n?|\n/)) {
    let line = ''
    const tokens: string[] = []
    let joinHyphen = false
    for (const { segment } of words.segment(paragraph)) {
      if (segment === '#') { tokens.push(segment); joinHyphen = true; continue }
      if (segment === '-' && tokens.length) { tokens[tokens.length - 1] += segment; joinHyphen = true; continue }
      if (joinHyphen) { tokens[tokens.length - 1] += segment; joinHyphen = false; continue }
      if (tokens.length && /^[,.!?;:%，。！？；：、）】》]/u.test(segment)) tokens[tokens.length - 1] += segment
      else tokens.push(segment)
    }
    for (const token of tokens) {
      if (measure(line + token, font) <= width) { line += token; continue }
      if (line.trim()) lines.push(line.trimEnd())
      line = token.trimStart()
      if (measure(line, font) <= width) continue
      const long = line; line = ''
      for (const { segment } of graphemes.segment(long)) {
        if (line && measure(line + segment, font) > width) { lines.push(line); line = '' }
        line += segment
      }
    }
    lines.push(line.trimEnd())
  }
  return { lines, font, lineHeight: font.size * leading, height: lines.length * font.size * leading }
}

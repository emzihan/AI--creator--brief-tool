import { wrapText, type FontSpec, type MeasureText } from './text.ts'

interface Tip { title: string; description: string; url?: string }
/** Measurements are shared by PDF and the editable PPTX adapter. Font size never
 * changes to fit a column: widen the cards instead when wrapping hurts reading. */
export function measureShootingTips(measure: MeasureText, tips: Tip[], width: number, font: FontSpec) {
  const gap = 8, pad = 10
  const detailFont: FontSpec = { ...font, weight: 400 }
  function card(ref: Tip, cardWidth: number) {
    const available = cardWidth - pad * 2
    const label = ref.url && measure(ref.title, font) > available - 34 ? ref.title.replace(/^Reference Video /, 'Video ') : ref.title
    const title = ref.url ? wrapText(measure, label, available - 34, font) : undefined
    const detail = ref.description.trim() ? wrapText(measure, ref.description, available, detailFont) : undefined
    const headerHeight = title ? Math.max(32, title.height + 12) : 0
    return { ref, width: cardWidth, title, detail, headerHeight, height: headerHeight + (detail ? detail.height + (title ? 4 : pad) + pad : 0) }
  }
  function readable(columns: number) {
    if (columns === 1) return true
    const cardWidth = (width - gap * (columns - 1)) / columns
    return tips.every(ref => {
      const narrow = card(ref, cardWidth), wide = card(ref, width)
      if (narrow.title && narrow.title.lines.length > 1) return false
      if (!narrow.detail || !wide.detail) return true
      // Test rendered line lengths and growth, not source character counts.
      const longestLine = Math.max(...narrow.detail.lines.map(line => measure(line, detailFont)))
      return longestLine <= cardWidth - pad * 2 + .01
        && !(narrow.detail.lines.length > 6 && narrow.detail.height > wide.detail.height * 1.8)
    })
  }
  let columns = tips.length === 3 ? 3 : tips.length > 1 ? 2 : 1
  while (!readable(columns)) columns--
  const rows = []
  for (let index = 0; index < tips.length; index += columns) {
    const count = Math.min(columns, tips.length - index)
    const cardWidth = (width - gap * (count - 1)) / count
    const cards = tips.slice(index, index + count).map(ref => card(ref, cardWidth))
    rows.push({ cards, height: Math.max(...cards.map(card => card.height)) })
  }
  return { rows, gap, pad, columns }
}

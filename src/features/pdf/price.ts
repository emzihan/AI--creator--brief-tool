/** Display-only: unknown currencies/locale conventions are deliberately left alone. */
export function formatPdfPrice(value: string): string {
  const price = value.trim()
  const number = '(?:(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|\\.\\d+)'
  if (new RegExp('^' + number + '$').test(price)) return '$' + price
  const range = price.match(new RegExp('^(' + number + ')(\\s*(?:[-–—]|to)\\s*)(' + number + ')$', 'i'))
  return range ? '$' + range[1] + range[2] + '$' + range[3] : price
}

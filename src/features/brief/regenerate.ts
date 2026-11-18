import type { DraftItem, ProductInput, SellingPointPair } from './model'

export type ItemVersion = { title?: string; text: string }

export async function regenerateItem(product: ProductInput, item: DraftItem | SellingPointPair): Promise<ItemVersion> {
  const current = 'text' in item ? item.text : item.talkingPoint
  if (!current.trim() || !product.name.trim()) throw new Error('Save valid content before regenerating.')
  const details = [...product.keywords.split(/[,，·;；\n]/), ...product.description.split(/[.!?。！？\n]/)]
    .map(value => value.trim()).filter(Boolean)
  const context = (current + ('sellingPoint' in item ? ' ' + item.sellingPoint : '')).toLocaleLowerCase()
  const detail = details.find(value => context.includes(value.toLocaleLowerCase()))
    ?? details[0] ?? product.name.trim()
  const hash = Array.from(current).reduce((sum, character) => (sum * 31 + character.codePointAt(0)!) >>> 0, 0)
  if ('text' in item) {
    const candidates = [
      'What catches your eye about ' + product.name.trim() + '? Take a closer look: ' + detail,
      'Start with this detail of ' + product.name.trim() + ': ' + detail,
      'A closer look at ' + product.name.trim() + ', beginning with ' + detail,
    ]
    return { text: candidates.find((value, index) => index === hash % candidates.length && value !== current)
      ?? candidates.find(value => value !== current)! }
  }
  const title = item.sellingPoint.trim()
  const candidates = [
    'For ' + product.name.trim() + ', show "' + title + '" through a close-up. Use this supplied detail as your guide: ' + detail,
    'Demonstrate "' + title + '" in context, then recap the detail: ' + detail,
    'Open with "' + title + '" and show the viewer this detail from the product information: ' + detail,
  ]
  return { title, text: candidates.find((value, index) => index === hash % candidates.length && value !== current)
    ?? candidates.find(value => value !== current)! }
}

import type { BriefDraft, ProductInput, ShootingTip, VideoReference } from './model.ts'
import { referenceError } from './validation.ts'

export const blankShootingTip = (): ShootingTip => ({ id: crypto.randomUUID(), url: '', instruction: '' })
export const nonemptyTips = (cards: readonly ShootingTip[]) => cards.filter(card => card.url.trim() || card.instruction.trim()).map(card => ({ ...card }))
/** Only URLs migrate from historical references. Generated descriptions are never
 * promoted into user-authored instructions. An explicit empty new list stays empty. */
export function shootingTipCards(product: ProductInput, draft?: BriefDraft | null): ShootingTip[] {
  if (product.shootingTips !== undefined) return nonemptyTips(product.shootingTips)
  const cards = product.referenceUrls.flatMap((url, index) => url.trim() ? [{ id: 'legacy-video-' + index, url, instruction: '' }] : [])
  for (const [index, ref] of (draft?.suggestions ?? []).entries()) {
    if (ref.url?.trim() && !cards.some(card => card.url.trim() === ref.url!.trim())) cards.push({ id: 'legacy-draft-video-' + index, url: ref.url, instruction: '' })
  }
  return cards
}
export function withShootingTips(product: ProductInput, cards: readonly ShootingTip[]): ProductInput {
  const shootingTips = nonemptyTips(cards)
  return { ...product, shootingTips, referenceUrls: shootingTips.filter(card => card.url.trim()).map(card => card.url) }
}
export function shootingReferences(product: ProductInput, draft?: BriefDraft | null): VideoReference[] {
  return shootingTipCards(product, draft).map((card, index) => ({ id: card.id, title: card.url.trim() ? 'Reference Video ' + String(index + 1).padStart(2, '0') : '', description: card.instruction, ...(card.url.trim() ? { url: card.url.trim() } : {}) }))
}
export function checkedShootingReferences(product: ProductInput, draft?: BriefDraft | null) {
  const references = shootingReferences(product, draft)
  if (references.some(ref => ref.url && referenceError(ref.url))) {
    const error = new Error('A Shooting Tip has an invalid Reference Video URL. Edit Shooting Tips to correct or remove it. Your saved content is unchanged.')
    error.name = 'ShootingTipValidationError'; throw error
  }
  return references
}
export function validShootingTips(value: unknown): value is ShootingTip[] {
  if (!Array.isArray(value)) return false
  const ids = new Set<string>()
  return value.every(card => {
    if (!card || typeof card !== 'object' || Array.isArray(card) || typeof card.id !== 'string' || !card.id.trim() || ids.has(card.id) || typeof card.url !== 'string' || typeof card.instruction !== 'string') return false
    ids.add(card.id); return true
  })
}

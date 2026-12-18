export interface BriefDesign {
  version: 1
  mode: 'auto' | 'manual'
  colors: string[]
  softness: number
  /** Image owning the automatic snapshot; manual colors deliberately survive image changes. */
  imageId: string | null
}
export const NEUTRAL_COLORS = ['#526069']
export const defaultDesign = (): BriefDesign => ({ version: 1, mode: 'auto', colors: [...NEUTRAL_COLORS], softness: 65, imageId: null })
export function normalizeHex(value: string): string | undefined {
  const hex = value.trim().replace(/^#/, '')
  if (/^[\da-f]{3}$/i.test(hex)) return '#' + [...hex].map(char => char + char).join('').toUpperCase()
  if (/^[\da-f]{6}$/i.test(hex)) return '#' + hex.toUpperCase()
}
export function validDesign(value: unknown): value is BriefDesign {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const item = value as Record<string, unknown>
  return item.version === 1 && ['auto', 'manual'].includes(item.mode as string)
    && Array.isArray(item.colors) && item.colors.length >= 1 && item.colors.length <= 3
    && item.colors.every(color => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color))
    && Number.isInteger(item.softness) && Number(item.softness) >= 40 && Number(item.softness) <= 90 && Number(item.softness) % 5 === 0
    && (item.imageId === null || (typeof item.imageId === 'string' && item.imageId.trim().length > 0))
}
/** Derived auto colors/image ownership are saved without counting as a user edit. */
export function semanticDesign(design?: BriefDesign) {
  return { mode: design?.mode ?? 'auto', softness: design?.softness ?? 65,
    ...(design?.mode === 'manual' ? { colors: design.colors.map(color => normalizeHex(color)!) } : {}) }
}

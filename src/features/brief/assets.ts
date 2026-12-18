import type { CurrentBrief, ImageReference } from './model.ts'
export const logoTypes = ['image/png', 'image/jpeg', 'image/webp']
export function validLogoReference(value: unknown): value is ImageReference {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && !!item.id.trim() && typeof item.name === 'string' && !!item.name.trim()
    && typeof item.type === 'string' && logoTypes.includes(item.type)
}
export function imageAssetIds(brief: CurrentBrief): string[] {
  return [...new Set([brief.product.image?.id, brief.logo?.id].filter((id): id is string => !!id))]
}

import type { BriefDesign } from './design.ts'

export const briefFormat = 'TikTok · 15–30 seconds'

export interface ImageReference {
  id: string
  name: string
  type: string
}

export interface ProductInput {
  brandName: string
  name: string
  description: string
  image: ImageReference | null
  price: string
  color: string
  size: string
  // Retained verbatim for drafts created with the combined field.
  variants: string
  keywords: string
  /** Deprecated legacy data only; retained verbatim and never displayed or used. */
  mustMention?: string
  hashtags: string
  referenceUrls: string[]
}

export interface DraftItem {
  id: string
  text: string
}

export interface SellingPointPair {
  id: string
  sellingPoint: string
  talkingPoint: string
}

export interface VideoReference {
  id: string
  title: string
  description: string
  url?: string
  inputIndex?: number
}

export interface BriefDraft {
  hooks: DraftItem[]
  talkingPoints: SellingPointPair[]
  suggestions: VideoReference[]
  source: string
}

export type ItemGroup = 'hooks' | 'talkingPoints'
export type BriefScreen = 'landing' | 'input' | 'editor' | 'preview'

export interface CurrentBrief {
  version: 3
  product: ProductInput
  draft: BriefDraft | null
  design?: BriefDesign
  logo?: ImageReference | null
}

export const initialBrief: CurrentBrief = {
  version: 3,
  draft: null,
  product: {
    brandName: '', name: '', description: '', image: null, price: '', color: '', size: '', variants: '',
    keywords: '', hashtags: '', referenceUrls: ['', ''],
  },
}

export function creativeReferences(product: ProductInput, draft: BriefDraft) {
  const supplied = product.referenceUrls.flatMap((value, index): VideoReference[] => {
    const url = value.trim()
    return url ? [{ id: 'video-' + index, title: 'Reference Video ' + String(index + 1).padStart(2, '0'), description: '', url, inputIndex: index }] : []
  })
  return supplied.length ? supplied : draft.suggestions
}

export function productDetails(product: ProductInput) {
  return [
    product.price.trim() && 'Price: ' + product.price,
    product.color.trim() && 'Color: ' + product.color,
    product.size.trim() && 'Size: ' + product.size,
    product.variants.trim() && 'Colors/Sizes (legacy): ' + product.variants,
  ].filter(Boolean).join(' · ')
}

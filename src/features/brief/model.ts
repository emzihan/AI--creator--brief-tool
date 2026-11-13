export const briefFormat = 'TikTok · 15–30 seconds'

export interface ImageReference {
  id: string
  name: string
  type: string
}

export interface ProductInput {
  name: string
  description: string
  image: ImageReference | null
  variants: string
  keywords: string
  mustMention: string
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
  version: 2
  product: ProductInput
  draft: BriefDraft | null
}

export const initialBrief: CurrentBrief = {
  version: 2,
  draft: null,
  product: {
    name: '', description: '', image: null, variants: '',
    keywords: '', mustMention: '', hashtags: '', referenceUrls: ['', ''],
  },
}

export function creativeReferences(product: ProductInput, draft: BriefDraft) {
  const supplied = product.referenceUrls.flatMap((value, index): VideoReference[] => {
    const url = value.trim()
    return url ? [{ id: 'video-' + index, title: 'Reference Video ' + String(index + 1).padStart(2, '0'), description: '', url, inputIndex: index }] : []
  })
  return supplied.length ? supplied : draft.suggestions
}

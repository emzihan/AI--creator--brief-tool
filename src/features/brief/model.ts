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
}

export interface DraftItem {
  id: string
  text: string
}

export interface VideoReference {
  id: string
  title: string
  description: string
  url: string
}

export interface BriefDraft {
  hooks: DraftItem[]
  talkingPoints: DraftItem[]
  references: VideoReference[]
}

export type ItemGroup = 'hooks' | 'talkingPoints'

// The current brief is JSON-serializable. Image bytes live separately by image ID.
export interface CurrentBrief {
  version: 1
  product: ProductInput
  draft: BriefDraft | null
}

export const initialBrief: CurrentBrief = {
  version: 1,
  draft: null,
  product: {
    name: 'Everyday Insulated Bottle',
    description: 'A reusable 750 ml stainless-steel bottle for commutes, workouts, and everyday carry. Double-wall insulation keeps drinks cold for up to 24 hours. A leakproof lid and slim shape make it easy to carry in a bag.',
    image: null,
    variants: 'Charcoal, Chalk · 750 ml',
    keywords: '24-hour cold retention · Leakproof lid · Reusable stainless steel',
    mustMention: '750 ml capacity; keeps drinks cold for up to 24 hours.',
    hashtags: '#EverydayBottle #StayHydrated #Reusable',
  },
}

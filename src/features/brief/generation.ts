import type { BriefDraft, ProductInput } from './model'
import type { BriefResponse } from '../../../shared/aiContracts.ts'
export { generationSource } from '../../../shared/aiContracts.ts'

// Only AI-authored hooks/pairs are assembled here. Shooting Tips remain user-owned product input.
export function assembleBrief(_product: ProductInput, response: BriefResponse, source: string): BriefDraft {
  return {
    source,
    hooks: response.hooks.map((item, index) => ({ id: 'hook-' + (index + 1), text: item.text })),
    talkingPoints: response.talkingPoints.map((item, index) => ({ id: 'point-' + (index + 1), ...item })),
    suggestions: [],
  }
}

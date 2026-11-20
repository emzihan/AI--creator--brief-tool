import type { BriefDraft, ProductInput } from './model'
import type { BriefResponse } from '../../../shared/aiContracts.ts'
export { generationSource } from '../../../shared/aiContracts.ts'

// IDs and shooting suggestions remain application-controlled for existing saved drafts and references.
export function assembleBrief(product: ProductInput, response: BriefResponse, source: string): BriefDraft {
  return {
    source,
    hooks: response.hooks.map((item, index) => ({ id: 'hook-' + (index + 1), text: item.text })),
    talkingPoints: response.talkingPoints.map((item, index) => ({ id: 'point-' + (index + 1), ...item })),
    suggestions: [
      { id: 'walkthrough', title: 'Mock Product Walkthrough', description: 'Open with a close-up of ' + product.name.trim() + ', then show one detail from the description.' },
      { id: 'use-case', title: 'Mock In-Use Demonstration', description: 'Show ' + product.name.trim() + ' in a setting that fits its intended use, then recap what the viewer saw.' },
    ],
  }
}

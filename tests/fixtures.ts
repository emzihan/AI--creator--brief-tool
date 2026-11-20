import type { ProductContext, RegenerateRequest } from '../shared/aiContracts.ts'
import { mockService } from '../server/mockService.ts'

export const product: ProductContext = {
  name: 'Studio Lamp', description: 'A compact desk lamp with a metal shade and a simple switch for reading.',
  keywords: 'Metal shade, Compact size, Simple switch', price: '', color: 'Blue', size: '', variants: '', mustMention: 'Show the switch',
}
export async function regenerationRequest(type: 'hook' | 'pair' = 'hook'): Promise<RegenerateRequest> {
  const draft = await mockService.generate({ product })
  const saved = {
    hooks: draft.hooks.map((item, index) => ({ id: 'hook-' + index, ...item })),
    talkingPoints: draft.talkingPoints.map((item, index) => ({ id: 'pair-' + index, ...item })),
  }
  return type === 'hook'
    ? { product, saved, type, itemId: saved.hooks[0].id, current: { text: saved.hooks[0].text } }
    : { product, saved, type, itemId: saved.talkingPoints[0].id, current: {
      sellingPoint: saved.talkingPoints[0].sellingPoint, talkingPoint: saved.talkingPoints[0].talkingPoint,
    } }
}

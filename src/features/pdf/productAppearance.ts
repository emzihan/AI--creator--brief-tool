import { prepareProductImage, type PreparedProductImage } from './productImage'
import { extractProductColors, neutralPalette, type AutoPalette } from './palette'
export interface ProductAppearance { image?: PreparedProductImage; auto: AutoPalette }
const cache = new Map<string, Promise<ProductAppearance>>()
/** Small URL-scoped cache: picker/slider updates reuse decoded imagery and extraction. */
export function getProductAppearance(imageUrl?: string): Promise<ProductAppearance> {
  const key = imageUrl ?? ''
  const previous = cache.get(key)
  if (previous) return previous
  const pending = (async () => {
    const image = await prepareProductImage(imageUrl)
    if (!image) return { auto: neutralPalette() }
    try {
      const canvas = document.createElement('canvas'); canvas.width = 96; canvas.height = 96
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return { image, auto: neutralPalette() }
      ctx.drawImage(image.source, image.crop.x, image.crop.y, image.crop.width, image.crop.height, 0, 0, 96, 96)
      return { image, auto: extractProductColors(ctx.getImageData(0, 0, 96, 96).data, 96, 96) }
    } catch { return { image, auto: neutralPalette() } }
  })()
  cache.set(key, pending)
  if (cache.size > 2) cache.delete(cache.keys().next().value!)
  void pending.catch(() => { if (cache.get(key) === pending) cache.delete(key) })
  return pending
}

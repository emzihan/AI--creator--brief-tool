export interface Bounds { x: number; y: number; width: number; height: number }
export interface ImageGeometry { width: number; height: number; transparent: boolean; crop: Bounds }
export interface PreparedProductImage extends ImageGeometry { source: HTMLImageElement }
export function analyzeAlpha(pixels: ArrayLike<number>, width: number, height: number): { transparent: boolean; crop: Bounds } {
  let left = width, top = height, right = -1, bottom = -1, clear = 0
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const alpha = pixels[(y * width + x) * 4 + 3]
    if (alpha < 16) clear++
    if (alpha > 0) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y) }
  }
  if (right < 0) throw new Error('The uploaded image has no visible pixels. Choose another product image.')
  const transparent = clear / (width * height) >= .02
  if (!transparent) return { transparent, crop: { x: 0, y: 0, width, height } }
  left = Math.max(0, left - 2); top = Math.max(0, top - 2); right = Math.min(width - 1, right + 2); bottom = Math.min(height - 1, bottom + 2)
  return { transparent, crop: { x: left, y: top, width: right - left + 1, height: bottom - top + 1 } }
}
// Alpha-only, non-destructive preparation. Future background removal can return this same interface.
export async function prepareProductImage(url?: string): Promise<PreparedProductImage | undefined> {
  if (!url) return
  const source = new Image(); source.src = url; await source.decode()
  const large = source.naturalWidth * source.naturalHeight > 8_000_000
  const scale = large ? Math.min(1, 1024 / Math.max(source.naturalWidth, source.naturalHeight)) : 1
  const probe = document.createElement('canvas'); probe.width = Math.max(1, Math.round(source.naturalWidth * scale)); probe.height = Math.max(1, Math.round(source.naturalHeight * scale))
  const ctx = probe.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Product image preparation is unavailable.')
  ctx.drawImage(source, 0, 0, probe.width, probe.height)
  const analysis = analyzeAlpha(ctx.getImageData(0, 0, probe.width, probe.height).data, probe.width, probe.height)
  const xScale = source.naturalWidth / probe.width, yScale = source.naturalHeight / probe.height
  const crop = large ? { x: 0, y: 0, width: source.naturalWidth, height: source.naturalHeight } : { x: analysis.crop.x * xScale, y: analysis.crop.y * yScale, width: analysis.crop.width * xScale, height: analysis.crop.height * yScale }
  return { source, width: crop.width, height: crop.height, crop, transparent: analysis.transparent }
}
export function containedImage(image: ImageGeometry, box: Bounds): Bounds {
  const scale = Math.min(box.width / image.width, box.height / image.height)
  const width = image.width * scale, height = image.height * scale
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height }
}

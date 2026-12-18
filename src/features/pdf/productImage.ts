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
// Alpha-only layout preparation: never alters the original stored image or deletes opaque pixels.
export async function prepareProductImage(url?: string): Promise<PreparedProductImage | undefined> {
  if (!url) return
  const source = new Image(); source.src = url; await source.decode()
  // Inspect every alpha pixel; bounded tiles avoid a second full-size canvas for
  // large uploads while still protecting isolated/anti-aliased visible pixels.
  const width = source.naturalWidth, height = source.naturalHeight
  const tile = width * height > 8_000_000 ? 1024 : Math.max(width, height)
  const probe = document.createElement('canvas'); probe.width = Math.min(width, tile); probe.height = Math.min(height, tile)
  const ctx = probe.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Product image preparation is unavailable.')
  let left = width, top = height, right = -1, bottom = -1, clear = 0
  for (let row = 0; row < height; row += tile) for (let col = 0; col < width; col += tile) {
    const w = Math.min(tile, width - col), h = Math.min(tile, height - row)
    ctx.clearRect(0, 0, probe.width, probe.height)
    ctx.drawImage(source, col, row, w, h, 0, 0, w, h)
    const pixels = ctx.getImageData(0, 0, w, h).data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const alpha = pixels[(y * w + x) * 4 + 3]
      if (alpha < 16) clear++
      if (alpha > 0) { left = Math.min(left, col + x); right = Math.max(right, col + x); top = Math.min(top, row + y); bottom = Math.max(bottom, row + y) }
    }
  }
  if (right < 0) throw new Error('The uploaded image has no visible pixels. Choose another product image.')
  const transparent = clear / (width * height) >= .02
  const x = Math.max(0, left - 2), y = Math.max(0, top - 2)
  const crop = transparent ? { x, y, width: Math.min(width - 1, right + 2) - x + 1, height: Math.min(height - 1, bottom + 2) - y + 1 } : { x: 0, y: 0, width, height }
  return { source, width: crop.width, height: crop.height, crop, transparent }
}
export function containedImage(image: ImageGeometry, box: Bounds): Bounds {
  const scale = Math.min(box.width / image.width, box.height / image.height)
  const width = image.width * scale, height = image.height * scale
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height }
}

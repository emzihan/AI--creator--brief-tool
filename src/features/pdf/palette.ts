export type RGB = [number, number, number]
export interface ProductPalette { primary: string; secondary: string; surface: string; secondarySurface: string; referenceSurface: string; foreground: string; headingForeground: string; gradient: string[]; fallback: boolean }
const mix = (rgb: RGB, target: RGB, amount: number): RGB => rgb.map((value, i) => Math.round(value * (1 - amount) + target[i] * amount)) as RGB
export const colorHex = (rgb: RGB) => '#' + rgb.map(value => value.toString(16).padStart(2, '0')).join('')
const luminance = (rgb: RGB) => rgb.map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0)
export function contrast(a: RGB, b: RGB) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
export function extractProductPalette(pixels: ArrayLike<number>): ProductPalette {
  const buckets = new Map<string, { score: number; count: number; rgb: RGB }>()
  let visible = 0
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue
    visible++
    const rgb: RGB = [pixels[i], pixels[i + 1], pixels[i + 2]]
    const range = Math.max(...rgb) - Math.min(...rgb)
    if (Math.min(...rgb) > 224 || range < 24) continue
    const key = rgb.map(value => Math.floor(value / 32)).join(',')
    const bucket = buckets.get(key) ?? { score: 0, count: 0, rgb: [0, 0, 0] }
    const weight = .35 + range / 255
    bucket.score += weight; bucket.count++
    rgb.forEach((value, index) => { bucket.rgb[index] += value * weight })
    buckets.set(key, bucket)
  }
  const ranked = [...buckets.values()].filter(bucket => bucket.count >= Math.max(2, visible * .005)).sort((a, b) => b.score - a.score || a.rgb.join(',').localeCompare(b.rgb.join(',')))
  const average = (bucket: typeof ranked[number]) => bucket.rgb.map(value => Math.round(value / bucket.score)) as RGB
  const first: RGB = ranked.length ? average(ranked[0]) : [82, 96, 105]
  const secondBucket = ranked.find(bucket => average(bucket).reduce((sum, value, i) => sum + (value - first[i]) ** 2, 0) > 65 ** 2)
  const second = secondBucket ? average(secondBucket) : mix(first, [151, 157, 166], .42)
  const surface = mix(first, [255, 255, 255], .89), secondarySurface = mix(second, [255, 255, 255], .87), referenceSurface = mix(second, [255, 255, 255], .73)
  let primary = first
  for (let i = 0; i < 24 && Math.min(contrast(primary, [255, 255, 255]), contrast(primary, surface), contrast(primary, secondarySurface), contrast(primary, referenceSurface), contrast(primary, [245, 245, 245])) < 4.5; i++) primary = mix(primary, [0, 0, 0], .08)
  return { primary: colorHex(primary), secondary: colorHex(second), surface: colorHex(surface), secondarySurface: colorHex(secondarySurface), referenceSurface: colorHex(referenceSurface), foreground: '#1D252D', headingForeground: '#FFFFFF',
    gradient: [colorHex(surface), '#F5F5F5', colorHex(secondarySurface)], fallback: ranked.length === 0 }
}

import { NEUTRAL_COLORS, normalizeHex } from '../brief/design.ts'
export type RGB = [number, number, number]
export interface AutoPalette { colors: string[]; fallback: boolean }
export interface ProductPalette { primary: string; emphasis: string; secondary: string; surface: string; secondarySurface: string; referenceSurface: string; foreground: string; headingForeground: string; gradient: string[]; pointGradient: string[]; productColors: string[]; fallback: boolean }
const mix = (rgb: RGB, target: RGB, amount: number): RGB => rgb.map((value, i) => Math.round(value * (1 - amount) + target[i] * amount)) as RGB
export const colorHex = (rgb: RGB) => '#' + rgb.map(value => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')).join('').toUpperCase()
const rgbOf = (hex: string): RGB => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB
const linear = (value: number) => { const c = value / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }
export const luminance = (rgb: RGB) => rgb.map(linear).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0)
export function contrast(a: RGB, b: RGB) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
const lab = (rgb: RGB) => {
  const [r, g, b] = rgb.map(linear)
  const f = (n: number) => n > .008856 ? Math.cbrt(n) : 7.787 * n + 16 / 116
  const x = f((r * .4124 + g * .3576 + b * .1805) / .95047), y = f(r * .2126 + g * .7152 + b * .0722), z = f((r * .0193 + g * .1192 + b * .9505) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
const distance = (a: RGB, b: RGB) => { const x = lab(a), y = lab(b); return Math.hypot(...x.map((v, i) => v - y[i])) }
export const neutralPalette = (): AutoPalette => ({ colors: [...NEUTRAL_COLORS], fallback: true })
/** Deterministic, alpha-aware perceptual clustering. Border suppression is a heuristic, not segmentation. */
export function extractProductColors(pixels: ArrayLike<number>, width?: number, height?: number): AutoPalette {
  const spatial = !!width && !!height && width * height * 4 === pixels.length
  const borders = new Map<string, { rgb: RGB; count: number }>(); let borderCount = 0
  if (spatial) for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 32) continue
    const x = i / 4 % width!, y = Math.floor(i / 4 / width!)
    if (x > width! * .08 && x < width! * .92 && y > height! * .08 && y < height! * .92) continue
    const rgb: RGB = [pixels[i], pixels[i + 1], pixels[i + 2]], key = rgb.map(v => Math.floor(v / 24)).join(',')
    const bucket = borders.get(key) ?? { rgb: [0, 0, 0], count: 0 }
    bucket.count++; rgb.forEach((v, j) => { bucket.rgb[j] += v }); borders.set(key, bucket); borderCount++
  }
  const edge = [...borders.values()].sort((a, b) => b.count - a.count)[0]
  const background = edge && edge.count / borderCount > .45 ? edge.rgb.map(v => v / edge.count) as RGB : undefined
  let different = 0, visible = 0
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] >= 32) {
    visible++; if (background && distance([pixels[i], pixels[i + 1], pixels[i + 2]], background) > 18) different++
  }
  const hasTransparency = visible * 4 < pixels.length * .98
  const suppressBackground = !hasTransparency && !!background && different >= Math.max(4, visible * .025)
  const buckets = new Map<string, { rgb: RGB; score: number }>()
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 32) continue
    const rgb: RGB = [pixels[i], pixels[i + 1], pixels[i + 2]]
    let weight = pixels[i + 3] / 255
    if (spatial) {
      const x = (i / 4 % width! + .5) / width! * 2 - 1, y = (Math.floor(i / 4 / width!) + .5) / height! * 2 - 1
      weight *= .3 + .7 * Math.max(0, 1 - (x * x + y * y) / 2)
    }
    if (suppressBackground && distance(rgb, background!) < 18) weight *= .025
    else if (Math.min(...rgb) > 244 && !suppressBackground && !hasTransparency) weight *= .08
    const key = rgb.map(v => Math.floor(v / 24)).join(',')
    const bucket = buckets.get(key) ?? { rgb: [0, 0, 0], score: 0 }
    bucket.score += weight; rgb.forEach((v, j) => { bucket.rgb[j] += v * weight }); buckets.set(key, bucket)
  }
  if (!visible) return neutralPalette()
  const groups: { rgb: RGB; score: number }[] = []
  for (const bucket of [...buckets.values()].sort((a, b) => b.score - a.score)) {
    const rgb = bucket.rgb.map(v => v / bucket.score) as RGB
    const match = groups.find(group => distance(group.rgb, rgb) < 18)
    if (match) { match.rgb = match.rgb.map((v, j) => (v * match.score + rgb[j] * bucket.score) / (match.score + bucket.score)) as RGB; match.score += bucket.score }
    else groups.push({ rgb, score: bucket.score })
  }
  const total = groups.reduce((sum, group) => sum + group.score, 0)
  const selected: RGB[] = []
  for (const group of groups.sort((a, b) => b.score - a.score || colorHex(a.rgb).localeCompare(colorHex(b.rgb)))) {
    if (group.score < Math.max(total * .08, .5)) continue
    if (selected.every(rgb => distance(rgb, group.rgb) >= 22)) selected.push(group.rgb)
    if (selected.length === 3) break
  }
  return selected.length ? { colors: selected.map(colorHex), fallback: false } : neutralPalette()
}
/** Foreground ink is derived independently of softness; only background stops mix with white. */
export function createProductPalette(colors: readonly string[], softness = 65, fallback = false): ProductPalette {
  const chosen = colors.map(c => normalizeHex(c)).filter((c): c is string => !!c).slice(0, 3)
  if (!chosen.length) return createProductPalette(NEUTRAL_COLORS, softness, true)
  const observed = chosen.map(rgbOf), first = observed[0]
  let primary = first
  for (let i = 0; i < 40 && contrast(primary, [255, 255, 255]) < 7; i++) primary = mix(primary, [0, 0, 0], .08)
  let emphasis = first
  for (let i = 0; i < 40 && contrast(emphasis, [255, 255, 255]) < 14; i++) emphasis = mix(emphasis, [0, 0, 0], .08)
  const ink: RGB = [29, 37, 45]
  const background = (rgb: RGB, white: number) => {
    let low = 0, high = 1
    for (let i = 0; i < 16; i++) {
      const middle = (low + high) / 2, value = mix(rgb, [255, 255, 255], middle)
      if (Math.min(contrast(emphasis, value), contrast(ink, value)) >= 4.5) high = middle
      else low = middle
    }
    // A fixed minimum-white floor preserves monotonic softness across slider steps.
    return colorHex(mix(rgb, [255, 255, 255], Math.max(white, high)))
  }
  const white = Math.max(.4, Math.min(.9, softness / 100))
  const stops = observed.map(rgb => background(rgb, white))
  const surface = stops[0], secondarySurface = stops[1] ?? background(first, Math.min(.98, white + .1))
  const accent = stops[2] ?? secondarySurface
  const gradient = observed.length === 1 ? [surface, secondarySurface] : observed.length === 2 ? [surface, secondarySurface] : [surface, secondarySurface, accent]
  return { primary: colorHex(primary), emphasis: colorHex(emphasis), secondary: chosen[1] ?? chosen[0], surface, secondarySurface,
    referenceSurface: background(observed[1] ?? first, Math.max(.4, white - .08)), foreground: colorHex(ink), headingForeground: '#FFFFFF',
    gradient, pointGradient: [...gradient].reverse(), productColors: chosen, fallback }
}
export function extractProductPalette(pixels: ArrayLike<number>): ProductPalette {
  const auto = extractProductColors(pixels)
  return createProductPalette(auto.colors, 65, auto.fallback)
}

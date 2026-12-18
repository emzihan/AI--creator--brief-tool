import type { PreparedProductImage } from './productImage'
import { logoTypes } from '../brief/assets'

/** Decode for display only. The original logo canvas, colors and aspect ratio are retained. */
export async function prepareLogoImage(url?: string): Promise<PreparedProductImage | undefined> {
  if (!url) return
  const source = new Image(); source.src = url; await source.decode()
  const width = source.naturalWidth, height = source.naturalHeight
  if (!width || !height) throw new Error('The brand logo could not be opened.')
  return { source, width, height, crop: { x: 0, y: 0, width, height }, transparent: false }
}
export async function validateLogoFile(file: File) {
  if (!logoTypes.includes(file.type)) throw new Error('Choose a PNG, JPG or WebP logo.')
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => header[i] === value)
  const jpg = header[0] === 255 && header[1] === 216 && header[2] === 255
  const webp = String.fromCharCode(...header.slice(0, 4)) === 'RIFF' && String.fromCharCode(...header.slice(8, 12)) === 'WEBP'
  if (!(file.type === 'image/png' ? png : file.type === 'image/jpeg' ? jpg : webp)) throw new Error('This file is not a valid PNG, JPG or WebP logo.')
  const bitmap = await createImageBitmap(file)
  try {
    if (!bitmap.width || !bitmap.height) throw new Error('The logo could not be opened.')
    const canvas = document.createElement('canvas'); canvas.width = 96; canvas.height = 96
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Logo validation is unavailable in this browser.')
    ctx.drawImage(bitmap, 0, 0, 96, 96)
    const pixels = ctx.getImageData(0, 0, 96, 96).data
    if (!pixels.some((alpha, index) => index % 4 === 3 && alpha > 0)) throw new Error('The logo has no visible pixels. Choose another image.')
  } finally { bitmap.close() }
}

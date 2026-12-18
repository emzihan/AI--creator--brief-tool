import type { FontSpec } from '../pdf/text'

/** Shared semantic typography for both exporters. PDF embeds its licensed faces;
 * PPTX names portable Office/Canva alternatives because its fonts are not embedded.
 * Point sizes, 400/700 weights and line spacing always come from the shared layout.
 */
export const EXPORT_TYPOGRAPHY = {
  serif: { pdfFamily: 'Gelasio', pdfAsset: 'Gelasio-Bold', canvasFamily: 'Georgia, serif', pptxFamily: 'Georgia' },
  sans: { pdfFamily: 'Inter', regularAsset: 'Inter-Regular', boldAsset: 'Inter-Bold', canvasFamily: '"Inter Variable", sans-serif', pptxFamily: 'Arial' },
} as const
export const pdfFontAsset = (font: FontSpec) => font.family === 'serif' ? EXPORT_TYPOGRAPHY.serif.pdfAsset : sansFontAsset(font.weight)
export const sansFontAsset = (weight: FontSpec['weight']) => weight === 700 ? EXPORT_TYPOGRAPHY.sans.boldAsset : EXPORT_TYPOGRAPHY.sans.regularAsset
export const PDF_FONT_ASSETS = [EXPORT_TYPOGRAPHY.sans.regularAsset, EXPORT_TYPOGRAPHY.sans.boldAsset, EXPORT_TYPOGRAPHY.serif.pdfAsset]

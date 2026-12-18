# Day 3.1 — Native PDF text

The existing `pdf-lib` renderer and `buildBriefLayout` remain in place. The decorative canvas now contains only backgrounds, gradients, images, logos and outline icons. Every visible text element is drawn using embedded subset fonts, in layout insertion/reading order, over that decoration. There is no rasterized text or invisible PDF text overlay. URI annotations remain unchanged. Preview and download still share one generated artifact.

`nativeFonts.ts` supplies exact embedded-font advance widths for wrapping and glyph ink bounds for baselines, capsules and collision measurements. Regular/bold Inter covers body copy; openly licensed Gelasio supplies the Georgia-compatible serif treatment; Day 3.2 removes Chinese fallback assets and loading for the English-only MVP. A Latin Inter fallback covers currency symbols absent from the serif face. Unsupported glyphs fail recoverably rather than silently disappearing. A font failure never rewrites the saved brief. Layout fitting and the readable single-page overflow error are unchanged.

Only `@pdf-lib/fontkit` (pdf-lib's MIT-licensed embedding companion) is added. No renderer replacement or export service is introduced. Font source licenses and provenance are in `public/fonts/README.md`.

## Font preparation and compatibility

Static source-font instances are normalized to 4-byte glyph alignment. This avoids a short-loca subsetting defect with unaligned glyph data. WOFF2 transformation removes that alignment; WOFF repeatedly inflates large CJK glyph tables inside this fontkit version. Instead, gzip-compressed TrueType files are decompressed once using the browser's standard `DecompressionStream` before parsing/embedding. This needs a modern browser, consistent with the existing PDF.js viewer. Downloads and decoded source faces are cached in the module; only glyphs actually used are embedded in each PDF. Only the three English font faces are loaded. Files are served from this application's own origin, with no brief text sent to a font provider.

## Preview

PDF.js renders native lettering from font outlines and derives the selectable DOM text geometry from `getTextContent()`. This transparent browser selection layer is standard viewer interaction; the PDF itself contains visible native text. Text and links swap together only after a candidate PDF is rendered. Existing stale-request protection, zoom, Space-drag, scrolling, persistence and download guards remain. Viewer rasterization increases from 2× to at most 4× as zoom requires; exported native text remains resolution-independent. The decorative imagery remains at the existing raster resolution.

## Verification and limits

Browser tests cover native text operators, extraction of all content in logical order, English punctuation and currency symbols, no canvas text painting, links, the single 9:16 page, overflow/unsupported-character errors, drag selection and clipboard copy, zoom, restoration and identical preview/export bytes. Existing design and workflow regressions remain applicable. Full-page before/after PDFs are rendered for visual review outside the repository.

Gelasio preserves the serif treatment but is not the proprietary Georgia binary; exact glyph contours and a few line breaks may differ from prior system-font output. Chinese, emoji and unsupported scripts produce a recoverable export error; saved content is retained. The bundled English source fonts add approximately 384 KB of cached download; generated PDFs contain small used-glyph subsets. Native text is selectable/searchable, but this milestone does not add tagged PDF/PDF-UA semantics or a dedicated in-app Find toolbar. Search works in native PDF readers; browser Find can match the preview text layer. Images containing baked-in text remain images.

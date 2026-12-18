# Day 3.2 — Editable PPTX export

## Architecture

PptxGenJS 4.0.1 (MIT, notice in `public/notices/pptxgenjs-LICENSE.txt`) is loaded only when Export PPTX is clicked. The browser generates a Blob locally. It receives the latest displayed, saved PDF artifact's `layout` and `palette`; it does not recompute an independent presentation layout, invoke the Mock API, or render the PDF into an image. The existing layout's single-page/readability gate and an additional finite/in-page geometry check protect the single 7.5 × 13⅓-inch, portrait 9:16 slide.

`src/features/pptx/exportBrief.ts` is a format adapter: point coordinates become inches, font sizes stay points, and measured hard line breaks stay intact. Same-line brand/product title tokens are joined into separate editable title boxes. Exceptionally wrapped titles use one box per line. Export never mutates the PDF artifact or stored brief.

## Editability and fidelity

- Native text boxes: brand/product titles, description, attribute labels/values, section titles, individual hooks, selling point titles, talking points, references/suggestions and hashtags.
- Native shapes: solid section/card backgrounds, section capsules, Hashtag Bar segments and hook bullets.
- Separate PNG assets: each gradient block, semantic/play/external icon, uploaded product image and brand logo. Gradients are the limited background fallback because this library's supported fill API does not expose native gradient fills. Foreground text is never baked into them.
- Photography uses the same alpha-only crop and same layout position/aspect ratio as PDF. PNG alpha is preserved. The exported picture is bounded to 2048 pixels on its longest edge; the original IndexedDB asset is untouched. Logos retain their full canvas and colors.
- Reference hyperlinks attach to the card shape, title and icons. Link activation depends on the editor/viewer (for example presentation mode or Ctrl-click). No fake thumbnails or metadata are introduced.

Georgia (serif titles) and Arial (sans-serif body) are referenced, not embedded in PPTX; PDF keeps its embedded Gelasio/Inter faces. Readers without them may substitute fonts, changing glyph appearance and alignment. The PDF embeds its fonts and remains the visual preview. PowerPoint/Canva text metrics may vary slightly despite fixed measured wrapping. Editing substantially longer text after import requires manual resizing/reflow; the application's overflow guard applies to the exported saved brief, not later edits in another tool. The user verified that Day 3.2 elements import independently into Canva. At the Day 3.4 checkpoint, the user confirmed independently editable Canva import and accepted the current Day 3.3 typography approximation, including minor font differences.

## UI and data safety

Back to Editor stays left; Export PPTX is secondary/outlined and Export PDF remains primary. Mobile wraps the actions safely. Both formats require saved assets/settings and a current, fully displayed PDF. A shared synchronous lock prevents duplicate/cross-format export requests. While PPTX is building, buttons show Preparing PPTX and disable. Content, settings, asset, route or save changes invalidate the captured artifact; stale results are discarded without a download or success toast. Errors preserve the draft and expose a retry through Export PPTX. Download Blob URLs are released after a short download grace period. Preview remains PDF-based; PDF export reuses its existing bytes.

## English-only fonts

The Chinese-specific font files, notices and loading introduced for Day 3.1 have been removed. The three English source fonts total approximately 384 KB compressed. Inter also covers common currency symbols absent from the serif face. Unsupported characters enter a recoverable preview/export error with the code point and leave saved data unchanged. Legacy drafts remain loadable; their content is never translated or silently stripped.

## Verification

Browser ZIP/XML checks cover one-slide dimensions, editable text and solid shapes, separate assets, PNG transparency, all footer variants, portrait/landscape/missing images, current manual palette, up to six references, preserved content and hyperlinks, immutable shared layout, and overflow rejection. Workflow checks cover double clicks, stale design results, save readiness, error/retry, PDF byte consistency, unsupported-character recovery and responsive buttons. Local office rendering checks file readability and intended font layout; it is not evidence of Canva import compatibility.


## Day 3.3 — typography audit and portable font mapping

The original PDF and PPTX both requested Gelasio for titles and Inter for body copy. The PDF embeds actual 400/700 font outlines; the PPTX only named fonts and set the native bold flag. Its point sizes were already copied correctly from the layout; no point/inch conversion or lost weight flag was found. A local reader without Inter/Gelasio substituted other fonts before Canva import, reproducing the exported-file discrepancy. The user also reported Arimo on an imported title, confirming additional Canva title substitution. “Ask Cora” is an editor assistant control, so the actual Canva body font is unconfirmed.

`src/features/export/typography.ts` now centralizes semantic font selection for PDF and PPTX. PDF asset selection and its existing Inter/Gelasio design remain unchanged. PPTX maps serif titles to Georgia and sans-serif text to Arial, which avoids reliance on custom PDF font installation. The 26–52-point bold title range, 12.5–17-point body range, 14-point section labels, bold selling points and regular talking points all retain the shared layout's exact sizes, weights and line spacing. Measured hard breaks and one-slide geometry remain intact; centered reference/hashtag labels use centered text alignment when their portable font is narrower. Tracking is zero and autofit remains disabled.

No fonts, rasterized text or new dependencies are added. The three comparison fixtures retain byte-identical layout JSON to Day 3.2 PDF output. Browser XML tests check every exported run's family, exact point size, effective bold/regular flag, paragraph spacing, source line breaks and point positions; canvas measurements check that Georgia/Arial lines fit their existing boxes. Short, typical and long briefs are also rendered in an office reader with the real system Georgia/Arial fonts, with no clipped text observed.

Georgia/Gelasio and Arial/Inter are visually similar counterparts, not identical outlines. Some glyph width, x-height, baseline and kerning differences remain between readers. If an editor lacks or remaps Georgia/Arial, substitution can still occur; the accepted export requests Georgia for titles and Arial for body text; future imports can still substitute fonts depending on the reader or account. Fonts are not embedded, and changing the PDF to new font faces or implementing embedded PPTX fonts is outside this focused refinement.


## Day 3.4 — manual validation and accepted checkpoint

The user confirmed successful manual Canva import with independently editable exported elements and approved the current typography approximation: embedded Gelasio Bold and Inter Regular/Bold in PDF, referenced Georgia Bold and Arial Regular/Bold in PPTX. Minor font differences are accepted; no further typography optimization is part of this checkpoint. This records user manual QA, separately from automated ZIP/XML tests and local office rendering.

Known fidelity limits remain: PPTX fonts are referenced rather than embedded; glyphs, metrics, kerning and baseline placement may vary by editor. Gradients and icons are separate movable raster assets; solid blocks/capsules and foreground text are native editable elements. Product/brand photography remains a separate PNG asset. Large image assets are bounded to 2048 pixels on the longest edge in PPTX. Editing longer content after import may require resizing/reflow in that editor. Canva's independent editability is manually verified, not a guarantee of pixel-identical rendering or universal compatibility with every future importer version.

English is the current MVP export scope. No Chinese-specific font assets or runtime loading remain. Unsupported characters produce recoverable errors without altering the saved draft. Preview remains the actual PDF artifact; PPTX uses the same latest saved layout/palette, with the existing one-page/one-slide overflow guard. No real AI, background removal or direct Canva integration is introduced.

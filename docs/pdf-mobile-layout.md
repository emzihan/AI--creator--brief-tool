# Mobile Creator Brief — Day 1 / 1.1 / 1.2 / 1.3 foundation

## Format and source data

The PDF page is 540 × 960 PDF points (9:16). It corresponds to a 1080 × 1920 design at a 2× reference scale; the export raster is generated at 3× for sharpness. Successful exports always have one page. Preview parses and displays the same PDF bytes that Export downloads; PDF URI annotations provide its interactive link overlays.

Product Input adds optional `brandName`, distinct from Product Name and the management display name. Version 3 brief snapshots remain compatible: missing Brand Name restores to an empty string; non-string values are rejected by the existing recovery path. Duplication carries the field with the complete brief. The optional API field is validated to 300 characters. An empty Brand Name is omitted from generation context/source signatures, so it does not independently alter the current generation context. The later context revision is described below. No brand is inferred.

## Architecture

- `palette.ts`: deterministic alpha-aware color clustering, neutral fallback, contrast-safe foregrounds and reusable gradient/surface tokens. This is the extension point for Day 2 palette overrides.
- `productImage.ts`: original-image decoding, alpha bounds, non-destructive transparent-padding removal, and contain geometry. No removal service/model runs; automatic background removal is deferred to a separate phase.
- `text.ts`: explicit serif/sans font specifications and measured multilingual wrapping, including long unbroken input and paragraph breaks.
- `layout.ts`: a pure layout model with text, shapes, gradient, images, icons and links in PDF-point coordinates. It accepts a measurement function; future native PDF/PPTX renderers can consume its decisions without recreating the fitting logic.
- `price.ts`: conservative display-only dollar formatting for numeric prices and unambiguous numeric ranges; existing currency/ambiguous locale formats stay unchanged.
- `usePdfNavigation.ts`: viewer-scoped pointer zoom anchoring, platform pinch adapters, bounded zoom and Space-drag panning.
- `exportBrief.ts`: Canvas painter and PDF serialization, independent from image analysis and fitting. It paints one page and adds native clickable link annotations.

## Readability and fitting limits

Outer margin: 24 points. Separate Hook and Selling/Talking Point gradient blocks share the same 492-point width and 16-point content inset. Body sizes are bounded from 17 down to 12.5 points; selling point titles are body size + 1. Section pills use 14-point bold sans text (down from 17), 10-point equal horizontal padding, and one common height derived from actual font ink metrics plus 8 points. Day 1.3 connects the Hashtags label directly to the content segment using the same 14-point bold font, 10-point padding and common pill height as these subtitles. The total bar shares the modular blocks’ outer bounds. Single-line light and dark segments have exactly equal height; wrapped content expands only the light segment, with the fixed-height label centered at its left end and no surrounding light inset. Each label is vertically centered using its own ascent and descent. Supporting reference text is at least 11.5 points (three-column linked cards use 12.5). Editorial titles fit the complete combined name on one line from 52 down to 26 points, then wrap at that readable floor. Body leading is 1.34×; title leading is 1.18×. Canvas uses actual font widths and aligned alphabetic baselines for Latin/CJK fragments.

Fitting is bounded and ordered: spacious composition, reduced gaps/padding, then limited typography reduction; contained imagery follows the resulting measured copy. Section gaps range from 14 down to 6 points, inner padding from 18 down to 10. There are no fixed text-card heights, separate Hook cards, or empty image placeholders. Empty optional fields reserve no rows. The first measured composition within the page bounds wins; content is never rewritten, hidden or truncated. Failure returns `BriefOverflowError` to the existing Preview error state and disables Export.

Day 1.3 reverses the header dependency: the measured copy group alone determines header height. Below the title, copy and image each receive 239 points with a 14-point gap. The image box starts and ends at the copy bounds, including description wrapping, optional attributes and internal row spacing. Proportional containment centers the visible product inside those bounds. There is no image-height minimum, fixed hero height, text shifting or image-driven extension/stacked fallback. Short copy creates a compact header, even for portrait or square images. Longer copy naturally offers more height. The first block begins exactly one profile gap after the text bottom. Missing images retain full-width copy. Original uploaded-image preservation remains unchanged. The Day 2.2 refinement below adds measured safe overlap for uploaded transparent images.

## Day 1.1 visual refinement and Preview workspace

The exported header contains only the rich brand/product title, unlabelled saved description, and non-empty attributes. Price has its own line; Color and Size share the next line where they fit. Attribute labels are bold and values regular; long values wrap safely. The brief format metadata remains in app data but is not painted into the PDF.

Hook entries use bullets. Selling/Talking Point titles and body text share an inset beside consistent 20-point semantic/check-circle icons. Must Mention is retired as an active feature: legacy optional strings remain verbatim in stored snapshots but have no UI, PDF or generation use. Reference Videos has a centered heading directly on a stronger product-colored surface; whole light cards retain URI annotations. One linked reference is horizontal; two/three use equal columns, with additional references wrapping to new rows. No video metadata or thumbnails are invented. Hashtags uses a compact connected wrapping bar, hidden when empty. Its label is flush with the complete bar’s left edge; the light content segment joins behind the label’s right cap and never surrounds its left/top/bottom edges. All saved hashtag text is retained.

Desktop Preview defaults to Fit Page and measures actual available viewer width/height with ResizeObserver. Fit Width and manual 25–400% point-based zoom remain available. Cmd/Ctrl-wheel zoom anchors the document point under the pointer; Chromium trackpad pinch uses this wheel path. Safari gesture events use the same bounded adapter. Space-drag pans scrollable documents; unmodified scrolling, touch pointers, interactive keyboard controls and gestures outside the viewer retain normal browser behavior. Pointer anchoring clamps naturally at document/scroll boundaries. Physical Safari/trackpad hardware behavior still requires platform QA. Zoom changes only display sizing, never PDF bytes. A bounded internal scroll container prevents zoom from increasing document height. A sticky action row remains in normal flow below the viewer, reserving its own space. Mobile retains normal page scrolling and a viewport-height-aware bounded viewer with internal zoom scrolling. On very short viewports (650px or less), actions stay in normal flow instead of overlaying the document. Edit Design uses the independent, responsive columns and shared workspace height documented in `pdf-design-controls.md`.

## Day 1.2 legacy data and display-only prices

`mustMention` is optional deprecated data on ProductInput, never on active ProductContext. Restoration validates and retains old strings without inventing defaults or deleting snapshots; edits and duplication preserve the field. API validation accepts the old optional request key for compatibility but strips it before the mock/future-provider boundary. Both client entry points omit it. Generation-source contract 5 ignores legacy values; previously generated content and saved source snapshots remain intact and no navigation triggers generation.

Plain numeric prices gain `$` only at PDF layout time. Unambiguous decimal ranges such as `45.50–60.75` display as `$45.50–$60.75`. Currency-bearing strings, currency codes and ambiguous comma formats remain unchanged. There is no currency conversion, no saved-price mutation, and no empty row.

## Image and palette safety

Only alpha is used for trimming. White pixels are never treated as removable background. Alpha bounds are inspected at original resolution with two pixels of safety padding outside every visible pixel. Uploads larger than 8 million pixels are inspected in bounded 1024-pixel tiles, preserving isolated low-alpha details without creating a second full-sized analysis canvas. The original uploaded blob is never modified. Completely transparent images produce an explicit preparation error.

Day 2.1 extracts up to three perceptually distinct product colors, including meaningful neutrals. Alpha-zero pixels are ignored; center weighting and conservative border suppression reduce opaque background influence. Transparent product images bypass border suppression to retain their actual white/neutral details. Soft backgrounds blend the chosen colors with a fixed white base. See `pdf-design-controls.md` for the controls, per-brief persistence and live-render lifecycle. Text colors meet a 4.5:1 target against the surfaces; body ink remains dark. There are no fixed TikTok pink/cyan design tokens in the document. Colored scene backgrounds can still influence deterministic sampling; Day 2 manual overrides should address this limitation.

Semantic outline icons use conservative matches against supplied selling point titles; negated terms and unknown technical names use an outline check-circle fallback. Reference cards contain no generated video metadata or thumbnails. Without valid user-supplied links, the existing saved Mock Shooting Suggestions are rendered.

## Native text and future work

PDF text remains rasterized for Day 1. Current browser fonts include Inter Variable WOFF2 and system serif/CJK fallbacks; a selectable PDF needs licensed embeddable font assets, a PDF font/shaping path for mixed Chinese/English, and typography parity tests. The existing pdf-lib standard fonts do not cover Chinese. Switching only English to native text would create inconsistent typography/accessibility. No additional runtime dependencies were introduced.

Day 2.1 adds persisted palette overrides and background softness only. Background removal, image-composition controls and other later design work remain outside this implementation. Day 3: bundle embeddable serif/sans/CJK fonts, add native text/shapes with accurate baseline metrics and shaping, then validate the layout model as an editable export source. No PPTX or native-text renderer is implemented in Day 1.

## Day 2.2 — uploaded-image layout refinement

The measured product copy still determines the header and Hook block position. Opaque photographs are proportionally contained in the full right-hand column within that copy height, with no extra image padding or minimum image height. White/colored image backgrounds are preserved.

For meaningful alpha transparency, the layout first uses the same contained geometry. It then measures the empty right-hand portion of the Hook heading area, bounded by the actual block padding and shared capsule height. Meaningful foreground bounds (text, capsules, bullets and icons) restrict that space with a four-point safety gap. A larger proportional image is accepted only if it stays inside the right column/page and clears every foreground obstacle. Width-limited products and collision cases retain their original contained placement. No text or content block is moved to make room, and no enlargement percentage or negative margin is assumed.

Trimming affects layout coordinates only. The original blob, saved draft, palette controls, workspace sizing, zoom/pan, single-page overflow protection, and shared preview/export artifact remain unchanged. There are no removal controls or inference dependencies.

## Day 2.3 — footer branding

An optional uploaded logo shares the footer with hashtags. With no logo, the existing full-width Hashtag Bar is unchanged. With both, measured logo width reduces the bar's wrapping width and a 12-point gap separates them. With only a logo, it sits at the content's right edge without an empty bar. With neither, no footer is reserved. Both elements are vertically centered within their content-driven row; logo size remains secondary and its original canvas proportions/colors are preserved. The row participates in normal one-page fitting and overflow errors. Product-image geometry and safe transparent overlap are unchanged.

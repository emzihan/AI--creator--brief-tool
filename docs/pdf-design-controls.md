# Day 2.1 — Edit Design and product palettes

## Stored settings and compatibility

An optional `CurrentBrief.design` object uses version 1, mode `auto`/`manual`, one to three six-digit HEX colors, softness 40–90 in steps of 5 (default 65), and the owning image ID or null. Old brief/version-3 snapshots remain valid without design settings. Invalid settings use the existing recoverable workspace error path; the original stored envelope is never replaced with defaults.

Auto extraction saves its colors/image snapshot for restoration. These derived updates participate in workspace revision checks but do not change modifiedAt. Explicit mode/color/softness changes do update modifiedAt; literal no-ops do not write a new revision. The comparison normalizes the absent legacy design to auto/65 and excludes auto color/image snapshots from meaningful user edits. Duplication deep-copies the settings. Image replacement never resets manual colors; Reset to Auto uses colors freshly extracted for the current image and leaves softness unchanged. Generation/regeneration context is unchanged and does not contain design settings.

## Extraction and rendering

The existing non-destructive alpha/contain preparation remains intact. A bounded two-entry URL cache reuses decoded images and 96×96 analysis across PDF updates. Colors are alpha-weighted and center-weighted, quantized into buckets, then merged using CIELAB distance. Only significant, distinct clusters are retained, up to three; extra colors are not invented to fill slots. A sufficiently uniform opaque border is downweighted when there is distinct foreground evidence. This heuristic is disabled for transparent images. Meaningful black, white and grey product colors are retained. Missing/failed extraction uses one deterministic neutral color.

One-color gradients use lighter tones of that hue; two/three-color gradients use the observed/selected colors. Hook and point backgrounds use coordinated reversed stops, references use a slightly richer surface, and the white base is fixed. Primary capsule/title ink and darker emphasis ink are derived independently of the softness slider. Capsule white text has strong contrast; background stops receive extra white only where required for a 4.5:1 body/emphasis target. This safety floor can limit the richest values for very dark palettes, while background lightness stays monotonic. It does not modify the uploaded image or the selected HEX swatches.

The panel supports native color inputs, validated 3/6-digit HEX editing, optional color removal, a maximum of three colors and one retained primary. Complete six-digit HEX edits and picker changes save immediately; three-digit HEX values commit on blur/Enter. Invalid temporary input never reaches the shared brief. There is no Apply/Save action. Done/Close only dismiss the panel.

## Live preview and ownership

PDF generation is delayed 240ms after continuous design changes after the initial render starts. The last valid PDF canvas and annotations stay visible while the next artifact is prepared; export is disabled until the latest design is saved, generated and displayed. A failed update preserves the old preview and exposes Retry. PDF.js renders candidates offscreen and swaps the visible canvas and links together, preserving zoom and scroll. Object URLs are released only when superseded, discarded or unmounted; late old readiness callbacks cannot revoke the current candidate.

Async extraction is keyed to the image URL/ID, and writes are checked against the current brief image and mode. Workflow keys keep work owned by the correct brief. Canceled generation results never become active PDFs. Preview and export still share the exact bytes; exporting does not regenerate.

## Responsive panel and manual QA

Desktop uses independent 65%/35% columns: the heading, toolbar and viewer on the left, and the panel aligned with the heading on the right. With Edit Design open, the overall workspace has natural height and normal webpage scrolling. A width-driven reading area gives the PDF more room; the columns can grow with longer controls and share bottom alignment without a viewport-height cap. Panel controls have no independent scrollbar, and Saved locally/Done follow them in normal flow. Zoomed documents still scroll/pan inside the viewer rather than enlarging the webpage. Fit Page recalculates from the actual viewer dimensions, and a normal wheel scroll on the fitted page chains to the webpage.

Closing Edit Design restores the existing full-width compact preview and sticky bottom actions. Narrow screens retain the stacked controls, natural page flow and viewport-aware viewer. Product colors and the fixed white base share one horizontal swatch row. Selecting a product swatch reveals its compact picker/HEX editor with optional removal; Escape dismisses it and returns focus. Reset to Auto sits beside the section heading. Fit Page, Fit Width, 25–400% zoom, pointer anchoring, Space-drag and mobile touch scrolling remain available. No PDF or saved-data behavior changes in Day 2.3.1.

Manual QA:

- Open/close Edit Design; verify the page and workflow step do not change.
- Try one/two/three colors, invalid HEX, short HEX, the native picker, min/max limits and the fixed white base.
- Drag softness between Rich and Soft; check readability and the unchanged original image.
- Refresh, reopen, regenerate and duplicate; verify settings remain independent per brief.
- Replace the product image with manual colors active, then Reset to Auto.
- Change colors rapidly; the previous page should stay visible and export should wait for the latest page.
- Try desktop/mobile and zoom/pan with the panel open. Verify clickable reference cards and export consistency.
- Open the same workspace in another tab to verify the existing save-conflict safeguards.

Limits: color extraction is a deterministic heuristic, not product segmentation; varied backgrounds or tiny products may influence colors. System serif/CJK fonts and raster PDF text remain unchanged. Native color picker appearance and physical trackpad/pinch behavior vary by platform. No new runtime dependency, external service, PRD change, background removal or later design feature is included.

## Day 2.3 — optional Brand Logo

The panel adds an optional Brand Logo upload below softness. PNG/JPG/WebP files are signature-checked and decoded before attachment; invisible images and malformed files leave the current logo intact. The original file bytes, colors and canvas aspect ratio are preserved in IndexedDB. No logo is generated, searched for, recolored, or processed for background removal. The palette still comes solely from the product image or manual settings.

`CurrentBrief.logo` is an optional image reference (`id`, `name`, `type`) or null. Existing version-3 and legacy snapshots without it remain unchanged; invalid references use the existing recoverable storage path. Duplication copies the reference and subsequent edits change only the selected brief. Replacement/removal/delete cleanup runs after the committed workspace write under its existing lock, checking all product-image/logo references and the retained legacy snapshot. Storage/recovery errors favor retaining blobs. A save failure retains the local candidate and the existing committed snapshot; Retry Save follows the existing workflow.

The shared PDF source includes the logo ID and its resolved URL. Pending uploads/restoration/rendering disable export, retain the previous page, and preserve zoom/pan. A missing asset produces a recoverable Replace/Remove state. Logo drawing is separate from product imagery, so it does not affect alpha trimming, safe Hook overlap, or the product-derived palette.

The footer has four cases: full-width hashtags only, right-aligned logo only, no footer, or a narrowed Hashtag Bar beside the logo with a 12-point gap. The logo is proportionally contained within at most 22% of the content width and a typography-derived height. Wrapped hashtag height and logo height jointly determine the footer row height, with vertical centering and no overlap. Footer measurements participate in all existing fitting profiles and single-page overflow protection.

Manual QA: upload each supported format; replace/remove; refresh/reopen/duplicate; verify independent settings and shared-asset safety; try long hashtags and wide/square/portrait logos; check mobile controls, missing-asset recovery, and preview/export equality. Baked-in whitespace is preserved as part of the supplied logo; extremely elongated logos remain constrained by the secondary footer role.

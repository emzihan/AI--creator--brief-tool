# Embedded PDF fonts

These local assets are used only by PDF generation, and embedded in documents as used-glyph subsets. Only the English font faces are included; no external font service receives brief content.

- Inter: regular 400 and bold 700; source `https://github.com/google/fonts/blob/main/ofl/inter/Inter%5Bopsz,wght%5D.ttf`, copyright/license in `Inter-OFL.txt`.
- Gelasio: bold 700, a Georgia-compatible open serif title face; source `https://github.com/google/fonts/blob/main/ofl/gelasio/Gelasio%5Bwght%5D.ttf`, license in `Gelasio-OFL.txt`.
Downloaded 2026-12-18 from the Google Fonts repository. Prepared with fontTools 4.69.1 `instantiateVariableFont` at the indicated weight (Inter optical size 14), normalized with `font['glyf'].padding = 4`, saved as static TrueType, and compressed using Python `gzip.compress(..., compresslevel=9, mtime=0)`. Original character coverage, OpenType tables, glyph outlines and colors are retained. No source-font downloads or preparation dependencies are needed at runtime. All font licenses remain SIL OFL 1.1. The fontkit companion is MIT licensed.

The three Latin faces total approximately 384 KB compressed. Source bytes are decompressed once with the native browser DecompressionStream, then cached. A PDF embeds only glyphs used in its own text. The MVP export is English-only; unsupported characters produce a recoverable export error rather than silently losing text. Numbers, Latin punctuation and common currency symbols are supported. Chinese fallback assets and loading have been removed for Day 3.2. No font service receives brief content.

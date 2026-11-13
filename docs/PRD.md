# AI Creator Brief Tool — V2 requirements

## Selling points and talking points

Generate three pairs from the submitted product description and selling point keywords. A pair contains a stable ID, a short selling point title, and creator guidance explaining what to say or show. When the input supports fewer than three distinct features, use distinct presentation angles for the supplied details. Generated copy must avoid adding claims, specifications, or performance benefits.

The Content Editor offers separate fields for the title and guidance. Visual Preview and the PDF use a bold title followed by smaller guidance. Regeneration compares the current and proposed pair side by side in the workflow. Keep Current preserves both fields. Use New replaces both fields for the selected pair only.

### Acceptance criteria

- Each new brief contains three editable pairs.
- A pair's edits survive navigation and refresh. Applying a suggestion updates that pair alone.
- A V1 draft restores each original talking point verbatim beneath an editable, numbered title. IDs, hooks, references, product data, image references, brand requirements, and the active screen are preserved.

## Creator Brief PDF Template V2

Export the current brief as a branded A4 portrait PDF. Use an accent sampled locally from the uploaded image, restrained coordinated surfaces, and a neutral palette for missing images or unsuitable colors. Give the product photo prominence and preserve its aspect ratio. Visually distinguish the hero, hooks, selling point pairs, creative references, and brand requirements.

Measure the rendered content and allocate the page height to the image, padding, and spacing. For denser briefs, tighten these dimensions before reducing body type, with 10 pt as the minimum. If the content still cannot fit, show an overflow warning with sections the user can shorten.

### Acceptance criteria

- Every successful export contains exactly one A4 portrait page with all populated content. Oversized content produces a warning and no PDF.
- Short and typical briefs use the page height with clear hierarchy. Wide and tall photos remain proportional, with no clipping or overlap.
- English, Chinese, and mixed-language content render legibly.
- TikTok cards include the official logo and link to the original submitted URLs. Briefs without URLs show shooting suggestions.
- The exported PDF reflects the latest brief edits.

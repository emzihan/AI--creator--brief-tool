# AI Creator Brief Tool - lin changing this title

An English-language workspace for **Brand Strategy & Marketing teams** to turn product facts into a one-page TikTok creator brief. Authors can revise individual talking points, review the layout, and export a PDF or editable PowerPoint file.

**Working local prototype · Deterministic Mock API · No live LLM or API key required**

[Core PRD](docs/PRD_v2.0.md) · [Product specification](docs/Product_Specification_v2.0.md) · [Development roadmap](#development-roadmap) · [Getting started](#getting-started)

## Why build this?

During an internship, I observed a team using ChatGPT for copy and Canva for design. A change to one selling point could mean revising the text, copying it into a template, adjusting the layout, and checking the export again.

The team already had AI writing tools. **Could keeping copy and layout in sync reduce the cost of revisions without lowering content quality?** The prototype focuses on that handoff. Brand teams author the brief, and creators receive a mobile-friendly PDF.

## How it works

1. **Prepare.** Enter product details and selling points. Add the shooting tips and reference links agreed on by Brand Marketing and Video Production.
2. **Review.** Start with three mock hooks and three selling point / talking point pairs. Edit directly or regenerate one item. Compare both versions before accepting a replacement.
3. **Deliver.** Preview the actual 9:16 PDF. The layout adapts to saved edits and flags overflow. Export the PDF for creators or an editable PPTX for further design work.

## Product decisions

- **Keep creative judgment with the team.** Authors verify claims and choose what to keep. The tool does not independently generate shooting plans, shooting tips, or reference videos.
- **Protect readability.** A single page gives creators a compact reference. If the content cannot fit at a readable size, export stops so the author can revise it. Dense briefs may still require rework.
- **Test the workflow before choosing a model.** Deterministic suggestions make revision and export behavior reproducible. They can repeat and cannot establish factual accuracy or real AI quality.

## Development roadmap

| Status | Milestone | Scope |
| --- | --- | --- |
| Implemented | Draft and review | Structured input, mock generation, individual regeneration, version comparison, and manual editing |
| Implemented | Design and delivery | Automatic layout and color extraction, brand controls, PDF preview, selectable PDF text, and editable PPTX elements |
| Implemented | Local workspace | Save, reopen, duplicate, and manage briefs by last edit |
| Upcoming | Workflow validation | Observe current production tasks and replay historical briefs to measure formatting effort, overflow, and Canva rework |
| Upcoming | Real AI integration | Connect a server-side model for drafting and regeneration, validate outputs, and retain author approval |
| Upcoming | AI MVP evaluation | Evaluate factual grounding and creative usefulness, then verify the full input-to-PDF workflow before release |

### How success will be measured

The primary metric is **time to a creator-ready brief**, from receiving product materials through review, corrections, and export. Compare the tool with both the team's current process and an optimized ChatGPT prompt plus Canva template. Track tool switches, formatting time, and effort across roles to detect work shifted to teammates.

Blind-review final briefs for accuracy, completeness, and usefulness to creators. Serious fabricated product claims are a proposed release blocker. **Time savings and quality parity remain unverified.** [Read the validation plan](docs/Product_Specification_v2.0.md#validation).

## Current limitations

The workspace is local to one browser with no cloud backup. Save edits before navigating away and check that the product image appears before downloading. English is the only supported workflow, though the mock can still return Chinese text that may fail to export. [See known issues](docs/Product_Specification_v2.0.md#7-known-issues).

## Getting started

Use **Node.js 24 or later**, **pnpm**, and a current browser with Web Locks support. Node runs the TypeScript API and tests directly. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite, normally [http://127.0.0.1:5173](http://127.0.0.1:5173). The [development runner](scripts/dev.mjs) starts both processes. Vite proxies `/api` to the local Node server at `http://127.0.0.1:3001`. Press **Ctrl+C** to stop both.

- To run separately, use `pnpm dev:api` and `pnpm dev:web` in different terminals.
- If port 3001 is busy, run `API_PORT=3002 pnpm dev` in a POSIX shell. For separate processes, set the same `API_PORT` in both terminals.

<details>
<summary>Checks, browser tests, and build</summary>


| Command | Purpose |
| --- | --- |
| `pnpm typecheck` | Run TypeScript checks without emitting files. |
| `pnpm test` | Run the Node test suite in `tests/`. |
| `pnpm test:browser` | Run browser tests using Playwright Core and installed Google Chrome. |
| `pnpm build` | Type-check the project and build the frontend into `dist/`. |

Browser tests start temporary servers. Set `CHROME_PATH` to a compatible Chromium executable if needed. The static build excludes the Node API and Vite development proxy. A hosted version would need separate API execution and routing for `/api`.

</details>

## Tech stack

| Layer | Implementation |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Generation | [Node HTTP API](server/api.ts), [deterministic mock service](server/mockService.ts), [shared TypeScript contracts](shared/aiContracts.ts) |
| Local workspace | [localStorage records and Web Locks](src/features/brief/workspace.ts), [IndexedDB image storage](src/features/brief/storage.ts) |
| PDF | [Shared layout measurements](src/features/pdf/layout.ts), pdf-lib and fontkit for generation, PDF.js for preview |
| PowerPoint | [PptxGenJS export](src/features/pptx/exportBrief.ts) reuses the measured PDF layout |

<details>
<summary>Mock API contracts</summary>

`POST /api/brief` creates a draft. `POST /api/regenerate` returns one candidate for a saved hook or pair. Both require `mode: "mock"` in the response. The client validates responses and ignores stale results.

See the [request and response schemas](shared/aiContracts.ts), [API handlers](server/api.ts), and [generation client](src/features/brief/generationClient.ts) for field limits, errors, and timeout behavior.

</details>

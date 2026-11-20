# AI Creator Brief Tool

React, TypeScript, Vite, and Tailwind frontend with a local Node TypeScript Mock API.

## Local development

Use Node.js 24 or later. Node runs the backend and tests with its native TypeScript support.

Install the locked dependencies with pnpm, or install with npm if pnpm is unavailable.

```sh
pnpm install --frozen-lockfile
npm run dev
```

The development runner starts both processes. Open the frontend URL printed by Vite (normally http://127.0.0.1:5173). The Mock API listens on http://127.0.0.1:3001. Vite proxies same-origin /api calls to the API process. Stop both with Ctrl+C.

To run processes separately, use two terminals:

```sh
npm run dev:api
npm run dev:web
```

If port 3001 is occupied, set API_PORT to another port in both processes, or set it once when starting the combined runner. The backend binds to loopback for local development.

## Checks

```sh
npm run typecheck
npm test
npm run test:browser
npm run build
```

Browser tests use development-only playwright-core with installed Google Chrome. Set CHROME_PATH to a compatible Chromium executable when Chrome is installed elsewhere. They start temporary API and Vite servers automatically.

The build type-checks frontend, shared contracts, backend, and tests, then builds the frontend bundle. Node runs the backend TypeScript source separately.

## Mock API contracts

POST /api/brief accepts a product object containing name, description, keywords, price, color, size, variants (legacy), and mustMention. Name, description, and at least one Selling Point in keywords are required. It returns mode: "mock", exactly three distinct hooks (each with text), and exactly three talkingPoints (each with sellingPoint and talkingPoint). IDs, references, images, and hashtags remain application-controlled.

POST /api/regenerate accepts product, type ("hook" or "pair"), itemId, current, and saved. current contains text for a hook, or sellingPoint and talkingPoint for a pair. saved includes three committed hooks and three committed pairs with IDs. The selected current value must match the corresponding saved item. The response contains mode: "mock", type, the same itemId, and one replacement matching that type. The frontend applies it only after Use New.

shared/aiContracts.ts defines and validates requests and responses. Unknown fields are rejected. Generated hooks are capped at 240 characters, pair titles at 100, and explanations at 650. The mock service uses excerpts of submitted product details with deterministic presentation angles.

Errors use { error: { code, message } }. Invalid bodies return 400, unsupported methods 405, unsupported content types 415, bodies over 128 KB 413, and service/output-validation failures 502. Errors preserve the frontend's current committed brief.

## Request behavior and persistence

The browser validates responses, blocks duplicate requests, aborts work when leaving the request context, and ignores stale results. A configurable request timeout defaults to 90 seconds; mock output has no artificial delay. Retry is manual. There was no retry-count limit in the previous app, so this phase adds none.

Only a complete validated brief replaces the previous committed brief. Regeneration opens comparison without changing saved content. Save/Cancel, localStorage recovery, IndexedDB images, Preview, and PDF V2 continue to use committed data. An unchanged generation signature reuses the existing draft and edits. The signature includes variants, mustMention, price, color, and size, so older signatures are refreshed on the next Generate submission.

## Server configuration and future deployment

This phase uses deterministic mock responses and needs no provider SDK, key, or billing. Server configuration uses process environment variables, separately from Vite client variables. Never put credentials in VITE_* variables. .env files remain ignored by Git.

Production hosting must provide a Node 24 API process or serverless adapter for /api/brief and /api/regenerate, plus a same-origin routing rule. Vite's development proxy is not part of the static dist output. Production deployment configuration is unchanged.

Phase B can implement GenerationService with a server-only provider client. That phase must handle provider secrets, runtime validation, limits, and production endpoint access controls. Mock templates can repeat after several accepted regenerations; content is never represented as real AI output.

## Phase A.1 product flow

After generating, Back to Input and Return to Editor let you inspect or change inputs while keeping the committed brief. Backward navigation never calls generation. Generate Brief explicitly regenerates when its source context has changed. Preview offers Back to Edit.

Create New Brief opens confirmation. Cancel keeps the current inputs, committed content, and temporary edits. Confirm replaces the single current draft and clears its IndexedDB image store. A persisted reset marker blocks normal use if cleanup is interrupted; Retry Reset completes cleanup after storage becomes available. This reset creates no draft history.

Price, Color, and Size are optional free-text fields (up to 300 characters each). API requests include them; previous API requests that omit them normalize to empty strings. Their values participate in the generation signature. Saved draft versions 1 and 2 migrate to version 3. The previous combined colors/sizes value remains verbatim in an editable Colors/Sizes (legacy) field, with separate Color and Size initially empty. Migration preserves original generated content, edits, IDs, image references, and generation signature. Use Return to Editor to keep reviewing that content; Generate Brief explicitly creates content for the updated signature.

Selling Points (the existing keywords field) are the primary generation requirements. Description clauses supply context for explaining each point. Every generated pair starts from a supplied point; fewer than three points yield multiple presentation angles around those points. Hooks combine a point with description context. Optional metadata remains available in the service context. Deterministic clause matching supports English and Chinese and keeps detected negations attached. It has no full semantic understanding, cannot resolve conflicting product facts, and may repeat a source detail when fewer than three are supplied. It adds no product technologies or performance claims of its own. The same complete product context is available to the future provider service.

Selling Points validation rejects blank, whitespace-only, and delimiter-only input in the form and both API endpoints. A legacy draft with missing Selling Points restores with an empty field and keeps its committed content; the user must supply points before generating or regenerating. Existing generated titles are never substituted as user-provided input.

The PDF product hero measures Product Description, Color, and Size as separate rows. Description is always rendered; empty Color and Size rows are omitted. Price and preserved legacy metadata use their own subsequent rows. The existing readable single-page fit and overflow warning still apply.

## Content quality and Phase B generation guidance

server/generationGuidance.ts defines the provider-independent instructions for future LLM integration. Hooks are short spoken openings with pain-point, curiosity, and lifestyle/POV angles. They use questions and hypothetical scenes, avoid repetitive names and feature lists, and make no invented personal testimonials. Mock scene selection uses broad use-case cues from the description.

Pairs still trace to required user Selling Points. The mock uses complete supplied sentences when word overlap provides supporting detail, offers creator demonstrations, and preserves technical names and specifications in the pair. A technical name without an explanatory description receives cautious guidance to get the brand's explanation before claiming an effect. Price, Color and Size guidance uses only the supplied values. Decimal measurements and numeric commas are preserved.

These rules are deterministic approximations. They cannot reliably understand a proprietary technology, infer which benefit matters most, resolve conflicting claims, paraphrase nuanced technical evidence, judge emotional resonance, or guarantee a 1–3 second speaking time. Phase B should evaluate those qualities with bilingual examples and provider output checks. The mock can cycle through a finite set of alternatives. Full source points remain in Talking Points even when their titles are shortened; unusually long input can exceed the existing output limits and requires shortening.

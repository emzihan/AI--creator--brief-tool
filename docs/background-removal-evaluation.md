# Background removal evaluation — deferred

Initial evaluation: 2026-12-17. Automatic background removal was deferred by product decision on 2026-12-18. The application contains no removal model, worker, variant controls, or inference dependency. Existing Day 1/2.1 functionality is retained. No commit or push.

## Evaluated dependency and model

- `@huggingface/transformers` pinned to `3.8.1`, Apache-2.0. Its browser runtime uses `onnxruntime-web@1.22.0-dev.20250409-89f8206ba4`.
- `onnx-community/BiRefNet_lite-ONNX`, marked MIT by its publisher. Model repository revision at evaluation: `de15b22ba131738a16dff04aab8bdf8dc32e3ac1` (the exploratory requests used `main`). Any production integration must pin the verified revision.
- The published ONNX folder lists FP16 (~115 MB) and FP32 (~224 MB), with no quantized file. No third-party quantization was substituted.
- During evaluation, upstream license notices were retained. Those experiment-only notices were removed with the inference packages on 2026-12-18; the application no longer redistributes those libraries or model assets.
- Sources: https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/tree/main/onnx ; https://github.com/huggingface/transformers.js ; https://github.com/ZhengPeng7/BiRefNet/blob/main/LICENSE .

## Real inference findings

The standalone probe ran in local headless Chrome through Vite, outside the application workflow. Input was a local crop of the user's supplied shoe reference, not synthetic foreground/mask data. Image bytes were served only over localhost; remote requests downloaded public model/runtime assets. No user image was uploaded.

| Variant / backend | Result |
| --- | --- |
| FP16 / WASM, single thread | Model loaded in approximately 6.3 seconds in this run; execution rejected with runtime error `127873152`. No mask. |
| FP32 / WASM, single thread | Model loaded in approximately 8.3 seconds in this run; execution rejected with runtime error `127873152`. No mask. |
| FP16 / WebGPU | Adapter available with `shader-f16`; model loaded, but execution failed. WebGPU reported 17 storage buffers required versus the per-stage device limit of 8, followed by invalid compute-pipeline errors. No mask. |

The GPU probe confirmed float32 input dimensions `[1,3,1024,1024]`, matching the published preprocessing configuration. The numeric WASM error alone does not establish its root cause; no memory/performance diagnosis is claimed. These results apply to the tested library/runtime/browser stack, not all possible deployments.

The cached download mechanism is provided by Transformers.js where browser Cache API is available, but persistent cache reuse and usable segmentation quality were not verified because no successful inference was obtained. No model binaries are stored in the project or Git. Inference artifacts and raw logs are outside the repository.

## Stop condition and next step

The user's instruction requires pausing when real inference reveals significant compatibility or performance issues. The WebGPU limit failure and absence of a usable WASM result trigger that condition. There is no fake background removal, pixel-deletion fallback, or silent model substitution.

Recommended next step, pending approval: a bounded compatibility investigation using a newer Transformers.js/ONNX Runtime stack and checking adapter/device resource limits. Establish successful real segmentation before committing to browser support or implementing the application pipeline. If the same published graph remains incompatible, report that result before proposing another export/model.

Only the approved evaluation dependency, lockfile entries, this report, and license notices are added by this evaluation. pnpm skipped native build scripts for Node-specific transitive packages; browser probes did run. No native inference or external inference service was used.

## Existing application verification after dependency installation

- TypeScript: passed.
- Existing API/unit/contract suite: 57 passed.
- Production build: passed.
- Day 2.2 interaction/layout tests, processed-image quality checks and before/after PDF screenshots: not performed; feature integration is paused and no valid processed image exists.

## Follow-up investigation and deferral (2026-12-18)

The approved isolated follow-up used Transformers.js 4.3.2 with its bundled ONNX Runtime Web 1.31.0 development-build dependency. It exposed the original 1024×1024 WASM failure as `std::bad_alloc`. The adapter supported at most 10 storage buffers per shader stage; configuration could not satisfy the original export's larger operations.

A published MIT-licensed 512×512 BiRefNet Lite export (`studioludens/birefnet-lite-512`, revision `962e67969ec6acec9c19fab76acee4f5e22e990c`) produced cutouts of shoe and cosmetic-packaging photographs. The isolated tests measured approximately 3.8 seconds initialization, 1.2 seconds inference with WebGPU FP16, and 4.8 seconds inference with WASM FP16 on the tested local Chrome setup. Quality retained the overall product shapes and labels, with some edge softness/halo. An experimental worker also completed a local-only end-to-end preview/export check. These results do not establish general browser compatibility or production readiness; the complete experimental integration was never approved by manual QA.

The product decision is to defer all automatic AI background removal to the Real AI Integration phase. The experiment's dependency, lockfile additions, worker, variant state/asset-management code, removal controls, inference-specific Vite configuration, tests, and unused license files have been removed. No model binaries were included in Git. No inference runs or model downloads are part of the current application.

Retained scope: non-destructive alpha-bound trimming of user-uploaded PNGs, proportional opaque-image containment, and collision-checked transparent-image overlap in the existing single-page PDF layout. Original uploaded image blobs and the existing per-brief persistence model are unchanged. Any future removal implementation requires a separate product/dependency decision.

# Iteration 11 — preserve legacy reservation envelopes

Baseline ca13797602a905f93fa28ccd5881843707ac5dc9; candidate 12dcf6920ac3b460cd88149b758ddd61abeacd81, based on the integrated r10 branch merged with latest main. No new structural recipe count: 38 settlement recipes and 16 legacy recipe IDs, 221 assigned homes; IDs still require normalized structural and independent visual evaluation.

The prior integration changed legacy reservation cells and rerouted new settlement plans. This iteration reconstructs the old opened gable/roofless prism geometry with unprinted cards only during inventory, reserves its original world envelope **and** the actual new geometry, then disposes the temporary geometry. No hidden scene meshes retained. Port print options are obtained once per original home to preserve the harness seed counter. Reused one shadow material and extended unfolded shadow batching to heartland homes. Setup initially failed on missing local Git identity; configured identity in the isolated repository. Patch script's final optional cleanup targeted an already-absent import and aborted; verified the six intended file changes and ran checks on those.

## Exact planning audit

- Cell mask before new planning: 47600 cells, zero differences. SHA256 both: 4f9304e8364076d5fa2b3c9a73b04b6d29e206f75b8a91f0f824d5be3432bed9.
- Full generated plan JSON deep equality: True; 255 buildings, 555 residents, 60 farms, 33 freight vehicles. This establishes same-seed new-plan preservation, not all dynamic legacy collision safety.
- 56/56 unit tests, 103 JS modules, 385 local import edges, JS syntax check passed; independent audit of 315 parcels and 555 residents returned no listed violations. No browser or request errors in the matched captures.
- Port proxy audit: 16 opened proxies, zero original active casters; restart closed: zero proxies, 94 original active casters; maximum world-space component error 2.39e-7. Rural shadow batching is not separately verified over all animation states.

## Matched renders
SwiftShader, seed 12345, 960×540, DPR 1, 12 samples per shot, baseline first; nearest-rank P95 is maximum at n=12. Draws/triangles median. Submission plus gl.finish, not physical GPU FPS.

| Shot | P50 ms | P95 ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| overview | 105.2 → 106.7 | 160.7 → 137.9 | 8528 → 8359 | 1651795 → 1659169 |
| heartland | 29.4 → 37.35 | 87.8 → 54.9 | 2490 → 2142 | 676937 → 679899 |
| west | 22.35 → 30.75 | 46.4 → 58.3 | 852 → 824 | 456850 → 457862 |
| port-homes | 25.25 → 32.35 | 31.3 → 52.2 | 1995 → 1686 | 535424 → 539030 |
| volcano | 22.25 → 31.0 | 38.5 → 56.7 | 923 → 872 | 323505 → 325219 |

## Visual and disposition
Implementation-side contact sheet reviewed: roofless island shells now closed, port compounds and facade layouts differ, but black roof prints still dominate; central brown thatch and west orange roofs remain visually repetitive. Overview composition remains close to baseline. No independent reviewer or all-eight-region rubric evidence.

Overview P50 nearly unchanged and P95 improves, draw calls decline across all sampled views, but close-view P50 regressions exceed transitional 1.11x gate. Port/volcano/west P95 also exceed 1.20x. Single ordered pair, not ABBA; no physical GPU access (render device not accessible by current account), full 150s tour, dynamic collision and independent art assessment remain open. No world-code promotion to main and no 9/10 claim. Next prioritize opaque color-pass draw batching/atlas reuse for legacy homes without lowering default quality, reverse-order comparisons, and preserve exact plan while improving region-specific material and geometry.

## Reproduce
In disposable worktrees at the two SHAs, instrument each app/src/world/legacy-inventory.js return object with `qaMask:Array.from(grid.cells).join('')` (only temporary QA code). Run [render script](iteration-11-render.py) with `PAPERCRAFT_QA_SAMPLES=12` and Chromium headless shell path via `CHROMIUM_EXECUTABLE`, passing each worktree's app directory and output directory. Compare legacy-mask.txt and plan.json byte/deep equality. Run candidate tools/qa/audit-living-plan.mjs and audit-residential-shapes.mjs on candidate plan.json.

[Comparison](iteration-11-comparison.json) · [Mask](iteration-11-legacy-mask.txt) · [Audit](iteration-11-audit.json) · [Assignment](iteration-11-residential.json)
- overview: [before](iteration-11-base-overview.jpg) / [after](iteration-11-candidate-overview.jpg)
- heartland: [before](iteration-11-base-heartland.jpg) / [after](iteration-11-candidate-heartland.jpg)
- west: [before](iteration-11-base-west.jpg) / [after](iteration-11-candidate-west.jpg)
- port-homes: [before](iteration-11-base-port-homes.jpg) / [after](iteration-11-candidate-port-homes.jpg)
- volcano: [before](iteration-11-base-volcano.jpg) / [after](iteration-11-candidate-volcano.jpg)

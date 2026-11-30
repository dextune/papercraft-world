# Iteration 10 — integrated housing candidate

Baseline 5813eaa5053989caf91d560dbd92bdcbf2015498; rendered candidate 89383a995a7624d766c4b9f02285c8855aeea076. Integrates r9 settlement, r7 port masses and unfolded shadow batching, r8 rural and volcanic forms; r8 preserves default gable geometry/cache keys. No newly invented recipe count. Added actual port anchor tags. 56 unit tests, 102 modules, 379 import edges. Initial residential audit failed because its tool was absent; restored the r9 tool and reran without changing app code.

Actual legacy inventory: {'legacy-port-home': {'instances': 16, 'types': {'quay-cottage': 2, 'merchant-tower': 3, 'artisan-house': 3, 'canal-terrace': 3, 'stepped-annex': 3, 'paired-wharf': 2}, 'nearestSame': 0}, 'legacy-volcano-home': {'instances': 6, 'types': {'ash-court': 1, 'watch-house': 2, 'tiled-cottage': 1, 'clipped-stone-home': 1, 'beacon-home': 1}, 'nearestSame': 0}, 'legacy-heartland-home': {'instances': 14, 'types': {'long-thatch': 2, 'crooked-croft': 4, 'loom-house': 4, 'low-byre': 2, 'granary-home': 2}, 'nearestSame': 0}}. Settlement: 38 assigned recipes, nearest same [0, 185]. Recipe IDs are not normalized structural signatures; some may be visually similar.

Plan keys changed: ['districts', 'buildings', 'residents', 'before', 'after', 'farms', 'frontierParcels', 'freight']; counts {'buildings': [255, 255], 'residents': [555, 555], 'farms': [60, 60], 'freight': [33, 34]}; reserved legacy cells [5596, 5588]. Independent new-plan audit: {'parcels': 315, 'residents': 555, 'terrainViolations': [], 'parcelOverlaps': [], 'invalidFieldShapes': [], 'invalidFieldExtensions': [], 'invalidResidentReferences': [], 'sampledOtherNewBuildingCrossings': []}. This does not validate legacy dynamic collision or preserve the previous plan.

## Matched renders

SwiftShader, seed 12345, 960×540 DPR 1, eight samples per shot, baseline first; P95 is the maximum at n=8. Submission plus gl.finish, not physical GPU FPS.

| Shot | P50 ms | P95 ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| overview | 92.3 → 114.65 | 123.9 → 156 | 8529 → 8501 | 1651808 → 1658378 |
| heartland | 32.75 → 42.8 | 40.8 → 66.2 | 2479 → 2300 | 676565 → 679465 |
| west | 22.95 → 23.6 | 32 → 32.4 | 850 → 856 | 456627 → 457495 |
| port-homes | 28.85 → 41.75 | 49.6 → 50.2 | 2001 → 1864 | 535448 → 539362 |
| volcano | 21.45 → 22.55 | 25.2 → 41.9 | 923 → 908 | 323483 → 325449 |

Zero browser/request errors on both runs. Full frame timing regression in several views.

## Implementation-side visual review

Matched five-shot contact sheet inspected: volcanic open shells now have red roofs; port houses show distinct compound masses and lit storeys, but nearly all roof prints remain dark. Central crofts have different roof forms yet large brown roofs still dominate; west has subtle silhouette changes and repetitive orange roof prints and roads. Overview difference remains subtle. No independent visual assessment.

## Disposition

Candidate branch only; no world code promotion. Actual GPU permissions, full tour, legacy occupancy/route preservation, collision and independent all-region review remain unresolved. Next: preserve old authored home reservation envelopes separately from visual geometry, compare exact cell masks, then optimize and repeat ABBA timings and tour. No 9/10 claim.

[Comparison](iteration-10-comparison.json) · [Audit](iteration-10-audit.json) · [Assignment](iteration-10-residential.json) · [Reproduction](iteration-10-render.py)
- overview: [before](iteration-10-base-overview.jpg) / [after](iteration-10-candidate-overview.jpg)
- heartland: [before](iteration-10-base-heartland.jpg) / [after](iteration-10-candidate-heartland.jpg)
- west: [before](iteration-10-base-west.jpg) / [after](iteration-10-candidate-west.jpg)
- port-homes: [before](iteration-10-base-port-homes.jpg) / [after](iteration-10-candidate-port-homes.jpg)
- volcano: [before](iteration-10-base-volcano.jpg) / [after](iteration-10-candidate-volcano.jpg)

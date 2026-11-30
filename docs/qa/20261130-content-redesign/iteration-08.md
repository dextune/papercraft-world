# Iteration 08 — rural and volcanic legacy homes

Baseline 0fab25bcacf96130dc08eb3e2d8466dcbb4be910; independent candidate 7bc97776f971f2e8e49c2fdef4677fb56494eee0 (content-redesign-r8), not cumulative with earlier port or living-settlement branches. Five heartland roof/mass/storey recipes and five island roof/footprint/storey recipes; deterministic nearest-same-type distance assignment, without changing placement RNG consumption. Volcano previously passed an unsupported gable roof option to prismFold (which supports flat/pyramid/none); this candidate gives it real roofs. Shared folded-box default gable points and cache keys remain unchanged. The footprint unit test checks nominal recipe bounds, not full opened world collision; roof thickness and changed legacy occupancy require review.

49 unit tests; 99 JS modules, 374 import edges. Independent new-plan audit in JSON; changed plan keys: ['after', 'before', 'buildings', 'districts', 'farms', 'freight', 'frontierParcels', 'residents']. Runtime named home counts: {'legacy-volcano-home': {'instances': 6, 'types': {'ash-court': 1, 'watch-house': 2, 'tiled-cottage': 1, 'clipped-stone-home': 1, 'beacon-home': 1}, 'nearestSame': 0}, 'legacy-heartland-home': {'instances': 14, 'types': {'long-thatch': 2, 'crooked-croft': 4, 'loom-house': 4, 'low-byre': 2, 'granary-home': 2}, 'nearestSame': 0}}. Baseline tags absent; do not claim a measured baseline nearest-neighbor ratio. Recipe counts are not an independent normalized structural signature inventory.

## Matched rendering
SwiftShader, 960×540 DPR 1, fixed seed 12345, same driver and shot parameters, baseline then candidate, 12 samples each; nearest-rank P95 (max at this sample size). Submission plus gl.finish, not presented FPS.

| Shot | P50 ms | P95 ms | Draw calls P50 | Triangles P50 |
|---|---:|---:|---:|---:|
| overview | 106.15 → 113.25 | 130.7 → 169.2 | 8528 → 8609 | 1.6518e+06 → 1.65248e+06 |
| heartland | 43.05 → 34.65 | 59.6 → 63.4 | 2490 → 2517 | 676937 → 677561 |
| volcano | 28.2 → 34.95 | 41.4 → 43.9 | 923 → 974 | 323505 → 323981 |

Browser/request errors: baseline 0, candidate 0.

## Visual review
Implementation-side review of matched screenshots: the heartland's thatch roofs and height profiles vary, but nearby cream settlement houses remain repetitive and the overall scene is only modestly changed. Volcano baseline visibly has six open-topped wall shells; candidate replaces these with actual red roofs including pyramidal and clipped forms, with distinct heights. The close-up demonstrates a real bug fix and local variety, not whole-world art acceptance. Legacy reserved cells decline 5596 to 5593; the generated plan changes districts/buildings/residents/farms and freight count rises 33 to 34, so preservation is not established. Independent new-plan audit alone does not authorize promotion. No independent visual reviewer.


## Disposition
Candidate only; no main world-code promotion. GPU device permissions unavailable; full tour, dynamic legacy collision, all-region independent art review and robust performance gates remain unresolved. First local commit attempt failed due to missing repo-local git identity, then retried using previous automation identity; no source change in retry. Next: resolve any occupancy deltas, verify geometry bounds and folding, improve actual compound house masses and facades and integrate independently validated candidates. No 9/10 claim.

[Baseline heartland](iteration-08-base-heartland.jpg) · [Candidate heartland](iteration-08-candidate-heartland.jpg) · [Baseline volcano](iteration-08-base-volcano.jpg) · [Candidate volcano](iteration-08-candidate-volcano.jpg) · [Baseline overview](iteration-08-base-overview.jpg) · [Candidate overview](iteration-08-candidate-overview.jpg) · [comparison](iteration-08-comparison.json) · [audit](iteration-08-audit.json).

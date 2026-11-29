# Iteration 09 — exact irregular field search pruning

Baseline: d4e8778570819f7f7ad21e001867e1bf3acc2034. The prior irregular crop search was the largest living-world planning stage (605 ms). Cache immutable adjacency, candidate pairs and district distance; recompute connected free component sizes after every reservation. A component's size and the configured cell cap bound the best possible score for each candidate. Discard only candidates that cannot beat the incumbent, preserving the original tie order and access route checks. Cells are consumed monotonically; no terrain or occupancy semantics changed.

| Metric | Iteration 08 | Iteration 09 |
|---|---:|---:|
| District candidates | 14 | 14 |
| Homes | 164 | 164 |
| Facilities | 60 | 60 |
| Residents | 492 | 492 |
| Farms / assigned workers | 50 / 50 | 50 / 50 |
| Occupied / fixed denominator u² | 9208 / 13984 | 9208 / 13984 |
| Provisional coverage | 65.85% | 65.85% |
| Building batch meshes | 20 | 20 |
| Console/request errors | 0 | 0 |
| Browser irregular field stage (one run) | 605 ms | 217 ms |
| Browser build (one run) | 13654 ms | 12050 ms |
| Paired isolated CPU benchmark median | 350.4 ms | 147.7 ms |

**57.8% lower median CPU planning time (2.37x speedup).** Nine measured alternating-order paired trials after warmup on Technobot, Node v24.22.1; exact SHA-256 of stats, plan, occupancy and reservation records is identical for all 20 executions. An earlier seven-pair run during browser capture also preserved the digest and reduced the median from 427.6 to 261.5 ms; the final nine-pair run was measured after capture ended. No claim that startup or FPS improved by the CPU stage's speedup. Browser timings are single observations, not repeated startup measurements.

Reproduce the paired benchmark from this repository root (the compressed real pre-stage fixture is captured via temporary browser-only instrumentation, which is not part of the production code):

```sh
git show d4e8778:app/src/world/irregular-fields.js > app/src/world/irregular-fields-reference.mjs
node tools/qa/bench-irregular-fields.mjs tests/fixtures/living-world/iteration-08-pre-irregular.json.gz app/src/world/irregular-fields-reference.mjs 9
rm app/src/world/irregular-fields-reference.mjs
```

Fixture SHA-256 (uncompressed): 162d6bad077a83a6f0cc96f806fe2c31ab0abf2aa1b6880af55f70cd593638d5. Full actual browser plan (including all routes, plots, residents, IDs, district data) equals iteration 08 exactly. The new frozen real-world regression test pins the exhaustive planner's digest. All 25 unit tests, static module checks and actual plan audit (274 parcels, 492 residents) pass. Chromium/SwiftShader 960×540, fixed capture mode, overview and central screenshots visually inspected; mean absolute RGB difference per channel versus prior screenshots less than 0.61/255, not bitwise pixel equality. No new geometry or material introduced.

Remaining: 16 additional homes at minimum, five served road components, 4,147u² free and several unreachable clusters, legacy inventory/semantic coverage, facility differentiation, logistics, actual GPU/full-tour FPS and P95 verification. This iteration intentionally focuses on startup cost and preserves content, not increasing count or inflating coverage. GPU render device remains inaccessible to current SSH user; software timing is not a GPU performance pass.

Evidence: [overview](iteration-09-overview.jpg), [central](iteration-09-central.jpg), [metrics](iteration-09.json), [audit](iteration-09-audit.json), [paired benchmark](iteration-09-benchmark.json).

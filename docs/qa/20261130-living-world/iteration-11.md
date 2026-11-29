# Iteration 11 — access-first settlement planning

Baseline: d625e913f4586ec557fa83deea1f4a078d396d60. Previous post-placement scans could not find another reachable 2×2 parcel. Instead of further reducing plot sizes, reserve eight audited frontier access spurs **before** settlement and agriculture placement. Their routes are computed on the real legacy occupancy, not drawn through it. Each uses only safe FREE/ROAD cells, joins a registered road and counts toward a hard 200-cell budget. The plan and ground print share the same path data. A pure living-plan module is now used both by the browser and by offline experiments.

| Metric | Iteration 10 | Iteration 11 |
|---|---:|---:|
| District candidates | 14 | 14 |
| Homes | 164 | 185 |
| Facilities | 60 | 70 |
| Residents | 492 | 555 |
| Farms / workers | 50 / 50 | 50 / 50 |
| Occupied / fixed denominator u² | 9208 / 13984 | 9444 / 13984 |
| Provisional coverage | 65.85% | 67.53% |
| New road area u² | 629 | 791 |
| Free area / reachable free u² | 4147 / 531 | 3749 / 613 |
| Served road components / split hubs | 5 / 5 | 5 / 4 |
| Buildings / batch meshes | 224 / 20 | 255 / 25 |
| Console/request errors | 0 | 0 |
| One-run browser build ms | 12284 | 11903 |
| Unit tests | 27 | 29 |

## Controlled experiments
The fixture-based sweep reconstructs the original pre-development legacy reservations using the frozen browser fixture and the original terrain/roads/fields. Mask 0 reproduces iteration 10's counts and area; each single spur, cumulative combinations, and the all-eight combination were measured (14 cases). The single-spur trials which reduced farm counts were rejected. Six spurs reached 180 homes/69 facilities/51 farms; eight reached 185/70/50 and the largest occupied area, so the latter was adopted. All eight spurs reserve 196 initially free cells; final new-road area is 791u² (162u² above iteration 10). Roads are explicitly excluded from coverage. An extra post-placement scan added no buildings and was removed; the two actual browser plans are exactly equal with and without this scan.

Reproduction:
```sh
node tools/qa/trial-access.mjs 0 1 2 4 8 16 32 64 128 15 31 63 127 255
python3 tools/qa/check-modules.py
node --test tests/unit/*.test.mjs
```

## Verification
29 unit tests, 85 modules / 347 local imports, no dependency cycles. Real browser-generated plan audit: 305 parcels, 555 residents, zero sampled terrain violations, overlaps, invalid field shapes, invalid references, or sampled crossings of other new building footprints. All 255 buildings and 50 farms have registered road access; this is local access, not proof of a unified transport network. All 50 farms have workers. The legacy inventory and original 675 hinge pieces match iteration 10 exactly; offline validation confirms no original non-free cells were overwritten. Generated parcels and assignments are intentionally replanned, not claimed coordinate-identical to the prior generated plan. Overview and central close-up captured at the same Chromium/SwiftShader 960×540 test/capture settings; candidate inspected against iteration 10. More frontier buildings are visible, but much of the northern landscape remains open. Existing renderer still uses 17 facility archetypes; no claim of complete 60+ variants.

Frontier road reservation took 14ms in this run. Build time change -3.1% relative to iteration 10 is only a single software-render observation. The actual GPU render device is not readable by the SSH account; FPS, median/P95, full-tour, and legacy/dynamic-object collision gates remain unverified. Provisional area still uses the same 1u raster and legacy occupancy heuristic, not the final semantic coverage measure.

## Remaining
Numerical home/facility/resident/farm targets now fall within their ranges. The fixed-denominator 90% threshold still requires 3142 additional occupied u² (rounded up); area is not to be inflated via roads or scatter. Five road components remain separated; four hubs span multiple components. Continue with actual bridge/rail/ferry access, precision legacy footprint classification, functional plazas/production/logistics, and GPU performance validation. Confirm settlement candidates against full settlement semantics before completing R4-08.

Evidence: [overview](iteration-11-overview.jpg), [central](iteration-11-central.jpg), [metrics](iteration-11.json), [audit](iteration-11-audit.json), [access trials](iteration-11-access-trials.json).

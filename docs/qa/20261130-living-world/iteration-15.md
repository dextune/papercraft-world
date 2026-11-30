# Iteration 15 — additive cultivation and resident-route protection

Baseline: c163333a0c5a928b3229e268a11d7700c5557786. The largest vacant clusters remain disconnected from safe road access; do not claim those clusters as development. Use the small reachable remnants and the land adjoining existing working farms instead. No denominator change, road-area credit, or ornamental scatter.

## Implementation and rejected trial
- Add ten staffed, connected irregular fields (68 u²), reaching the upper limit of 60 farms.
- Expand four existing staffed fields by 53 u² of contiguous safe cells. Keep their original footprints, gates, workers and crop identity; require compact attachment and bounded area and distance. Print actual cultivated cell unions onto the existing ground texture.
- Preserve all existing 30 freight deliveries, their routes and phases; append three additional independently conflict-checked deliveries in the same two instanced meshes.
- First trial added 73 u² of supplemental fields but overlapped 11 previous residents' sampled routes. Reject that trial. The adopted planner protects existing route segments with exact conservative segment/AABB clearance (0.22u) without changing occupancy or the denominator. Also protect newly assigned routes during expansion.
- Reassign exactly ten previously non-farm adults; reject the supplemental pass if any new farm cannot be staffed.

## Matched results

| Metric | Iteration 14 | Iteration 15 |
|---|---:|---:|
| Provisional meaningful occupied area / fixed denominator | 9444 / 13984 | 9565 / 13984 |
| Provisional coverage | 67.53% | 68.40% |
| Homes / facilities / residents | 185 / 70 / 555 | 185 / 70 / 555 |
| Farms / workers | 50 / 50 | 60 / 60 |
| Freight vehicles / receivers | 30 / 14 | 33 / 16 |
| Freight route distance | 639u | 697u |
| District candidates / served road components | 14 / 5 | 14 / 5 |
| New-road area | 791u² | 791u² |
| New building / freight batching | 100% / 100% | 100% / 100% |
| Unit tests | 39 | 42 |
| Console / request errors | 0 / 0 | 0 / 0 |

Actual browser plans are deterministic across two builds per revision. All 255 buildings, the original 50 farm records except additive extension cells, all 30 prior freight records, and 545 resident records are identical. Independent audit sampled 79,313 points along old resident routes with clearance and found no added-field intersections. The other ten residents receive new farm jobs. The 315 parcels and 555 residents pass the independent terrain, overlap, connected field shape/extension and reference/crossing audit. Frozen actual-world fixture tests verify preservation of every non-free grid cell, the eligibility mask, all prior freight, and the full freight spacing/clearance audit.

## Performance and limitations

Technobot Chromium headless SwiftShader, 960×540 DPR 1, fixed seed and test/capture flags. Two separate browser runs per revision in ABBA order, three samples per shot per run. No reduction in image quality or render resolution.

| Submission + gl.finish wall-time median (6 samples) | Before | After |
|---|---:|---:|
| Overview | 86.25ms | 92.85ms |
| Port | 42.40ms | 46.30ms |
| West | 28.85ms | 31.05ms |
| Overview draw calls (median) | 8515 | 8517 |
| Port draw calls (median) | 3572 | 3573 |
| West draw calls (median) | 1105 | 1105 |
| Initial build (median of two) | 13070ms | 15585.5ms |

Wall-time medians increase 7.7%, 9.2%, 7.6%, within the 1.11× comparison threshold for these sampled software timings. The first candidate build took 18258ms, the repeat 12913ms; build-time variance is large and the two-run median rises 19.2%. Supplemental planning and expansion took 178ms and 9ms in the first candidate. No startup speedup claimed. Actual GPU presentation FPS, P95, 720p/1080p and full-tour gates remain unverified. Six samples per shot are not a robust P95 measurement. Visually inspect matched overview and west captures: crop rows extend into previously empty parcels while earlier buildings and landmarks remain. This is not full-world visual acceptance.

## Reproduction and evidence

- `node --test tests/unit/*.test.mjs`
- `python3 tools/qa/check-modules.py`
- `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-render-perf.py /path/to/app /tmp/render-qa --west` (run against separate baseline and candidate app directories).
- `node tools/qa/audit-living-plan.mjs /tmp/candidate/plan.json`
- `node tools/qa/audit-supplemental-fields.mjs /tmp/baseline/plan.json /tmp/candidate/plan.json`

[Raw metrics](iteration-15-metrics.json), [plan audit](iteration-15-audit.json), [preservation audit](iteration-15-preservation.json), [overview](iteration-15-overview.jpg), [west before](iteration-15-west-before.jpg), [west after](iteration-15-west.jpg), [port](iteration-15-port.jpg).

Next: the fixed denominator still requires at least 3021 additional meaningful u² to meet 90%. Do not add more farm records past 60. Prioritize exact legacy footprint/semantic auditing and physically valid inter-hub connections, then meaningful production/public facilities or yards in larger reachable vacant clusters. Full dynamic legacy collision and GPU performance verification remain open.

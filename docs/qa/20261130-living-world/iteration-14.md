# Iteration 14 — route-swept resident chunks and shadow refresh

Baseline: ba52f7b2e41a7b55d2f55a1b4b85f5b73c945843 (the user's preceding rendering optimization). Independent Technobot clone and tmux session; no forced push. Continue the explicit interactive-performance priority before further density expansion.

## Implementation
- Absolute-time resident schedule precomputes segment lengths/headings and rest poses, and writes to a reusable output rather than allocating objects on every frame. Original sequential corner/tie behavior preserved.
- Only the 555 known-route residents are partitioned into 13 conservative 48u route-midpoint batches, each bound encloses its entire route and animated body. 299 legacy folk (including externally moved ship crews) retain original behavior and batches.
- Add a render hook after camera placement. For a chunk outside both camera and the shadow frustum on a shadow-refresh frame, skip pose evaluation, matrices and uploads. Reentering chunks evaluate the exact absolute clock immediately. Three's own frustum culling uses the same immutable swept bounds.
- Fix automatic-tour shadow anchor: previously the scene refit shadows every frame once the camera moved more than 2u away from the initial target, overriding the prior 15Hz live refresh policy. Record the new anchor on actual refit. Capture and manual stepping keep full shadow refresh.

## Verification
| Metric | Baseline | Iteration 14 |
|---|---:|---:|
| CPU schedule/assignment, 333,000 poses (9 alternating paired runs, median) | 82.74ms | 43.50ms |
| Resident matrix writes, west/tour shot | 555 | 339 |
| Resident matrix writes, port | 555 | 438 |
| Shadow refreshes during 12 live automatic-tour RAF callbacks | 12 | 3 |
| Draw calls, overview / port (median) | 8491 / 3554 | 8515 / 3572 |
| Triangles, overview / port (median) | 1652646 / 1026832 | 1652310 / 1010272 |
| Submission + gl.finish wall ms, overview / port (median of 3) | 121.2 / 58.1 | 80.2 / 53.7 |
| Build (single sample) | 13683ms | 12296ms |
| Houses / facilities / residents / farms | 185 / 70 / 555 / 50 | 185 / 70 / 555 / 50 |
| District candidates / served road components | 14 / 5 | 14 / 5 |
| Occupied area / fixed denominator | 9444 / 13984 | 9444 / 13984 |
| Provisional coverage | 67.53% | 67.53% |
| Unit tests | 37 | 39 |
| Console/request errors | 0 | 0 |

CPU schedule median fell 47.4%; all 333,000 real-route samples exactly match the reference. Browser audit used the actual generated plan, same seeded RNG, 960×540, DPR 1, fixed-size live mode, six snapshots covering overview, port, west, central, returning to port, and automatic camera cut. Plans are exactly identical. Every active resident's rendered matrix exactly matches the baseline (max error 0). West/tour excludes 216 of 555 residents from matrix updates (38.9%); port excludes 117 (21.1%). All residents remain in the simulation model. Existing buildings and freight retain 100% batching; all scheduled residents remain instanced. The slight draw-call increase is the cost of splitting the previously global instance batch; close-up geometry submission falls. Image JPEG per-channel MAE: 0.000432/255 overview and 0.000613/255 port, effectively unchanged in these two captures.

Technobot's GPU device is not readable by the SSH account. Browser comparison uses Chromium SwiftShader at 960×540, test/capture for fixed high-quality render timings, three samples per shot. Timing is noisy, software-rendered and not presentation FPS; actual GPU FPS/P95, 720p/1080p and complete 150s tour gates remain open. The live shadow count is an observed sample, not a guaranteed FPS improvement. Build timings are single samples. 305 parcels and 555 residents pass the independent terrain/overlap/reference/crossing audit; full legacy/dynamic collision verification remains open. No coverage or road-network improvement claimed.

## Reproduce
- `node --test tests/unit/*.test.mjs`
- `python3 tools/qa/check-modules.py`
- `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-resident-chunks.py /path/to/baseline/app app /tmp/resident-chunks`
- `node tools/qa/bench-residents.mjs /path/to/baseline/app/src/systems/population/resident-schedule.js /tmp/resident-chunks/plan.json`
- `node tools/qa/audit-living-plan.mjs /tmp/resident-chunks/plan.json`
- `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-render-perf.py app /tmp/render-perf` (repeat for baseline).

Evidence: [metrics](iteration-14-metrics.json), [audit](iteration-14-audit.json), [overview](iteration-14-overview.jpg), [port](iteration-14-port.jpg).

Next: refine conservative legacy occupancy and meaningfully connect existing hubs, then expand real usable land while preserving these rendering gains. Unresolved fixed-denominator coverage needs at least 3142 additional occupied u² to reach 90%; semantics of legacy occupancy still need review. Do not mark the global quality gate passed.

# Iteration 13 — periodic freight track cache and conservative broad phase

Baseline: 2cdd7e07a6584ee65c0e6529e96c36487544262e. Resume the previously uncommitted candidate in an independent clone of the same verified remote main. Sample each route once per candidate; try exact cyclic sample offsets instead of re-evaluating schedules, and reject distant swept bounding boxes before checking paired positions. The original independent clearance/spacing audit remains unchanged.

| Metric | Iteration 12 | Iteration 13 |
|---|---:|---:|
| CPU freight planner median (11 interleaved paired runs) | 152.56ms | 21.91ms |
| Browser freight stage (one run) | 206ms | 48ms |
| Browser build (one run) | 12624ms | 12032ms |
| Homes / facilities / residents | 185 / 70 / 555 | 185 / 70 / 555 |
| Farms / workers | 50 / 50 | 50 / 50 |
| Freight vehicles / receivers | 30 / 14 | 30 / 14 |
| Occupied / fixed denominator | 9444 / 13984 | 9444 / 13984 |
| Provisional coverage | 67.53% | 67.53% |
| Served road components | 5 | 5 |
| New building / freight batching | 100% / 100% | 100% / 100% |
| Unit tests | 32 | 33 |
| Console/request errors | 0 | 0 |

CPU median reduction 85.64%, speedup 6.96x. Same frozen fixture, alternating reference/candidate execution order; exact stats and delivery digest 42f01207e457ba6d5e5bcba06bc58c940c2be1147d8d7411571dcc9c57e0d086; no grid mutations. The complete actual browser plan (including freight) exactly matches iteration 12; canonical JSON SHA-256 6e6eb04b2f6062a2adc670a5cc450367917a8f74e18b61b278375b675f3b3a13. 305 parcels, 555 residents pass the terrain, overlap, shape, reference and crossing audit. All 33 tests and 88-module static checks pass. New test checks every half-second sample offset on multiple orthogonal routes and paired conflict equivalence; non-aligned phase rejected. Actual browser freight matrix checks: 27 loaded and 153 empty, maximum position error 0, yaw error 1.6081226496766364e-16, cargo error 0. Chromium SwiftShader 960×540, matching previous test/capture flags. No console or request errors. GPU render device exists but account lacks read access; no GPU FPS/P95 or full tour acceptance claimed. Startup measurements are single runs, not a statistical baseline. No claim that dynamic legacy collisions or global hub connectivity pass.

Reproduce: check out baseline into a separate directory and run `node tools/qa/bench-freight.mjs /path/to/baseline/app/src/world/freight-planner.js 11`, `node --test tests/unit/*.test.mjs`, `python3 tools/qa/check-modules.py`, and `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-freight.py /tmp/freight-qa`.

Next: refine legacy occupancy and legally connect separated hubs, then expand meaningful facilities on reachable land. Final semantic coverage, dynamic collision and GPU/full-tour gates remain open.

Evidence: [benchmark](iteration-13-benchmark.json), [metrics](iteration-13.json), [audit](iteration-13-audit.json), [freight clock](iteration-13-freight.json), [overview](iteration-13-overview.jpg), [central](iteration-13-central.jpg), [freight close-up](iteration-13-freight-close.jpg).

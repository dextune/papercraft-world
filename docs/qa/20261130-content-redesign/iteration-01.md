# R1 — regional residence silhouettes (candidate, not accepted)

Baseline: 7bf111e35923a27cc4e4c4964df60ebed6420e86.
Candidate: [9e023f86feb6c9c8bf04ee74d7b76b424d3bcb47](https://github.com/dextune/papercraft-world/commit/9e023f86feb6c9c8bf04ee74d7b76b424d3bcb47), branch [content-redesign-r1](https://github.com/dextune/papercraft-world/tree/content-redesign-r1). No candidate application code is on main. Continue from this exact candidate or revise its geometry; do not duplicate the work.

## Implementation and verification
- 16 authored two-mass residential forms across all eight settlement regions. Roof profiles include gable, stepped, hip, gambrel, saltbox, shed, flat, clerestory and pyramid; same atlas and 32u chunk batching. No palette-only new type count.
- Deterministic nearest-same-form distance selection. 185 houses use all 16 IDs, 70 facilities retain their 17 existing semantic types. Candidate local nearest same-form rate 15/185 (8.11%); within-region dominant form share 50–60%. Baseline houses share the same primary gable roof grammar with minor height/chimney variation. This is a topology-level diagnostic, not a normalized visual duplicate score.
- Matched full generated plan JSON identical (255 buildings, 315 parcels, 555 residents, 60 farms, 33 freight vehicles). Independent audit: no terrain, parcel overlap, field shape/extension, resident reference or sampled other-new-building crossing violations. 47 unit tests passed, 98 JS modules/372 local edges passed. No browser or HTTP request errors. New geometric faces finite/nondegenerate and confined within footprint; entrance-facing primary wall preserved. These tests do not prove absence of all 3D visual intersections, legacy collision or complete tour correctness.

## Performance and decision
Technobot headless Chromium SwiftShader, seed 12345, 960x540 DPR 1, same capture flags and camera protocol, three samples per shot; wall time includes submission and gl.finish. Not actual GPU FPS. Do not treat three samples as a P95 test.

| Metric | Baseline | Candidate |
|---|---:|---:|
| Overview median ms | 81.9 | 90.3 |
| Port median ms | 40.7 | 45.1 |
| West median ms | 23.8 | 26.8 |
| Overview draw calls | 8528 | 8528 |
| Port draw calls | 3486 | 3485 |
| West draw calls | 958 | 958 |
| Overview triangles | 1651806 | 1655866 |
| Building meshes / vertices | 25 / 19398 | 25 / 26538 |
| Atlas tiles | 84 | 84 |
| Build ms (single run) | 12611 | 16653 |

West +12.6% exceeds 1.11x transitional median gate; single startup +32.1% exceeds initial 1.25x target. Overview triangles +0.25%, no new batch draws. A warmed 15-sample retest of baseline alone was highly unstable (overview median 113.8ms, port 44.4ms with up to 5220.5ms stall, west median 1189.2ms); interrupted candidate retest rather than asserting performance. Cause unestablished; raw baseline retest retained. Need isolated repeated matched ABBA and hardware GPU verification. No main merge of candidate yet.

## Visual review
Matched overview/port/west captures inspected. Port east-side houses have more prominent vertical and stepped forms, west shows different side masses; unchanged legacy dark-roof rows and straight plots dominate composition. At overview scale differences are modest. Similar facades, two forms per region, repeated orientation and existing uniform streets remain. No independent all-region contact sheet or 9-point scores. Next: capture all eight close regional shots and individual silhouettes; remove roof/wing intersections if present; refine forms and texture roles, redesign region layout with safe intentional open space, revisit performance and only then promote candidate.

Evidence: [metrics](iteration-01-metrics.json), [plan audit](iteration-01-audit.json), [residential proximity audit](iteration-01-residential-audit.json), [overview](iteration-01-overview-comparison.jpg), [port before](iteration-01-before-port.jpg), [port candidate](iteration-01-candidate-port.jpg), [west before](iteration-01-before-west.jpg), [west candidate](iteration-01-candidate-west.jpg).

Reproduce candidate unit and static checks; `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-render-perf.py app /tmp/qa --west`; `node tools/qa/audit-living-plan.mjs /tmp/qa/plan.json`; `node tools/qa/audit-residential-shapes.mjs /tmp/qa/plan.json`. Experimental retest: `python3 tools/qa/browser-quality-benchmark.py app /tmp/run.json` (not accepted as stable).

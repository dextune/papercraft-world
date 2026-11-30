# R2 — indexed paper faces, preliminary matched pair

Baseline 0ab73af0d0652490affc7d68e6ce4bea573228fb; [candidate e870243](https://github.com/dextune/papercraft-world/commit/e87024357ab715892bcbc2e9aa0ec3e30660dd32) on content-redesign-r1. Retains R1's 16 residential forms and 17 facility types; no additional architecture IDs claimed. Share four vertices per planar card instead of six, preserving UVs, triangle winding, independent normals at folds, existing chunk boundaries and atlas. Independent check over three footprint sizes: 1,593 planar quads, 384 triangles, zero nonplanar quads. Unit tests 47 passed; 98 modules, 372 edges. Fix root layout checker to exclude Git worktree metadata; duplicate AGENTS instruction removed on main.

Actual browser-generated plan bytes identical (315 parcels, 555 residents); independent plan audit found no reported violations. Residential assignment remains 15/185 nearest same-form pairs. No browser console/request errors in completed pair. Building vertices: R1 unindexed 26,538 → R2 indexed 18788; main baseline 19398; chunks 25 → 25. This reduces vertex attribute storage relative to R1, not necessarily GPU memory overall because indices add storage. Draws and triangles below.

## Performance

Technobot Chromium SwiftShader, seed 12345, 960x540 DPR 1, fixed capture flags and same camera sequence, 10 samples per shot in each of two cold runs. Submission + gl.finish wall time, not presented FPS. Nearest-rank P95 with 10 samples is the maximum, not a robust tail estimate. ABBA second pair deferred because software renderer stalls made the first pair slow; no non-regression certification, no actual GPU, full tour or all-region visual acceptance. No world code promoted to main.

| Shot | Base P50 ms | Candidate P50 ms | Base P95 ms | Candidate P95 ms | Draws P50 | Triangles P50 |
|---|---:|---:|---:|---:|---:|---:|
| overview | 105.60 | 99.90 | 174.60 | 135.30 | 8528 → 8528 | 1651806 → 1655866 |
| port | 65.30 | 58.30 | 180.70 | 78.50 | 3486 → 3485 | 946573 → 948923 |
| west | 26.65 | 23.40 | 48.60 | 45.10 | 955 → 955 | 511648 → 512942 |

Cold build (one each): 14276 → 12299 ms. High run-to-run variance; no startup speedup claim.

## Visual and next
Actual matched overview, port and west captures retained. Overview still dominated by existing orthogonal settlements and legacy architecture; the new form vocabulary does not establish district or landmark quality. No independent 9-point score. Next: repeat matched runs with isolated hardware or stable software renderer; check actual GPU, full tour and eight regional closeups; expand catalog and replace repetitive street layouts only after safety gates.

[Metrics](iteration-02-metrics.json), [plan audit](iteration-02-audit.json), [residential audit](iteration-02-residential.json). Captures: [overview before](iteration-02-before-overview.jpg), [candidate](iteration-02-candidate-overview.jpg), [port before](iteration-02-before-port.jpg), [candidate](iteration-02-candidate-port.jpg), [west before](iteration-02-before-west.jpg), [candidate](iteration-02-candidate-west.jpg).

Reproduce: `PAPERCRAFT_QA_SAMPLES=10 CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-render-perf.py /path/to/app /tmp/qa --west`. Use the main benchmark script for both revisions.

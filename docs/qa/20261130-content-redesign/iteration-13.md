# Iteration 13 — unfolded cardstock edge batch

Baseline be5435ccce588468c71ee8002bbe142ccfd864bf; candidate d537a4641da4438f8f3e5cdde7cede94a687d744, integrated R12 with current main. No new structural recipe IDs: 38 settlement + 16 legacy IDs, 221 assigned homes. Retain all geometry and paper prints. Combine only opaque cut-edge triangles from fully unfolded heartland/port houses, using the same paper/normal map and per-vertex linear material tint. Printed and emissive faces remain original. Restore original groups when folding; existing shadow proxy remains responsible for shadow casters. Fail closed when the materials or geometry do not meet the assumptions.

## Verification
- Static checks: 103 JS modules / 386 local import edges, JS syntax and 56/56 unit tests pass.
- Legacy reservation cells: 47600; equality True; differing cells 0.
- Full plan equality: True; same R12 plan: True.
- Independent plan audit: {"parcels": 315, "residents": 555, "terrainViolations": [], "parcelOverlaps": [], "invalidFieldShapes": [], "invalidFieldExtensions": [], "invalidResidentReferences": [], "sampledOtherNewBuildingCrossings": []}.
- Settlement nearest same recipe: 0/185.
- Browser/request errors: baseline 0/0, candidate 0/0.
- Edge batching: 30 legacy roots with 191 original edge groups, 5196 vertices, reopen/close restore check True. Raw browser audit records the state of every port and heartland home.
- Renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver); headless shell 1248; seed 12345, viewport 960×540, DPR 1, 3 warm-up and 20 measured samples per shot, candidate first. Time includes gl.finish; not physical GPU FPS.
- An initial full Chrome run showed ~3.3–3.7 s overview frames and was stopped; headless shell chosen for both sides. Do not mix the executable measurements.

| Shot | P50 ms | P95 ms | Draw calls | Triangles | R12 historical draws |
|---|---:|---:|---:|---:|---:|
| overview | 107.3 → 117.6 | 117.9 → 147.9 | 8566 → 8236 | 1654247 → 1661621 | 8359 |
| heartland | 34.4 → 32.25 | 57.1 → 39.8 | 2493 → 2120 | 677075 → 680063 | 2142 |
| west | 22.7 → 24.6 | 41.1 → 40.9 | 852 → 824 | 457070 → 458082 | 824 |
| port-homes | 39.7 → 34.1 | 52.8 → 55 | 2001 → 1625 | 535426 → 539048 | 1686 |
| volcano | 33.6 → 22.2 | 44 → 30.2 | 923 → 878 | 323505 → 325235 | 872 |

The transitional timing thresholds (1.11x P50, 1.20x P95) fail in: overview. R12 historical counts and JPEG differences are diagnostics only: sampling differs, and previous timings cannot be treated as a controlled repeated pair. See comparison JSON. Visual inspection of side-by-side R12 and R13 overview, heartland, port and volcano captures finds no obvious silhouette or paper-edge regression at the review scale; dark port facades and repetitive settlement roof colours remain. This is an implementation review, not independent art scoring. No physical GPU access, all-region close shots, full 150s tour or independent art evaluation; no world-code promotion and no 9/10 claim. The next step is a repeated alternating comparison against R12 and main, and visual evaluation of settlement material repetition before new recipe work.

## Reproduce
[Render harness](iteration-13-render.py): temporarily add qaMask:Array.from(grid.cells).join("") to the legacy inventory return; run with PAPERCRAFT_QA_SAMPLES=20 and headless shell executable for both candidate and main. Compare generated mask/plan; run audit-living-plan.mjs and audit-residential-shapes.mjs on candidate plan. Raw sample logs in metrics JSON.
[Comparison](iteration-13-comparison.json) · [Independent plan audit](iteration-13-audit.json) · [Assignment](iteration-13-residential.json)
- overview: [before](iteration-13-base-overview.jpg) / [after](iteration-13-candidate-overview.jpg)
- heartland: [before](iteration-13-base-heartland.jpg) / [after](iteration-13-candidate-heartland.jpg)
- west: [before](iteration-13-base-west.jpg) / [after](iteration-13-candidate-west.jpg)
- port-homes: [before](iteration-13-base-port-homes.jpg) / [after](iteration-13-candidate-port-homes.jpg)
- volcano: [before](iteration-13-base-volcano.jpg) / [after](iteration-13-candidate-volcano.jpg)

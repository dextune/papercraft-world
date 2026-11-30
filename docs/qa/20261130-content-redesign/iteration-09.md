# Iteration 09 — settlement house masses and facade grammar

Baseline 13c35bd6ed5b2f75a9ebc85d413852be7787c817; candidate ae62c3b39c4794274e4de11924567fa67a5368b8 on content-redesign-r9, incorporating the unpromoted r4 settlement candidate, not the independent legacy r5–r8 branches. Four additional structural recipes (central corner turret, split level, forest croft, step house) and three mass-dependent front print grammars. 38 exact recipe coordinate signatures, not independent visual silhouette count. The 185 assigned homes use graph-based repeat suppression; no plot or route change intended. Indexed planar cards and existing atlas/chunk batching retained. Static tests 50 passed; 98 modules/372 import edges. Geometry test checks finite nondegenerate faces and nominal footprint, not physical self-intersection or complete dynamic collision.

## Actual plan and regional assignment
Plan identical (decoded JSON): True. Runtime residential recipe count 38, mesh count 25 → 25, vertices 19398 → 18448, atlas tiles 84 → 82. Audit in linked JSON.

| Region | Homes | Assigned recipes | Nearest same recipe | Dominant recipe share |
|---|---:|---:|---:|---:|
| central | 33 | 6 | 0/33 | 18.2% |
| port | 18 | 4 | 0/18 | 27.8% |
| west | 60 | 8 | 0/60 | 13.3% |
| desert-gate | 15 | 4 | 0/15 | 26.7% |
| southeast | 24 | 4 | 0/24 | 25.0% |
| north | 14 | 4 | 0/14 | 28.6% |
| south | 10 | 4 | 0/10 | 30.0% |
| pilgrim | 11 | 4 | 0/11 | 27.3% |

## Matched rendering
Technobot SwiftShader, fixed seed 12345, 960×540 DPR 1, matched time/cameras and flags; baseline then candidate, eight samples each. P95 is maximum at n=8; submission plus gl.finish is not presented FPS. Other concurrent host workloads were observed; this is a noisy preliminary comparison, not a robust gate.

| Shot | P50 ms | P95 ms | Draw calls P50 | Triangles P50 |
|---|---:|---:|---:|---:|
| overview | 169.4 → 111.7 | 196 → 157.7 | 8529 → 8529 | 1.65181e+06 → 1.65554e+06 |
| heartland | 38.7 → 38.25 | 70.1 → 63.7 | 2479 → 2479 | 676565 → 678491 |
| west | 32.5 → 29.1 | 37.9 → 33.5 | 850 → 850 | 456627 → 457599 |
| port-homes | 39.25 → 30.35 | 51.3 → 39.1 | 2001 → 2001 | 535448 → 537378 |

Transitional threshold exceedances (shot, metric, ratio): []. Browser/request errors: 0 → 0.

## Visual review
Implementation-side inspection of actual matched overview, central heartland, west and port captures. At overview scale the change is subtle. Central cream settlement houses show visibly different front widths, stepped mass and roof ridges, but the large brown legacy crofts remain unchanged. West shows lower roof masses and differing roof shapes, though many roofs still share orange tile print, trees obscure some facades and street geometry remains repetitive. The port close-up is dominated by the unchanged dark legacy canal houses; only the small living-settlement subset changes. Some mass/roof joins need detailed self-intersection and paper-edge inspection. No independent reviewer or all-region visual acceptance. The candidate alone does not solve the user's whole-world house repetition concern.


## Disposition
Do not promote world code to main: actual GPU render node is inaccessible, full tour, dynamic collision, all-eight-region closeups, and independent rubric review remain unverified. No 9/10 claim. Next integrate previously isolated legacy candidates only after occupancy preservation, fix any self-intersections and capture all region/house detail sheets. Avoid replacing all house colors with random variation.

[Comparison JSON](iteration-09-comparison.json) · [Assignment](iteration-09-residential.json) · [Audit](iteration-09-audit.json).
- overview: [before](iteration-09-base-overview.jpg) / [after](iteration-09-candidate-overview.jpg)
- heartland: [before](iteration-09-base-heartland.jpg) / [after](iteration-09-candidate-heartland.jpg)
- west: [before](iteration-09-base-west.jpg) / [after](iteration-09-candidate-west.jpg)
- port-homes: [before](iteration-09-base-port-homes.jpg) / [after](iteration-09-candidate-port-homes.jpg)

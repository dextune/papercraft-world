# Iteration 14 — regional residence masses and roof prints

Baseline c29b86bc2ff64786f1ca9d0fefb4648edda956a4; candidate 59844b65116a0b4fede1fe422b8a71cee75b77d8, integrated R13 and current main. Four new geometry recipes: canal twin gable (two offset roof masses), alpine stone terrace (three stepped masses), orchard dovecote (tower annex), oasis vault annex (curved roof plus rooftop and side masses). Existing parcels and entrances preserved by normalized recipe bounds; deterministic graph assignment remains unchanged. Roof print grammar selects five finishes by primary roof form; prints are not additional structural types.

## Verification
- Static checks: 103 JS modules, 386 local import edges; JS syntax and 57/57 unit tests pass.
- Legacy reservation cells: 47600, mask equality True; differing cells 0; full plan equality True.
- Independent plan audit: {"parcels": 315, "residents": 555, "terrainViolations": [], "parcelOverlaps": [], "invalidFieldShapes": [], "invalidFieldExtensions": [], "invalidResidentReferences": [], "sampledOtherNewBuildingCrossings": []}.
- Actual settlement plan assignment: 42 unique recipe IDs, 185 residences; nearest same recipe 0/185. 16 prior legacy recipe IDs remain in the integrated candidate; the sum of 58 is a recipe-ID count, not an independent silhouette acceptance count.
- Browser/request errors: base 0/0, candidate 0/0.
- Renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver); headless shell 1248; seed 12345, 960×540, DPR 1, 3 warm-ups, 12 measured frames per shot, baseline first. gl.finish included. Not physical GPU FPS. P95 is nearest-rank (maximum at n=12).

| Region | Homes | Used recipes | Max share | Nearest repeat |
|---|---:|---:|---:|---:|
| central | 33 | 6 | 18.2% | 0/33 |
| port | 18 | 5 | 22.2% | 0/18 |
| west | 60 | 8 | 13.3% | 0/60 |
| desert-gate | 15 | 5 | 20.0% | 0/15 |
| southeast | 24 | 4 | 25.0% | 0/24 |
| north | 14 | 5 | 21.4% | 0/14 |
| south | 10 | 5 | 20.0% | 0/10 |
| pilgrim | 11 | 4 | 27.3% | 0/11 |

| Shot | P50 ms | P95 ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| overview | 124.5 → 113.4 | 184.5 → 212.8 | 8529 → 8199 | 1651797 → 1659265 |
| heartland | 30.75 → 27.7 | 70.2 → 43.6 | 2490 → 2117 | 676937 → 679935 |
| west | 20.35 → 22.55 | 47.9 → 30.6 | 851 → 823 | 456564 → 457632 |
| port-homes | 29.75 → 33.55 | 36.3 → 62.8 | 2007 → 1631 | 535508 → 539116 |
| volcano | 26.6 → 23.75 | 37.6 → 40.6 | 923 → 878 | 323483 → 325355 |

Transitional timing thresholds (1.11x P50, 1.20x P95): failures in port-homes. Full hard gates remain open: no physical GPU, full 150-second tour, all-region close-ups, or independent art scoring. One ordered pair is not a stable performance acceptance, and existing recipe IDs are not evidence of 80–120 distinct rendered silhouettes. Do not promote world code to main.

## Implementation visual review
Matched overview, heartland, west, port-homes and volcano pairs inspected at review scale. Compared with main, heartland and port show varied roof mass, finish and silhouette, and west has less uniform roofs; volcano houses gain more readable roof forms. Port facades remain dark, agricultural lots retain a repetitive grid, and several settlement houses still resemble each other from above. Overview remains broadly unchanged. This comparison includes prior R1–R13 changes, so cannot attribute the visible delta to the four new R14 forms alone. Four recipe-specific close-ups and R13/R14 isolation remain pending; no independent art assessment.

## Resume
Repeat alternating performance comparisons and capture close-ups of the four new forms in actual placements. Improve facade/roof material identity and structural silhouette if visually repetitive. Do not expand beyond housing until repeat problems and hard gates close.

## Evidence
[Comparison](iteration-14-comparison.json) · [Independent plan audit](iteration-14-audit.json) · [Assignment](iteration-14-residential.json) · [Render harness](iteration-14-render.py) · [Unit tests](iteration-14-unit.log) · [Module checks](iteration-14-modules.log)
- overview: [before](iteration-14-base-overview.jpg) / [after](iteration-14-candidate-overview.jpg)
- heartland: [before](iteration-14-base-heartland.jpg) / [after](iteration-14-candidate-heartland.jpg)
- west: [before](iteration-14-base-west.jpg) / [after](iteration-14-candidate-west.jpg)
- port-homes: [before](iteration-14-base-port-homes.jpg) / [after](iteration-14-candidate-port-homes.jpg)
- volcano: [before](iteration-14-base-volcano.jpg) / [after](iteration-14-candidate-volcano.jpg)

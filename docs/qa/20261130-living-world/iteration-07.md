# Iteration 07 — road topology, remaining compact sites, shared terrain samples

Baseline: 3d4127047001026a4279887d8d124fbbe43b91a1. Audit all registered safe road cells using four-neighbour components and add a bounded multi-source BFS connector planner. A connector must join two components through safe FREE cells only, must demonstrably merge them, and is excluded from developed area. **No actual connector is admissible in the generated map**, even with the unrestricted diagnostic search; the planner therefore reserves zero new connector cells. The additional parcel pass uses existing accessible sites rather than pretending to bridge protected terrain. A crop-first candidate also finds no additional eligible field of at least 6 u². Do not count gardens attached to houses as separate agricultural parcels.

| Metric | Iteration 06 | Iteration 07 |
|---|---:|---:|
| District candidates | 14 | 14 |
| Homes | 144 | 164 |
| Facilities | 54 | 60 |
| Buildings | 198 | 224 |
| Residents | 432 | 492 |
| Crop parcels / assigned workers | 36 / 36 | 36 / 36 |
| Building batch meshes | 20 | 20 |
| Provisional coverage | 63.92% | 64.67% |
| Console/request errors | 0 | 0 |
| One-run build ms | 11699 | 12227 |

Fixed denominator 13,984 u²; occupied 9,043 u² (+104), new roads 629 u² excluded. All 224 buildings and 36 farms have a registered safe road gate, but they occupy five disconnected road networks. Five of the 14 district candidates have buildings in multiple components; the largest component contains 125 buildings and five complete districts. This is NOT global transport connectivity. Remaining free area 4,312 u², safe free 3,757 u², reachable within 38u only 700 u². A solution requires explicit legacy bridge/crossing/rail/water transit graph and accurate legacy footprint inventory; do not relax protection or fabricate road links.

Shared half-step lattice boundary sample cache reduces duplicate terrain classification calls. Custom non-dyadic grids retain original coordinate calculations; exact-grid and fallback classification compared against naive reference in unit tests. Actual optimized browser plan is identical to the pre-cache candidate. Grid stage 440→264 ms (-40.0%) in the paired candidate observations; total living generation stages 1,343→1,317 ms versus iteration 06. Same Chromium SwiftShader 960×540 test/capture conditions; candidate startup observations 12,074 / 12,565 / 12,227 ms (final with cache). Final startup +4.5% vs iteration 06, approximately 1.251× historical legacy 9,770 ms, so startup gate is not claimed. Hardware GPU permission limitation unchanged; no FPS/P95 or full 150s tour gate claimed.

All prior 198 building records and 36 farm geometries preserved. 22 unit tests, 80 modules/337 edges static checks, actual generated 260 parcels and 492 residents pass terrain samples, parcel overlap, home/job references and sampled other-new-building crossing audit. All 224 new buildings remain batched into 20 meshes. Overview and central close-up inspected, showing small additional cottages without new terrain changes, but repetitive facades and substantial undeveloped belts remain. Existing legacy collision and moving-object audit still open.

Evidence: [overview](iteration-07-overview.jpg), [central](iteration-07-central.jpg), [metrics](iteration-07.json), [audit](iteration-07-audit.json). Next: identify real preexisting bridge/rail/water crossings, precisely classify obstructing legacy geometry, and increase agricultural plots and distinct functional facility silhouettes. No global connectivity, final semantic coverage or GPU gate claimed.

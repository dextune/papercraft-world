# Iteration 05 — narrow roadside parcels and market gardens

Baseline: 0d36110386339976bac3150a1ae418d36ca2f15a. Additive 2×3u rectangular lots use otherwise stranded narrow corridors, preserving all previous reservations and terrain checks. Round-robin region allocation, per-region limits, access routing and local workplace assignment prevent concentrating all buildings in one district. Connected market gardens fit previously unused rectangular spaces. Yard printing respects the rotated parcel dimensions.

| Metric | Iteration 04 | Iteration 05 |
|---|---:|---:|
| Districts | 13 | 13 |
| Homes | 93 | 121 |
| Facilities | 37 | 48 |
| Buildings total | 130 | 169 |
| Residents | 279 | 363 |
| Crop parcels | 24 | 33 |
| Farm jobs assigned | 22 | 32 |
| New building batch meshes | 17 | 17 |
| Provisional coverage | 59.56% | 61.83% |
| Console/request errors | 0 | 0 |
| One-run build ms | 11401 | 12356 |

13,984 u² fixed denominator, 8,647 u² occupied, 550 u² new roads excluded from coverage. 39 added buildings in seven regions; nine new fields in three regions. All 169 buildings use the same 17 chunk meshes and atlas (88 tiles). The generation stages take approximately 1,024 ms, with compact parcels 83 ms and market gardens 41 ms. Same headless Chromium/SwiftShader 960×540 test/capture settings as iteration 04, fixed-clock overview and central close-up visually inspected; the close-up shows smaller connected houses and fields but still has repetitive facades and orthogonal streets. The actual generated plan passes the existing terrain samples, parcel overlap, resident home/job references and sampled other-new-building crossing audit (202 parcels/363 residents). 17 unit tests and 78-module dependency checks pass. No proof of legacy moving-object collision freedom. Build time rose 8.4% versus iteration 04; single run is slightly over the initial 1.25× legacy startup target (9,770 ms); repeat actual-GPU benchmarking, optimize build cost, and measure full-tour FPS/P95 before claiming performance gate. Coverage remains provisional rather than the final semantic 8u coverage test.

Remaining: prioritize northern/southern/pilgrim access, distinct larger facilities, non-uniform streets, additional farm/transport jobs, legacy occupancy classification and actual GPU regression. Do not shrink the denominator or count roads/vegetation as developed area.

Evidence: [overview](iteration-05-overview.jpg), [central](iteration-05-central.jpg), [metrics](iteration-05.json), [audit](iteration-05-audit.json).

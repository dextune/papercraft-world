# Iteration 04 — irregular roadside infill, farm work, boundary audit

Baseline: 79ddb82. Browser: Chromium SwiftShader 960×540, test/capture mode, fixed-clock overview and central close-up. See [overview before](legacy-overview.jpg), [overview after](iteration-04-overview.jpg), [central](iteration-04-central.jpg), [metrics](iteration-04.json), [plan audit](iteration-04-audit.json).

| Metric | Iteration 03 | Iteration 04 |
|---|---:|---:|
| Districts | 13 | 13 |
| Homes | 52 | 93 |
| Facilities | 22 | 37 |
| New residents | 156 | 279 |
| Crop parcels | 22 | 24 |
| Farm jobs assigned | 0 | 22 |
| New building batch meshes | 13 | 17 |
| Console/request errors | 0 | 0 |
| Provisional coverage | 55.84% | 59.56% |
| One-run build ms | 11083 | 11401 |

Fixed denominator: 13,984 u²; occupied 8,329 u². New roads (468 u²) do not count as occupied. Baseline occupancy 5,881 u², 42.06%. Coverage remains a provisional 1u raster measure rather than final semantic 8u coverage.

Candidate trials: 130 buildings before optimization, 19,579 ms build; lazy best-candidate path materialization and allocation-free point reservation reduced overhead. Initial candidate failed audit at 12 parcel boundary sample points; full-cell corner/edge mask applied while retaining original denominator. Final generation stages total 907 ms. All 154 new parcels pass terrain samples and pairwise overlap checks; all 279 residents pass home/job reference and sampled other-new-building crossing checks. These are not proofs of collision freedom against legacy geometry or moving actors. 15 unit tests and static checks pass. All 130 added buildings batched across 17 meshes. Browser final console/request errors: 0. The FPS experiment in software rendering suffered multi-second frame stalls in the baseline and was terminated before a valid paired comparison; no FPS/P95 pass is claimed.

Next: reach remaining northern/southern/pilgrim sites using access planning, larger irregular blocks and richer facility silhouettes, improve crop allocation and transport/LOD. Re-run actual GPU frame-time and full-tour checks, inspect final semantic coverage and legacy footprints. Do not inflate coverage by roads, decorative scatter, or reducing denominator.

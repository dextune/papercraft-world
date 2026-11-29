# Iteration 08 — irregular cultivated plots on leftover accessible land

Baseline: be2e0250557c398c03bfab48fe8c6ce05311d90d. Rectangle-only infill is exhausted. A first trial requiring a 2×2 core produced zero fields (18 ms); rejected as ineffective. The second uses a pair of adjacent free cells, compact edge-adjacent growth, minimum 8 u² per plot, extent in both axes, actual connected access lane exclusion, and an interior work point adjacent to the road gate. It reserves and prints only cultivated cells, not the enclosing rectangle. No denominator or terrain protection change. Existing 224 building records and all 36 earlier field geometries are identical. The new 14 plots span eight regions, total 165 u² (8–18 u² each), all have distinct resident workers. The printed fields fit unused spaces between existing buildings; no additional meshes or atlas tiles.

| Metric | Iteration 07 | Iteration 08 |
|---|---:|---:|
| District candidates | 14 | 14 |
| Homes | 164 | 164 |
| Facilities | 60 | 60 |
| Residents | 492 | 492 |
| Crop parcels / workers | 36 / 36 | 50 / 50 |
| Building batch meshes | 20 | 20 |
| Occupied area u² | 9043 | 9208 |
| Provisional coverage | 64.67% | 65.85% |
| Console/request errors | 0 | 0 |
| One-run build ms | 12227 | 13654 |

Fixed denominator 13,984 u², new roads 629 u² excluded; 4,147 u² remains free. Actual plan audit: 274 parcels, 492 residents, zero sampled terrain/parcel overlap/invalid field topology/home-job reference/other-new-building crossing errors. 24 unit tests, 81 modules/340 local edges static verification and browser overview/central screenshots (visually inspected) pass. All 224 buildings remain batched. Chromium SwiftShader, 960×540, same fixed capture mode. Added irregular field stage takes 605 ms. Startup +11.7% versus iteration 07, above original startup goal; this is a single observation, not a paired FPS benchmark. Actual GPU permission unavailable (render device group membership missing); 150s tour FPS/P95 and complete dynamic/legacy collisions remain unverified. No claim of performance gate or final semantic coverage.

Connectivity remains five disconnected served road networks. Source inspection confirms two existing canal bridge decks at z=-27.6 and 2.2 in port-city.js (not aligned to the printed pilgrim track crossing), rail bridges in train-valley.js and ferry in sea-lanes.js. Deck approach/ramp and transfer clearance are unverified, so these are not counted as graph edges. Next: exact legacy geometry obstacle inventory, legitimate transport links/approaches, 16+ additional homes, facility differentiation and startup/frame optimization. Do not treat scenic protected terrain as free construction land or count decorative vegetation.

Evidence: [overview](iteration-08-overview.jpg), [central](iteration-08-central.jpg), [metrics](iteration-08.json), [audit](iteration-08-audit.json), [actual irregular field polygons as cells](iteration-08-fields.json).

# Iteration 06 — frontier infill, farm job capacity, vacancy diagnosis

Baseline: 5535b05648dcc6dd72dbc981cf91bd88ab804716. Reuse the compact parcel and market garden planners with variable rectangular sizes, bounded regional margins and a safe-road distance field. Previous lots remain unchanged; no terrain mask or denominator changes. Add a pilgrim-region candidate district (four buildings; spatial cohesion and transport hub still need review). Allocate farm jobs to the nearest reachable household with an available adult instead of stranding farms when the nearest household is saturated. Added a deterministic vacancy report and 8u diagnostic heatmap, not the final semantic coverage classification.

| Metric | Iteration 05 | Iteration 06 |
|---|---:|---:|
| Districts (planner count) | 13 | 14 |
| Homes | 121 | 144 |
| Facilities | 48 | 54 |
| Buildings total | 169 | 198 |
| Residents | 363 | 432 |
| Crop parcels | 33 | 36 |
| Farm jobs assigned | 32 | 36 |
| New building batch meshes | 17 | 20 |
| Provisional coverage | 61.83% | 63.92% |
| Console/request errors | 0 | 0 |
| One-run build ms | 12356 | 11699 |

Fixed denominator 13,984 u²; occupied 8,939 u², new roads 621 u² excluded. The vacancy diagnosis finds 4,424 u² free, of which 3,869 u² safe, only 827 u² road-reachable within 38u, and 2,687 u² participating in at least one 2×3 or 3×2 safe rectangle (not necessarily reachable). 269 safe-free components. Largest disconnected components: 795 u² north rim, 378 u² far-east strip, 264 u² northwest rim, 220 u² western coast. These cannot be counted as occupied or bridged across protected land without a separately audited access plan. The next priority is to inspect legacy reservation precision and real existing travel corridors, not add decorative scatter or relax masks. Initial settlement failure list in metrics describes the initial block pass, not final district counts.

Browser: same Chromium SwiftShader 960×540 test/capture fixed-clock conditions; two candidate runs built in 12,257 and 11,699 ms, same counts. Final build time 5.3% lower than iteration 05, 19.7% above historical legacy 9,770 ms; these are single-run startup observations, not evidence of an FPS improvement. Hardware render device is present but the SSH user lacks video/render group membership; actual GPU and 150s paired frame-time gates remain unverified. Visual overview and central close-up inspected: density improves, but facility silhouettes are repetitive and large unserved belts remain. 19 tests passed, 79-module/334-edge syntax/import/cycle checks passed. 234 actual parcels and 432 residents passed terrain sample, parcel overlap, reference, and sampled other-new-building crossing audits. All 198 new buildings batched; all 36 farms assigned distinct adults. Legacy and dynamic collision/full-tour checks remain open.

Evidence: [overview](iteration-06-overview.jpg), [central](iteration-06-central.jpg), [vacancy heatmap](iteration-06-vacancy.png), [metrics](iteration-06.json), [audit](iteration-06-audit.json). Next: classify legacy footprint reservations and safe access opportunities, prioritize connected large components, add distinct facilities and agricultural production, measure actual GPU frame time. Do not claim global transport connectivity or final semantic coverage from this raster audit.

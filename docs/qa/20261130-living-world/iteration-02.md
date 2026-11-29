# Iteration 02 — first populated settlements

Baseline: d07209c. Environment: Chromium headless, SwiftShader, 960×540, ?test&capture&size=960x540, fixed-clock step to t=10. Legacy and expanded versions both built without console or request errors. Initial screenshot inspection confirms new streets and roof clusters. Local camera capture needs correction (look without a render still showed overview).

| Metric | Legacy | Expanded |
|---|---:|---:|
| New settlements | 0 | 7 |
| New buildings | 0 | 50 (35 homes, 15 facilities) |
| New residents | 0 | 105 |
| Meshes | 3236 | 3248 |
| Build ms | 9770 | 10050 |
| Console errors | 0 | 0 |

The 50 buildings are merged into 12 static chunks and share a procedural paper atlas. The existing ground print is updated with planned streets and yards. Resident schedules use valid local street and doorway waypoints; path validation against all existing moving objects is not complete. Legacy occupancy is a conservative mesh/hinge raster, not a complete semantic footprint inventory. Provisional coverage rose from 42.1% to 49.6% but the denominator changes with road area, so these values are diagnostic only and do not establish the plan's fixed-denominator 90% goal. 13 candidate districts were rejected, mostly because straight streets with five free plots were too restrictive. Full tour, visual detail, FPS/P95 and coverage gates remain open. 9 unit tests and static dependency checks passed.

Next: fixed denominator, flexible compact blocks, agriculture/production sites, repeat visual QA.

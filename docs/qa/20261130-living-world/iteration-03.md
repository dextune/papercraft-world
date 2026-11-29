# Iteration 03 — compact settlements and agriculture

Baseline: df425a8. Same Chromium SwiftShader 960×540 fixed-clock overview and two local views. Screenshots reviewed: new roof clusters, visible residents, gardens and crop rows read at overview/close distances. Compact neighborhoods reached previously empty northern, southern and southeastern candidates. Remaining issues: repetitive housing silhouettes, straight street rows, thin public/production detail, no pilgrim district. Legacy exclusions and mesh inventory are conservative; coverage remains provisional.

| Metric | Iteration 02 | Iteration 03 |
|---|---:|---:|
| Districts | 7 | 13 |
| Homes | 35 | 52 |
| Facilities | 15 | 22 |
| New residents | 105 | 156 |
| New crop parcels | 0 | 22 |
| New building batch meshes | 12 | 13 |
| Console/request errors | 0 | 0 |
| Build ms | 10050 | 11083 |

Fixed eligible area: 13,984 u². Baseline legacy/fields occupied 5,881 u² (42.06% provisional); after new buildings/yards/fields 7,809 u² (55.84%). Newly reserved access roads (378 u²) are not counted as occupied nor removed from denominator. Not the final semantic 8u coverage test. 11 unit tests and static import/syntax/cycle checks passed. Full tour and FPS/P95 are not yet verified. Next iteration: irregular roadside infill, additional jobs and farms, larger distinctive facilities, and visual/performance measurement.

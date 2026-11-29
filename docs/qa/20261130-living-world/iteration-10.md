# Iteration 10 — differentiated facility geometry and blocked-land diagnosis

Baseline: 4435f46507ff04dda50f62fefb3fed8b296fbdb8. On the frozen real occupancy, an exhaustive reachable 2×2 rectangular-site scan found **zero** additional sites; a further compact placement pass with expanded margins/radius and up to 100u access also yielded zero buildings. Shrinking houses, overwriting existing parcels or claiming isolated plots would be invalid. This iteration improves visual differentiation of all 17 existing facility types, while measuring the actual barrier to expansion.

| Metric | Iteration 09 | Iteration 10 |
|---|---:|---:|
| District candidates | 14 | 14 |
| Homes | 164 | 164 |
| Facilities | 60 | 60 |
| Residents | 492 | 492 |
| Farms / workers | 50 / 50 | 50 / 50 |
| Occupied / fixed denominator u² | 9208 / 13984 | 9208 / 13984 |
| Provisional coverage | 65.85% | 65.85% |
| Batched buildings / chunk meshes | 224 / 20 | 224 / 20 |
| Building vertices | 14838 | 16860 |
| Atlas tiles | 89 | 82 |
| Console/request errors | 0 | 0 |
| Browser build (one run) | 12050 ms | 12284 ms |
| Unit tests | 25 | 27 |

The new pure facility mesh builder supports hip, shed, clerestory, gambrel, gable and flat roofs, recessed porches, towers, loading platforms, chimney/vent and windmill silhouettes. Each of the 17 actual facility types has a different geometry signature; all faces are nondegenerate and lie inside the registered footprint even for 1.7×1.05u sites. Houses, terrain, assignments, existing content, all building IDs, coordinates, paths, farm shapes, district data and full actual browser plan are exactly equal to iteration 09. Existing chunk count is unchanged, vertex count +13.6%, atlas tile count -7.9%; startup +1.9% is only a single software-render observation, not a GPU regression result. Static checks (82 modules, 341 import edges), 27 unit tests and actual browser plan audit (274 parcels, 492 residents) pass. Chromium SwiftShader 960×540 fixed clock overview/central screenshots inspected against iteration 09. No new claims about FPS, P95, legacy collision clearance, facility animations, or complete 60+ archetype target.

## Why more housing is currently blocked

The offline weighted shortest-path audit reconstructs the frozen actual pre-irregular grid and runs the deterministic irregular stage to match iteration 09/10. It minimizes occupied safe cells crossed, then distance; water, protected and unsafe cells remain impassable. These paths are diagnostic only, **not** permission to cross an occupied site. The audit mutates no occupancy cells.

- 4,147u² vacant, 3,592u² safe; 531u² road-reachable, 2,714u² blocked by occupied cells, 347u² entirely separated by terrain. Safe area sums to 3,592u². No reachable 2×2 site.
- Largest north-east cluster 795u²: at least 4 legacy occupancy cells block all legal access. Eastern cluster 378u²: minimum 4 building cells; west 220u²: minimum 2 field cells; 132u² and 92u² clusters: minimum 2 and 3 building cells. Northwestern 264u² cluster has no route even if occupied safe cells were hypothetically traversable.
- Next candidate: reserve access corridors **before** settlement/agriculture placement for clusters blocked by generated buildings/fields, then rerun complete layout with non-regression checks. For legacy-blocked clusters, first audit exact geometry and physical clearance; do not remove legacy objects or shrink the denominator. Verify the two actual canal bridge decks at x=45.2, z=-27.6/2.2, y=1.5 and their land-side access before adding graph edges; simply connecting coordinates on water is not valid.

Reproduce diagnosis:

\`\`\`sh
node tools/qa/analyze-vacancy-barriers.mjs tests/fixtures/living-world/iteration-08-pre-irregular.json.gz
\`\`\`

Remaining: 16 additional homes at minimum, meaningful final 90% coverage, five served road components, real bridge/rail/ferry connectivity, production/logistics activities and GPU full-tour regression. The existing GPU accessibility limitation remains. Evidence: [overview](iteration-10-overview.jpg), [central](iteration-10-central.jpg), [metrics](iteration-10.json), [audit](iteration-10-audit.json), [barrier analysis](iteration-10-barriers.json).

# Papercraft World Content Redesign

Active plan, 2026-11-30 KST. Baseline 7bf111e35923a27cc4e4c4964df60ebed6420e86.
Supersedes the Living World 90% development coverage acceptance target, not its safety, continuity, performance or deterministic-planning constraints. Preserve historic evidence; do not adjust the denominator to claim success. Intentionally empty spaces are valuable.

## Diagnosis
The living plan calls street layouts, repeated roadside infill and three compact parcel stages. Rectangular footprints, two orthogonal orientations, plot-count ranking, quotas and three house variants reward repetition. Eight settlement profiles use five palettes; all houses use the same gable mass. Facilities have 17 authored types; verify actual rendered unique geometry rather than counting labels. Legacy zones also require inventory; don't claim legacy building diversity without evidence. Latest QA: 185 houses, 70 facilities, 555 residents, 60 farms, 33 freight vehicles, 68.40% provisional coverage. Existing renderer chunks building meshes and atlases; preserve that architecture. SwiftShader measurements are not presented GPU FPS.

## Art direction and regional briefs
Each region requires its own hierarchy, architectural massing, roof language, industry, material, terrain relationship and activity; reuse geometry machinery, not identical finished silhouettes.
| Region | Visual language / economy | Proposed focal landmarks |
|---|---|---|
| Central | Half-timber courtyard town, winding market alleys, guild commerce | Guildhall, fortified gate |
| Port | Narrow canal-front merchant houses, stepped gables, shipyard courts | Dry dock, customs exchange |
| West | Forest-edge timber and stone, steep roofs, sawmill clearings | Water-powered sawmill, forest keep |
| North | Alpine chalet and stone railway settlement, retaining walls | Viaduct station, mountain fortress |
| South | Low agricultural farmsteads, barns, terraces, orchard lanes | Granary, windmill complex |
| Pilgrim | Stone clustered hill village, cloisters, steep processional lanes | Cathedral, monastery |
| Desert gate | Flat-roof courts, shaded arcades, tower silhouettes, oasis trade | Caravanserai, citadel |
| Southeast | Maritime fishing hamlets, raised sheds, wharf courts | Fish exchange, lighthouse/boatworks |
These are proposed briefs, not claims of current geometry or historical cultures. Reconcile with actual map, legacy anchors and protected terrain before changing placement. Count existing landmarks only after inventory and visual verification.

## Execution
1. Freeze baseline; audit actual distinct silhouettes and duplicate spatial runs, legacy inventory, camera locations, terrain and performance. Establish comparable screenshots and criteria.
2. Implement pure authored residential/facility archetypes; use local footprint coordinates, preserve entrances, occupancy, shared atlas/chunk render. Target 80–120 actual visually distinct architectural designs, not palette/scale variants; ensure all counted designs appear in world and contact sheet. Avoid indiscriminate scatter.
3. Region-first district plans: anchor/landmark, public space, terrain/retaining terraces, roads/paths, functional lots, homes, gardens; density and intentional open-space budgets; frontage and nearest-neighbor repetition penalties. Remove or redesign obsolete infill only with occupancy, routes, jobs, freight and legacy audits.
4. Place and validate 15–20 meaningful landmarks (distinct designs and use); integrate terrain height sampling across geometry, road grades, footprints, entrances and paths before moving actors. Regional props/production/transport.
5. Profile actual rendering before and after; retain atlas/chunk batching and culling, consider geometry LOD only with image evidence. Iterate until all gates satisfy rubric. Work in isolated checkout under shared Technobot flock at /home/dextune/tmp/papercraft-redesign/run.lock, unique tmux; do not overlap existing workers. No force pushes.
6. Every iteration record exact baseline/candidate SHA, screenshots, tests, independent audit, measurement and limitations. Push only verified improvements to main. If main changes, rebase/merge safely and retest. Keep old plan as history.

See [tasklist](tasklist.md) and [rubric](verification.md).

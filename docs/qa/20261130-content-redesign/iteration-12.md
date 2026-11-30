# Iteration 12 — roof material grammar

Baseline fecb47179d5849b03dc8c0fa526731c9eb9495b8; candidate 7d5a3e774c42ab741c36e6b0a0db8f05c623903d, integrated R11 merged with the latest main. No extra structural recipe IDs: 38 settlement + 16 legacy design IDs (221 assigned homes), not independently verified unique silhouettes.

In this small iteration port and heartland residence roof prints now follow their structural recipe: slate, oxidized green/blue metal-like hatch, warm clay-like scallops, stone courses and thatch. Preserves existing print cache keys and one seed per house; no new geometry, material slots or lower default render quality. Nine of eleven existing recipe-specific roof treatments are newly authored, not counted as nine buildings. The comparison to the R11 captures shows warmer and more varied roofs, but still repeated settlement orange roofs, dark port facades and regular placement. No independent evaluation.

## Verification
- Static checks: 103 JS modules / 385 local import edges, JS syntax and 56/56 unit tests pass.
- Legacy reservation cells: 47600, equal: True; differing cells: 0.
- Full plan deep equality: True; same R11 plan: True.
- Independent plan audit: {"parcels": 315, "residents": 555, "terrainViolations": [], "parcelOverlaps": [], "invalidFieldShapes": [], "invalidFieldExtensions": [], "invalidResidentReferences": [], "sampledOtherNewBuildingCrossings": []}.
- Settlement nearest same recipe: 0/185; regional distributions in assignment JSON.
- Browser/request errors: baseline 0/0, candidate 0/0.
- Renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver); seed 12345, viewport 960×540, DPR 1, 12 samples per shot, candidate first (reverse ordering from R11). P95 nearest rank is max at n=12; time includes gl.finish, not physical GPU FPS.

| Shot | P50 ms | P95 ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| overview | 112.45 → 115.8 | 172.4 → 181.7 | 8528 → 8359 | 1651795 → 1659169 |
| heartland | 49.65 → 36.95 | 85.1 → 85.7 | 2490 → 2142 | 676937 → 679899 |
| west | 29.05 → 26.7 | 46.7 → 38.2 | 852 → 824 | 456850 → 457862 |
| port-homes | 28.6 → 34.85 | 58.1 → 53.5 | 1995 → 1686 | 535424 → 539030 |
| volcano | 22.7 → 26.05 | 49.6 → 33.9 | 923 → 872 | 323505 → 325219 |

The transitional timing thresholds (1.11x P50, 1.20x P95) fail in: port-homes, volcano. R11 historical medians for draw calls and triangles are identical to R12 in all five shots; this isolates the geometry count from the roof print work, not the timing noise. No physical GPU access, all-region close shots, 150s tour or independent art evaluation; no world-code promotion and no 9/10 claim. Next investigate unfolded edge/color-pass batching (shared paper map, normal map, per-vertex tint, preserve UV and restore original groups on folding), before increasing recipe count. Use alternating repeated pairs with adequate warm-up.

## Reproduce
[Render harness](iteration-12-render.py): instrument the legacy inventory return with temporary qaMask as in R11, run with PAPERCRAFT_QA_SAMPLES=12 and CHROMIUM_EXECUTABLE for candidate then main. Compare the generated mask/plan; run audit-living-plan.mjs and audit-residential-shapes.mjs on candidate plan. Raw sample logs in metrics JSON; historical R11 statistics are labeled separately.

[Comparison](iteration-12-comparison.json) · [Independent plan audit](iteration-12-audit.json) · [Assignment](iteration-12-residential.json)
- overview: [before](iteration-12-base-overview.jpg) / [after](iteration-12-candidate-overview.jpg)
- heartland: [before](iteration-12-base-heartland.jpg) / [after](iteration-12-candidate-heartland.jpg)
- west: [before](iteration-12-base-west.jpg) / [after](iteration-12-candidate-west.jpg)
- port-homes: [before](iteration-12-base-port-homes.jpg) / [after](iteration-12-candidate-port-homes.jpg)
- volcano: [before](iteration-12-base-volcano.jpg) / [after](iteration-12-candidate-volcano.jpg)

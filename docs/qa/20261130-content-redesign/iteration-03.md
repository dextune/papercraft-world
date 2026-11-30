# Iteration 03 — reverse-order confirmation and spatial audit

Baseline 1aae18cf3672873480a3575eb45ce42aeb48ce38; candidate edc839c8a916b76c7f326624e8a61a0725b6f0fe (same app tree as e870243).
Completed the previously missing candidate→baseline pair on Technobot under the shared flock, using isolated worktrees. The earlier baseline and current baseline app trees are identical. Candidate app tree is identical to iteration 02. No new architectural types claimed. Prior candidate remains unpromoted pending full hard gates.

## Rendering
SwiftShader, 960×540 DPR 1, seed 12345, same fixed camera sequence and sampling script. 10 samples per shot per cold run; two pairs roughly one hour apart, 20 samples per revision per shot. P95 nearest-rank. This is a reverse-order follow-up, not a controlled same-session ABBA trial or actual GPU FPS.

| Shot | Base P50 ms | Candidate P50 ms | Base P95 ms | Candidate P95 ms | Draw P50 | Triangle P50 |
|---|---:|---:|---:|---:|---:|---:|
| overview | 108.0 | 104.0 | 174.6 | 135.3 | 8528 → 8528 | 1.65181e+06 → 1.65587e+06 |
| port | 57.55 | 58.3 | 114 | 102 | 3486 → 3485 | 946573 → 948923 |
| west | 24.35 | 26.3 | 40.5 | 42.5 | 955 → 955 | 511648 → 512942 |

Individual pairs (show variance):
| Shot/pair | Base P50 | Candidate P50 | Base P95 | Candidate P95 |
|---|---:|---:|---:|---:|
| overview / a | 105.6 | 99.9 | 174.6 | 135.3 |
| overview / b | 112.7 | 105.55 | 229.9 | 136.1 |
| port / a | 65.3 | 58.3 | 180.7 | 78.5 |
| port / b | 42.15 | 60.1 | 82 | 103.5 |
| west / a | 26.65 | 23.4 | 48.6 | 45.1 |
| west / b | 21.85 | 29.25 | 28.6 | 42.5 |

Both new runs had zero console/request errors. Plan bytes identical; independent audit found no reported violations. The GPU render node exists but Technobot user cannot read it. Actual GPU FPS, 720p/1080p, full tour, motion/legacy collision and independent all-region evaluation remain open. No final performance acceptance or 9-point rating.

## Spatial-composition implementation
New `tools/qa/audit-composition.mjs` measures exact axis-aligned orientation, closest neighbor within the same district and 12u, parallel frontages (including opposite yaw), same frontage row within .15u, and nearest facility distance within a district. It is a diagnostic, not an artistic score; facility distance is Euclidean, not route length. Counts for actual plan: 255/255 axis-aligned; 173/253 parallel nearest-neighbor pairs; 71/253 same-row pairs. 185/185 homes have a local facility. All eight regions represented. The two plans have identical composition metrics: silhouette-only changes cannot fix the layout.

The main/candidate renders (overview, port, west) retain prior orthogonal settlement structure. Earlier visual comparison shows changes localized to small residential silhouettes; not a regional identity or urban layout solution. New QA tests exercise mixed rotations, isolated districts, frontage alignment, invalid input and deterministic order. Main unit suite and static module checks passed.

Next: test authored district layouts with intentional voids and varied frontage offsets while preserving full footprint/road/entry audit. Capture all eight regions at fixed close-up coordinates, expand actual distinct shapes and landmarks only with matched visual evidence. Continue candidate branch; do not merge world code before gates.

[Metrics](iteration-03-metrics.json) · [Composition](iteration-03-composition.json) · [Plan audit](iteration-03-audit.json) · [Residential audit](iteration-03-residential.json).

- overview: [baseline](iteration-03-base-overview.jpg) / [candidate](iteration-03-candidate-overview.jpg)
- port: [baseline](iteration-03-base-port.jpg) / [candidate](iteration-03-candidate-port.jpg)
- west: [baseline](iteration-03-base-west.jpg) / [candidate](iteration-03-candidate-west.jpg)

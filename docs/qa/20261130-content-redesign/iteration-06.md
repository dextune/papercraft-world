# Iteration 06 — legacy port residence mass and facade diversity

Baseline 216c5c705bf853947f2eb43c36e95f59c1f5e6a6; isolated candidate 73030acbd0a45247aca2dd6518b2bba45fa8b774 (content-redesign-r6), rebased r5 roof experiment on current main. R4 planned settlement candidate remains separate. Technobot unique tmux and shared flock, separate worktrees.

## Actual implementation
- Six authored mass/facade recipes at all 16 existing port residence sites: low quay cottage, narrow merchant tower, asymmetric artisan shop-house, two-storey canal terrace, stepped main/annex, and paired wharf. The last two have distinct offset masses; roof profiles and actual front card dimensions differ. One to three storeys are conveyed by different heights and window/door layouts, plaster/brick prints. This is not six palette variants.
- Original placement, anchor, yaw and maximum footprint envelope retained. Split masses reserve gaps between eaves. Stable distance-ranked assignment, nearest same recipe 0/16 (unit test); actual scene recipe counts: {'quay-cottage': 2, 'merchant-tower': 3, 'artisan-house': 3, 'canal-terrace': 3, 'stepped-annex': 3, 'paired-wharf': 2}. Counts are recipe identities, not independent whole-world structural catalog acceptance.
- 51/51 tests, 99 JS modules and 374 local import edges passed. The strict byte-identity check failed: 5 formerly legacy-occupied grid cells become free; only before/after occupancy report counters change, and all other plan fields are identical. Record this difference rather than claiming exact preservation. Legacy collision/footprint semantics require further review. Independent audit: {"parcels": 315, "residents": 555, "terrainViolations": [], "parcelOverlaps": [], "invalidFieldShapes": [], "invalidFieldExtensions": [], "invalidResidentReferences": [], "sampledOtherNewBuildingCrossings": []}. Browser errors / request failures baseline 0/0, candidate 0/0. Analytical footprint tests do not prove dynamic legacy collision or every fold.

## Matched rendering
SwiftShader 960×540 DPR 1, seed 12345, identical camera/time, 20 samples per shot, nearest rank P95. Candidate first, baseline second. Submission plus gl.finish wall time, not actual presented GPU FPS.
| Shot | P50 ms | P95 ms | Draw P50 | Triangles P50 |
|---|---:|---:|---:|---:|
| overview | 108.20 → 117.95 (+9.0%) | 123.20 → 182.00 (+47.7%) | 8530 → 8671 | 1651810 → 1652582 |
| port-homes | 34.30 → 27.35 (-20.3%) | 51.00 → 57.30 (+12.4%) | 2007 → 2106 | 535472 → 536044 |

Build 12606 → 12917 ms, prints 1486 → 1610. Single run per revision, not robust P95 acceptance. Actual GPU inaccessible (/dev/dri/renderD128 unreadable), full tour, 720p/1080p and independent art assessment remain open. Overview P95 exceeds the 1.20x provisional gate; the candidate is not merged. No claim of non-regression beyond sampled data.

## Visual evaluation / next
Matched port closeups show different heights, widths, front openings, light plaster accents, and secondary masses instead of repeated identical three-window rows. Remaining problems: dark slate roof palette, regimented placement, plain side walls, visibly narrow separation of split masses and the majority of untouched legacy regions. No independent scoring or claim of 9/10. Next: improve silhouette/material hierarchy with fewer roof card draws, audit actual fold clipping, diversify other legacy regions after performance verification. Preserve the separate r4 and r5 candidates.

Reproduce: CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell PAPERCRAFT_QA_SAMPLES=20 python3 tools/qa/browser-legacy-homes.py /path/to/app /tmp/legacy-homes --west (candidate first, baseline second).

[Baseline overview](iteration-06-base-overview.jpg) / [candidate overview](iteration-06-candidate-overview.jpg); [baseline port](iteration-06-base-port-homes.jpg) / [candidate port](iteration-06-candidate-port-homes.jpg); [baseline metrics](iteration-06-base-metrics.json) / [candidate metrics](iteration-06-candidate-metrics.json); [independent plan audit](iteration-06-audit.json); [plan differences](iteration-06-plan-diff.json).

# Iteration 05 — legacy port roof diversity

Baseline 09d5d43e617a4bec91fce9132f4d2e6adc8bdcb0; isolated candidate 62c0ed408f154070c5941daba7b26166ac52ff7a (content-redesign-r5). This is an independent legacy-port experiment on main, not a merge of the unpromoted r4 settlement candidate. Technobot separate worktrees, unique tmux and shared flock. User priority: replace repeated legacy houses.

## Implementation and correctness
- Sixteen authored legacy port homes formerly share a single gable silhouette despite three size/paint classes. Add offset gable, clipped ridge, shed and mansard cross-sections; deterministic distance-ranked selection. Preserve original authored front facades, sites, width/depth and max profile height. Paper roof cards retain hinged folding. Existing default gable path retained; the alternate roof parts API requires follow-up before broader reuse.
- Actual scene inspection: {'gable': 2, 'offset': 4, 'clipped': 4, 'shed': 3, 'mansard': 3}. All five profiles present. Static authored nearest same profile 16/16 → 0/16; this is roof ID repetition, not independent visual identity.
- 49/49 unit tests; 98 JS modules and 373 local import edges pass. Actual living plan byte-identical; independent audit 315 parcels, 555 residents, zero listed violations. Console/request errors 0/0 for both. Full legacy dynamic collisions, folding edge closeups and tour not verified.

## Matched render measurements
SwiftShader 960×540 DPR 1, seed 12345; 20 samples per shot, P95 nearest rank (19th of 20). Submission + gl.finish wall time, not presented FPS. First capture attempt was interrupted due to prolonged camera/capture latency; only the complete matched direct-canvas capture run is used here. Same script, camera/time and renderer for baseline and candidate, one run each.

| Shot | P50 ms | P95 ms | Draw P50 | Triangles P50 |
|---|---:|---:|---:|---:|
| overview | 108.40 → 110.10 | 136.00 → 119.60 | 8530 → 8572 | 1651810 → 1652090 |
| port-homes | 34.60 → 32.00 | 77.50 → 56.00 | 2007 → 2043 | 535472 → 535712 |

Actual build 13250 → 13254 ms, prints 1486 → 1560; single run, not a speedup claim. Two-shot software timing stays inside provisional thresholds, but draw calls increase and there is no reverse-order run or actual GPU access (/dev/dri/renderD128 unreadable). No independent acceptance or full tour/720p/1080p. 

## Visual comparison and next step
Matched port-home captures reviewed: changed silhouettes and roof seams are visible; the dark slate palette and repeated three-storey front facade still dominate, so the overall composition improvement is limited. The candidate does not resolve the user's complaint yet. Keep code isolated rather than promoting without hard gates. Next: distinctive facade/roof material and massing, stepped street fronts, additional legacy regions; integrate r4 only after separate acceptance. No 9/10 rating or catalog count claim.

Reproduce: CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell PAPERCRAFT_QA_SAMPLES=20 python3 tools/qa/browser-legacy-homes.py /path/to/app /tmp/legacy-homes --west.

[Baseline overview](iteration-05-base-overview.jpg) / [candidate overview](iteration-05-candidate-overview.jpg); [baseline port homes](iteration-05-base-port-homes.jpg) / [candidate port homes](iteration-05-candidate-port-homes.jpg); [baseline metrics](iteration-05-base-metrics.json) / [candidate metrics](iteration-05-candidate-metrics.json); [plan audit](iteration-05-audit.json).

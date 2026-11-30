# Iteration 07 — unfolded port-home shadow batching

Baseline d51ad72dd5490a02d934ee2782fd603dc9b4288e; candidate 00fc70208c40db8fce717aa76a5e305a36be746f (content-redesign-r7). Reapplied the previous six port residence recipes on latest main and batched only their opaque shadow casters once linked folds are fully open (p >= .95). The original printed meshes remain for the color pass and the original shadow flags are restored on folding. The proxy follows the outer hinge and has colorWrite/depthWrite disabled. No geometry recipes or facade prints changed relative to r6. This is a performance experiment, not another increase in archetype count.

The first trial failed on restart because a shadow-only mesh was traversed by the linked fold callback; it was rejected. The correction snapshots the actual folding children before the shadow proxy is attached. 51 unit tests passed; 100 JS modules and 376 import edges checked. Actual scene recipe counts: {'quay-cottage': 2, 'merchant-tower': 3, 'artisan-house': 3, 'canal-terrace': 3, 'stepped-annex': 3, 'paired-wharf': 2}. Independent plan audit: see JSON. Changed top-level plan keys: ['after', 'before']. The five-cell occupancy difference from r6 remains subject to legacy safety review. No full-tour, all-region art, dynamic legacy collision, or physical GPU validation. Actual GPU device permission is unavailable.

## Matched rendering
SwiftShader 960×540 DPR 1, seed 12345, baseline first then candidate; 20 samples per shot, nearest-rank P95. Submission plus gl.finish wall time, not presented FPS.

| Shot | P50 ms | P95 ms | Draw calls P50 | Triangles P50 |
|---|---:|---:|---:|---:|
| overview | 116.55 → 110.80 | 138.80 → 157.90 | 8530 → 8421 | 1651810 → 1653942 |
| port-homes | 33.45 → 37.10 | 54.60 → 63.30 | 2007 → 1852 | 535472 → 537028 |

Comparison with earlier r6 capture (same nominal conditions, separate run) mean absolute JPEG RGB differences on 0–255 scale: {'overview': 0.0, 'port-homes': 0.0001716820987654321}. See comparison JSON for opened/closed shadow audit and raw prior/new medians. This is not an independent art assessment or a robust ABBA performance comparison.

## Disposition
Candidate remains isolated; no world code promoted on main because full hard gates remain unresolved. Next: complete motion/collision and GPU regression gates, reduce repeated legacy homes outside the port, and validate actual GPU performance. Preserve separate r4/r5/r6 candidates. No 9/10 claim.

[Baseline overview](iteration-07-base-overview.jpg) · [candidate overview](iteration-07-candidate-overview.jpg) · [baseline port](iteration-07-base-port-homes.jpg) · [candidate port](iteration-07-candidate-port-homes.jpg) · [raw baseline](iteration-07-base-metrics.json) · [raw candidate](iteration-07-candidate-metrics.json) · [comparison](iteration-07-comparison.json) · [plan audit](iteration-07-audit.json).

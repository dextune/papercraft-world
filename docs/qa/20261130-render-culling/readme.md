# Render visibility and motion culling

Baseline: 5c5b1e35e1b53aa1dcf07527ed0369f0b57a1e8c. Independent clone on Technobot, tracked tmux session. Preserve the current world plan and full-quality output.

- One camera/shadow frustum context per render, reused by scheduled residents, animals, birds, surf and firs. Shadow projection is updated only on actual refreshes.
- Stateful animal path integration remains exact at every simulation step. Defer matrices/uploads until a batch intersects the final view or shadow frustum. Birds and surf evaluate their authored time-dependent motion directly at render time. Full-path/swept geometry bounds include translation, scale, arbitrary rotation and bob.
- Partition 379 shoreline strips and whitecaps into 18 64u chunks. Fir animation is evaluated once per visible render; static card batches, fixed rock/tree/ruin meshes and trackbed use frustum culling.
- Preserve externally controlled orchard wagon horse: its manual matrices must not be overwritten by the general animal render hook. First motion test exposed this exception, subsequently fixed and retested. A pre-existing open-sea bird clock bug produced NaN matrices for 11 seabirds; pass the actual time and restore finite poses.

## Rendering comparison
Chromium SwiftShader, 960×540 DPR 1, same seed, fixed-size test/capture, same camera/time. Three samples per shot per revision; submission plus gl.finish wall time (not presented FPS).

| Metric | Baseline | Candidate | Change |
|---|---:|---:|---:|
| overview ms | 110.6 | 87.8 | -20.61% |
| overview draws | 8517.0 | 8528.0 | +0.13% |
| overview triangles | 1652922.0 | 1651806.0 | -0.07% |
| port ms | 50.3 | 45.0 | -10.54% |
| port draws | 3573.0 | 3486.0 | -2.43% |
| port triangles | 1010788.0 | 946584.0 | -6.35% |
| build (single run, ms) | 16338 | 13342 | — |
| Unit tests | 42 | 45 | — |
| Console/request errors | 0 | 0 | — |

The additional chunks slightly increase overview draw calls; close-up culling reduces geometry. Single startup timings are noisy. No actual GPU FPS/P95 or full 150s tour gate claimed. West candidate sample is retained in metrics without a same-run baseline. JPEG RGB mean absolute difference, 0–255 scale: {'overview': 0.008254243827160493, 'port': 0.0}. Candidate images checked visually. The generated plan is exactly identical in all comparisons; homes 185, facilities 70, residents 555, farms 60, coverage 68.40%.

## Motion regression
Independent fixed-clock comparison at 640×360, auto RAF disabled, identical seed, seven snapshots with camera changes, returning to port and automatic tour cut. For every active valid baseline actor the candidate matrix is exactly equal; candidate finite matrices and sampled geometry inside swept bounds. Existing non-finite seabird batch is excluded only from equality comparison (all candidate poses finite). Surf active instances match counters and sampled vertices stay inside bounds.

| Shot | Animal/bird matrices | Surf matrices | Compared actor matrices | Max error |
|---|---:|---:|---:|---:|
| overview | 253 → 253 | 379 → 379 | 242 | 0 |
| port | 253 → 186 | 379 → 154 | 175 | 0 |
| west | 253 → 131 | 379 → 99 | 131 | 0 |
| coast | 253 → 130 | 379 → 155 | 119 | 0 |
| taiga | 253 → 98 | 379 → 0 | 98 | 0 |
| port-return | 253 → 186 | 379 → 154 | 175 | 0 |
| tour-cut | 253 → 98 | 379 → 28 | 98 | 0 |

The 158 firs remain inside the conservative shadow/view envelope in these sampled shots; do not claim fir culling savings there. Legacy dynamic collisions and GPU device access still unverified. Unit tests 45; 97 JS modules, 371 import edges static validation. Independent plan audit: 315 parcels, 555 residents, no reported violations.

Reproduce:
- `python3 tools/qa/check-modules.py`
- `node --test tests/unit/*.test.mjs`
- `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-motion-culling.py /path/to/baseline/app app /tmp/motion-culling`
- `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-render-perf.py app /tmp/render-perf --west`
- `node tools/qa/audit-living-plan.mjs /tmp/render-perf/plan.json`

[Raw render metrics](metrics.json) · [motion audit](motion-audit.json) · [plan audit](plan-audit.json) · [overview](after-overview.jpg) · [port](after-port.jpg) · [west](after-west.jpg).

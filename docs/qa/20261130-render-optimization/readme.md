# 2026-11-30 — rendering optimization

Baseline: 47985f68cf1228d56cec9a8753919e1f9b8ee06b (iteration 13).
The user's priority is interactive render speed. No removal of buildings, residents, facilities, fields or freight.

## Changes
- Compact complete, disjoint indexed triangle groups by material. Skip unsafe transparency, unusual blending, partial draws, invalid group layouts. 30 geometries; 2,778 per-mesh material-group submissions eliminated. Largest material-group count per geometry fell from 1,164 to 9.
- Bypass the intermediate full-screen DoF copy when the configured blur radius is zero. Retain depth grading, SSAO, sharpen, haze and actual blur when enabled.
- Compact meadow instances against the existing occupancy mask (850→514 tufts; 330→193 flowers). These removed instances were already hidden by zero-scale matrices, not visible content. Bake transforms once, animate grass in the vertex shader with a single time uniform. Preserve the wind formula and rotate normals consistently.
- Skip fully settled, windless hinges. Live shadow maps reuse frames with a 15 simulation-Hz refresh interval and immediate invalidation for camera cuts, lighting changes, reset, open/close and manual capture.
- Live preview auto-resolution uses smoothed RAF intervals, hysteresis and cooldown (65–100%). Explicit fast mode uses 75% linear scale when no fixed size/SS, 2048px shadows, half PCSS taps and 2× MSAA. Full mode and test/capture lock full quality; explicit size and SS retain resolution. Actual frame clock integration remains unchanged.

## Matched high-quality comparison
Chromium headless SwiftShader (software), 960×540, DPR 1, ?test&capture&size=960x540, identical deterministic Math.random seed, restart and fixed step at t=8, overview and port camera, three measured frames each. Renderer info accumulated across all render passes. Medians:

| Metric | Baseline | Optimized |
|---|---:|---:|
| Overview draw calls | 11663 | 8491 |
| Port draw calls | 6561 | 3554 |
| Overview submission+gl.finish wall ms | 85.9 | 80.9 |
| Port submission+gl.finish wall ms | 53.6 | 43.2 |
| Full-screen post passes + scene | 3 | 2 |
| Overview triangles | 1666362 | 1652646 |
| Port triangles | 1040548 | 1026832 |
| All multi-material mesh groups | 11244 | 8466 |
| Initial build (single run; not a speedup claim) | 12451ms | 13504ms |
| Console/request errors | 0 | 0 |

Draw-call reduction: 27.2% overview and 45.8% port. CPU-facing submission+finish medians improved by 5.8% and 19.4%. These short measurements are **not** actual-GPU presentation FPS/P95; SwiftShader and asynchronous driver scheduling limit interpretation. No full-tour or GPU gate claimed. JPEG per-channel MAE against the baseline: 0.00572/255 overview, 0.01295/255 port. Fixed high-quality images remain visually close; dynamic scene counts unchanged. 185 homes, 70 facilities, 555 residents, 50 farms, 255 buildings; provisional fixed-denominator coverage 67.53%.

Live auto and fast smoke: auto reduced preview to 0.84 scale under load (806×453); fast rendered 720×405 at 0.75 scale, 2× MSAA. 6 shadow updates across 12 sampled RAF callbacks in each mode. Both modes had zero console/request errors and identical actual generated plan. Initial RAF timestamps include a scheduling discontinuity, so the raw intervals are retained but not used to claim FPS. Plan audit: 305 parcels, 555 residents, no reported terrain, overlap, reference, shape or sampled new-building crossing violations.

## Verification
37 unit tests; syntax, paths and cycle check across 92 modules. Reproducible tools:
- `python3 tools/qa/check-modules.py`
- `node --test tests/unit/*.test.mjs`
- `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-render-perf.py /path/to/app /tmp/render-perf` (run separately against baseline and candidate)
- `CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-render-live.py app /tmp/render-live auto fast`
- `node tools/qa/audit-living-plan.mjs /tmp/render-live/auto.json`

Evidence: [metrics](metrics.json), [audit](plan-audit.json), [overview before](before-overview.jpg), [overview after](after-overview.jpg), [port before](before-port.jpg), [port after](after-port.jpg), [auto preview](auto-port.jpg), [fast preview](fast-port.jpg).

Remaining: actual GPU paired benchmarks at 1280×720/1920×1080, full camera tour, chunk culling and measured per-zone simulation LOD. Initial build time needs repeat measurement. All coverage/connection/visual gates remain unchanged.

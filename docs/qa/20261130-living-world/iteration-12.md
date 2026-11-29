# Iteration 12 — scheduled agricultural freight

Baseline: 5cc108cadce674ffb8b23626728600732cf2060e. The count targets for buildings, residents and cultivated parcels are already within range, but the economic network is not functional. Add actual farm-to-receiver handcart journeys over the final registered safe road network, with a deterministic 160-second round trip, loading at farm access, cargo-colored outbound movement, four-second unloading at the receiving facility and empty return. Receivers are real existing generated markets, mills, barns, warehouses, bakeries, inns or caravanserais, prioritized by crop and travel cost. Each cart has a small modeled paper operator; the 30 operators are vehicle visual elements, not counted as additional modeled residents. Existing resident/farm schedules remain unchanged.

| Metric | Iteration 11 | Iteration 12 |
|---|---:|---:|
| Homes / facilities / residents | 185 / 70 / 555 | 185 / 70 / 555 |
| Farms / farm workers | 50 / 50 | 50 / 50 |
| Settlement candidates | 14 | 14 |
| Occupied / fixed denominator u² | 9444 / 13984 | 9444 / 13984 |
| Provisional coverage | 67.53% | 67.53% |
| Served road components | 5 | 5 |
| New freight vehicles | 0 | 30 |
| Receiving facilities served | 0 | 14 |
| Total one-way freight route length | 0 | 639u |
| Scene meshes / instances | 3261 / 3414 | 3263 / 3474 |
| Shadow-casting meshes | 1296 | 1296 |
| New building batching | 100% | 100% |
| Freight batching | — | 100% (2 meshes) |
| Console/request errors | 0 | 0 |
| One-run browser build ms | 11903 | 12624 |
| Unit tests | 29 | 32 |

## Experiments and verification
- First candidate reserved each destination permanently: 19 carts, below the 25–50 vehicle target. Reusing receivers only when whole-cycle spacing tests succeed raises the count to 30; reject conflicting phase/route candidates. Of 50 farms, 44 have a candidate receiver within 4–64u on the same safe road component; 14 of those remain unserved by the spacing/endpoint allocator and six have no eligible candidate.
- Each cart geometry is validated against a 0.35u horizontal bounding radius. Orthogonal road center paths are sampled at 0.2u with perimeter probes against safe registered ROAD cells. Cart pairs maintain at least 1.25u separation at every half-second sample across the shared 160s period; bounded center speed (1u/s) allows at most 0.5u relative movement between nearest samples, sufficient for the 0.7u combined geometry radius. No claim is made about dynamic collisions with pedestrians, legacy traffic or geometry omitted from the occupancy registry.
- Actual browser plan matches the frozen-fixture freight audit exactly, and the entire pre-existing browser plan excluding the new freight field matches iteration 11 exactly. 305 parcels and 555 resident routes pass existing audit. No change to denominator, land reservation, building coordinates, field shape, residents, or existing 675 hinge pieces.
- Actual renderer clock audit after restart and at 10/27/60 seconds (then restart and 10 seconds): 180 cart state checks, including 27 loaded and 153 empty instances; maximum measured position and cargo-scale error zero, yaw matrix error < 2e-16. Overview and outbound close-up inspected at Chromium/SwiftShader 960×540. The small handcart is visible on the road; operator gait and physical cargo handling are still simplified. No additional texture printing or shadow pass.
- 32 unit tests, 88 JS modules, 354 local import edges pass. Initial build +6.1% versus the previous one-run software observation; freight planning stage 206ms. Actual GPU render node is not accessible by the SSH account. No claim of FPS/P95 acceptance, full-tour or final coverage acceptance.

Reproduction:
```sh
node tools/qa/trial-freight.mjs
node --test tests/unit/*.test.mjs
python3 tools/qa/check-modules.py
CHROMIUM_EXECUTABLE=/path/to/chrome-headless-shell python3 tools/qa/browser-freight.py /tmp/freight-qa
```

## Next
Reserve actual off-road loading bays to unblock shared narrow access, connect worker/transport schedules and expand to other commodities. Revisit the largest isolated eligible areas with precise legacy footprints and lawful pre-existing crossing access; five served road components remain separated and 90% land use remains unmet. Actual GPU/full-tour validation is still pending.

Evidence: [overview](iteration-12-overview.jpg), [freight close-up](iteration-12-freight-close.jpg), [metrics](iteration-12.json), [freight audit](iteration-12-freight.json), [parcel audit](iteration-12-audit.json).

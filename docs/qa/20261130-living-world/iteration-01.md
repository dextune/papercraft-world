# Iteration 01 — spatial foundation

Baseline: 18be1d5f55f8fadd4a2c70863720d0c0ab22edca.

- Extracted rendering-independent map data, land/water and protected-zone classification, conservative 1u occupancy raster, existing-road/field reservations and deterministic local road routing.
- 67 JS modules / 301 local import edges, 7 unit tests passed. No runtime content changes in this iteration; browser and full footprint audits pending. The coverage reporter is provisional; it must not be equated with the final 90% metric until the legacy inventory and denominator are reviewed.
- Next: inventory opened legacy geometry, generate pilot settlements, batch buildings and render/test before adoption.

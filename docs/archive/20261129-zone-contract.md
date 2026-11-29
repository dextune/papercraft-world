# Wide world — zone builder contract

One page, one camera, one light. `scene.js` owns the harness, the printed ground (`map.js`), the people system
(`folk.js`), the camera tour and the step loop. Each `zone_*.js` builds ONE region of the map as a self-contained
miniature of its chapter. Modules must be self-contained: copy whatever print/builder idioms you need from
`chapters/<NN>/*.js` INTO your zone file — never import across chapter folders, never edit shared files
(`scene.js`, `map.js`, `folk.js`, `harness.js`, `index.html`, `papercraft/`).

## Signature

```js
export function buildXxxZone(H, zone, folk, ctx) {
  // zone: { cx, cz, w, h } — the region rect, centre + extent in world units (1 unit ~ 1 cm)
  // KEEP every piece inside [cx-w/2+7, cx+w/2-7] x [cz-h/2+7, cz-h/2-7]. Sea zones share water visually:
  // staying inside matters most where rects adjoin land.
  // ctx: { life, THREE, MC } — shared life (bursts/flocks), THREE, the map palette
  return { update(dt, t) {}, reset() {} };
}
```

`update(dt, t)` runs on the harness clock every step, forever — drive continuous loops by time (breaching whales,
a circling train, blinking lighthouse), not one-shot timelines. There is no film restart: the world is ambient and
always on. `H.cue` fires once at start; use it only for open choreography. `reset()` restores your initial state.

## Scale (read chapter files for proportion, then scale to these)

- paper figure: 1.5 tall (folk). ships: 8–14 long (war fleets may reach 18). whales: 8–12. houses: 2.5–4 tall.
  lighthouse/trees: 4–7. train: 10–16 total. whale spouts/fireworks bursts: 4–8 tall.
- Density: this is one frame of a big map, not a close-up — silhouette-first. 60–160 pieces per zone is plenty.
  Share prints (`H.printed` + `materials` reuse, or one paint fn per card family); keep total print cost low
  (watch the capture print log: aim < ~600 ms for your zone's prints).

## People (mandatory — the user asked for people everywhere)

`folk.add(x, z, { y = 0, yaw, kind, path })` — kinds: 'town' | 'sailor' | 'soldier' | 'robed' | 'child'.
`path: { pts: [[x,z], ...], speed = 1.1, pause = 0.8 }` walks a ping-pong loop along the waypoints forever.
Every zone gets at least 4–14 figures that fit its story: sailors on decks/docks, soldiers at the landing,
robed cameleers in the desert, townsfolk in the port, fishermen near the whales, etc. `y` lifts them onto decks
and bridges. They are ONE instanced mesh — free, so be generous.

## Idioms (copy from chapters)

- `H.popup(pts, paint, { x, z, yaw, order, sway, res })` — standing cards; `H.stack` — layered relief (hills,
  dunes, mist banks); `hinge(card, { at, yaw, open })` from paperkit-3d for models; `prismFold`, `crossCard`,
  `boxFold` for hulls/buildings; `H.glowing(group)` for lit windows/lava/fireworks glow; `H.lamp(x,y,z,k)`.
- Reference implementations: `chapters/01_whales/whales.js` (sea creatures, hinged rigs, spouts/confetti),
  `chapters/02_arctic/arctic.js` (ships, ice, bears), `chapters/09_train/{train,valley,rail}.js` (the train,
  viaduct, valley), `chapters/10_desert/{caravan,dunes,oasis,storm}.js`, `chapters/06_volcano/volcano.js` (lava
  uv-scroll ribbons, island), `chapters/04_turtle/{turtle,war,naval}.js` (fleets, cannon fire, wakes),
  `chapters/05_landing/*.js` (landing craft, soldiers, beach), `chapters/07_storm/storm.js` (lighthouse, wreck,
  rain), `chapters/08_canal/{canal,boat,town}.js` (locks, bridges, town), `chapters/03_fireworks/fireworks.js`
  (bursts, wake ribbons), `chapters/03_fireworks/naval.js` (makeWake).
- Confetti/embers: `ctx.life.bursts(...)` once in your builder, then `.spawn(...)` from update (see whales.js
  usage). Mist: `ctx.life.mist(...)` is scene-level — prefer your own `H.stack` haze cards instead.

## Verification

The world page is `world/index.html`. Capture stills:
`python ../papercraft-skill/skills/papercraft/scripts/capture.py . myshot:time=20 --page world/index.html --out world/qa --size 960x540`
(the page file is world/index.html; cwd is the repo root). Look at your zone at 100%. No build step, no lint:
`node --input-type=module --check < zone_yourname.js` for syntax. Do not edit any file but your own zone module(s).
Report back: what you built, piece/folk counts, print ms, what you verified visually, remaining issues.

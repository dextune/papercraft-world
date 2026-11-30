# Papercraft World

A pop-up papercraft world voyage, rendered live in the browser with three.js — one continuous printed
sea-and-continent you look *down into*, the way you look into an opened pop-up book. Every piece is printed
cardstock: cut edges, layered prints, soft coloured shadows, pieces standing on hinges, a tilt-shift macro lens.
No image assets, no textures downloaded — every print is generated procedurally at load time.

![Papercraft World — the full page](docs/assets/screenshots/world-overview.jpg)

## The world

A single page (~280 × 170 world units) carries ten regions, toured by a slow cinematic camera:

- **Arctic shelf (NW)** — the icebreaker channel, a convoy, bears, the aurora
- **Train valley (N)** — steam train on a looping line, arched stone viaducts over the river, meadows
- **Desert (NE)** — dunes, a camel caravan, an oasis, mesas, the far sandstorm wall
- **Whale sea (W)** — breathing whales, spouts, dorsal fins, waterline slicks, drifting mist
- **The heartland (centre)** — villages, a crossroads market, pasture with herds, a horse paddock,
  orchards, hedgerows, fields
- **Port city (E)** — stepped canal locks with a descending narrowboat, moored and sailing fleets,
  fireworks over the bay
- **The steppe (E)** — a nomad camp of felt yurts, stick fences, grazing horses
- **Volcano island (E)** — a lava cone, uv-scrolling lava rivers, black-sand and basalt shorelines,
  a fleeing village
- **Storm coast (SE)** — a lighthouse, a wreck heeled on the rocks, a rowing rescue boat trailing
  a foam wake, whitecaps, lightning
- **Landing beach (S)** — dunes, surf rows with fading wave resets, shore birds

Hundreds of printed-card pieces — pop-up crosses, folded boxes, prism extrusions — instanced and merged
for performance, with fauna (sheep, horses, goats, gulls, seals, camels) wandering mini-paths, birds in
formations, smoke, glints on canal water, and paper-textured light throughout.

## Running it

Serve the app directory over HTTP (ES modules don't load from `file://`) and open `index.html`:

```sh
python -m http.server 8642 --directory app
# then browse to http://127.0.0.1:8642/
```

Any static server works. No build step, no install — three.js loads from a CDN import map.

### URL switches

| flag | effect |
|---|---|
| `?walk` | walk the world (WASD / arrows), a hero on the page |
| `?mood=golden\|dusk\|night` | relight the world |
| `?still` | the fixed overview, no walking |
| `?roam` | full-resolution prints everywhere (heavier) |
| `?size=1080x1920` | render exactly that frame, scaled to fit |
| `?aspect=9:16` | a vertical frame in the window |
| `?capture` | hide the UI hint, lock full render quality |
| `?quality=fast` | lower GPU load: 75% preview scale, 2048px shadows, 2× MSAA |
| `?quality=full` | lock original full-resolution preview and per-frame shadows |
| `?legacy` | disable new Living World settlements for comparison |

## Project layout

```
AGENTS.md         development and repository rules
README.md         this page
app/index.html    static application entry point
app/src/core/    scene orchestration and rendering harness
app/src/world/   map, terrain, regions, and land/sea/ambient content
app/src/assets/  shared building, fauna, and vehicle factories
app/src/systems/ population and transport
app/src/shared/  reusable geometry, materials, batching, spatial and animation helpers
app/vendor/      upstream papercraft kit
tools/qa/        static and browser QA tools
tests/unit/      unit tests
docs/             architecture, plans, QA, screenshots, and license
```

- [Documentation index](docs/readme.md)
- [Living World development plan](docs/plan/20261130-living-world/readme.md)
- [Task list](docs/plan/20261130-living-world/tasklist.md)
- [Target source structure and migration](docs/plan/20261130-living-world/repository-layout.md)
- [Active zone contract](docs/architecture/zone-contract.md)

The static publishing directory is `app/`. No build step is required. Runtime modules are organized by responsibility, with shared folded-box, material-cache, geometry, batching, terrain and motion helpers. Further consolidation and density improvements are tracked in the Living World plan. See the [refactor QA record](docs/qa/20261130-source-refactor/readme.md).

## Performance notes

- Shared camera/shadow frustums defer hidden actor matrix uploads; shoreline effects are spatially chunked. [Rendering culling verification](docs/qa/20261130-render-culling/readme.md).

- Opaque indexed material groups are compacted per geometry; zero-radius blur skips its full-screen pass.
- Live preview automatically scales internal resolution under sustained load (65–100%); fixed-size, supersampled and capture modes are protected. Shadow refresh is capped at 15 simulation Hz during live preview, with immediate invalidation on camera cuts and lighting changes.
- Meadow instances are compacted once against occupied land, and GPU wind uses a single clock uniform instead of per-frame instance-matrix uploads.
- [Render optimization measurements](docs/qa/20261130-render-optimization/readme.md).
- Shadow casting is budgeted (large casters only); prints are resolution-scaled by viewing distance.
- ~26 fps in a GPU-constrained capture environment; substantially faster on a real GPU.

## License

MIT — see [LICENSE](docs/legal/LICENSE). The papercraft kit in `papercraft/` is MIT by xikhar.

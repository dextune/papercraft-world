// fill3_wildgrass.js — plan3 NE_GAP E1 (world/plan3/NE_GAP.md): the wild grassland east of the canal,
// x 50..70 z -8..16. A wild horse herd grazing the open turf with restless runners, a small seasonal nomad
// camp (two little tents, a fire with rising smoke, cargo piles, a laundry line fluttering in the wind),
// rabbits hopping through the grass, a low-circling hawk, grass patches and layered rock outcrops.
// The spec's camp spot (44,10) is the sea inlet itself (the coast there is z≈7): the camp stands at (64,9)
// on the open shoulder instead, beside the pilgrim road's last bends. The steppe camp x≥70 and the cape
// vineyard z>20 are never touched.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { ROADS, ROADS_EXT, coastAt } from './map.js';
import { makeFauna, makeBirds, smokePlume, flap } from './fill_shared.js';
import { landBlocked, batchCards, stripShadows } from './fill_traffic.js';

const PI = Math.PI;

// ---- road clearance ----------------------------------------------------------------------------------------------
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}
function pathDist(pts, x, z) {
  let d = 1e9;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, z, pts[i], pts[i + 1]));
  return d;
}
const ALL_TRACKS = [...ROADS, ...ROADS_EXT];
function nearRoad(x, z, r = 2) {
  for (const t of ALL_TRACKS) if (pathDist(t, x, z) < r) return true;
  return false;
}
function grassBlocked(x, z) {
  if (landBlocked(x, z)) return true;     // sea, canal cut, port ground
  if (nearRoad(x, z)) return true;
  if (x < 50.5 && z < 9.5) return true;   // the canal cut's east bank works (locks and quays)
  return false;
}

// ---- flat ground card helper (fill2_shore idiom) -------------------------------------------------------------------
function flatGeoUV(pts) {
  const bb = P2.bbox(pts);
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.x0) / (bb.w || 1), (pos.getY(i) - bb.y0) / (bb.h || 1));
  g.rotateX(-PI / 2);
  return g;
}
// alphaMat: direct-canvas ground wash — printCard floods a cream 'bleed' behind low-alpha ink, so translucent
// washes must bypass it entirely (see fill3_pilgrimhills.js for the same helper).
function alphaMat(pts, draw, res = 44) {
  const bb = P2.bbox(pts);
  const W = Math.max(4, Math.round(bb.w * res)), Hh = Math.max(4, Math.round(bb.h * res));
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const q = c.getContext('2d');
  q.setTransform(res, 0, 0, -res, -bb.x0 * res, bb.y1 * res);
  draw(q, bb);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}

// ---- paints ---------------------------------------------------------------------------------------------------------
function paintTent(wall, trim) {
  return (P) => {
    const { box } = P;
    P.gradient(wall, P2.shade(wall, -0.18), 0.35); P.felt(0.55);
    // woven bands along the skirt and ridge
    P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.06, box.w, box.h * 0.12); }, trim, { lip: 0.25, shadow: 0.2 });
    P.layer((q) => { q.fillRect(-box.w * 0.2, box.h * 0.82, box.w * 0.4, box.h * 0.08); }, trim, { lip: 0.2, shadow: 0.1 });
    // the dark door slit
    P.layer((q) => {
      q.beginPath(); q.moveTo(-box.w * 0.1, 0); q.lineTo(box.w * 0.1, 0); q.lineTo(0, box.h * 0.5); q.closePath(); q.fill();
    }, '#2e2018', { lip: 0.4, shadow: 0.3 });
    // seam lines radiating from the ridge
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.shade(wall, -0.3), 0.6); q.lineWidth = 0.9 * P.px;
      for (const fx of [-0.36, -0.18, 0.18, 0.36]) {
        q.beginPath(); q.moveTo(0, box.h * 0.98); q.lineTo(box.w * fx, 0); q.stroke();
      }
    });
  };
}
function paintFire(P) {
  const { box } = P;
  P.gradient('#c85c2a', '#8a3418', 0.3); P.felt(0.4);
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w * 0.3, 0); q.quadraticCurveTo(-box.w * 0.1, box.h * 0.7, 0, box.h); q.quadraticCurveTo(box.w * 0.15, box.h * 0.6, box.w * 0.3, 0); q.closePath(); q.fill(); }, '#e88a3a', { lip: 0.3, shadow: 0.1 });
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w * 0.12, 0); q.quadraticCurveTo(0, box.h * 0.4, box.w * 0.1, 0); q.closePath(); q.fill(); }, '#f2c86a', { lip: 0.2, shadow: 0 });
}
function paintCargo(P) {   // bales and sacks of a travelling camp
  const { box } = P;
  P.gradient('#a8895e', '#7a6242', 0.4); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5a422c', 0.7); q.lineWidth = 1.1 * P.px;
    // rope bindings
    q.beginPath(); q.moveTo(0, 0); q.lineTo(0, box.h); q.stroke();
    q.beginPath(); q.moveTo(-box.w / 2, box.h * 0.5); q.lineTo(box.w / 2, box.h * 0.5); q.stroke();
  });
  // a rolled carpet on top, red banded
  P.layer((q) => {
    q.beginPath(); q.ellipse(0, box.h * 0.92, box.w * 0.4, box.h * 0.14, 0, 0, 7); q.fill();
  }, '#a04434', { lip: 0.3, shadow: 0.2 });
  P.marks('rivet', { color: '#6a5238', alpha: 0.3, size: 0.02, density: 1 });
}
function paintCloth(hue) {
  return (P) => {
    const { box } = P;
    P.gradient(hue, P2.shade(hue, -0.12), 0.4); P.felt(0.45);
    P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.08, box.w, box.h * 0.14); }, P2.shade(hue, -0.3), { lip: 0.2, shadow: 0.1 });
    P.marks('rivet', { color: P2.shade(hue, -0.2), alpha: 0.25, size: 0.02, density: 1 });
  };
}
function paintOutcrop(P) {   // flat-bedded sedimentary ledge stone, grass invading the cracks
  const { box } = P;
  P.gradient('#9a8f7c', '#6e6656', 0.3); P.felt(0.5);
  P.draw((q) => {   // the bedding planes: strong horizontal breaks
    q.strokeStyle = P2.rgba('#57503f', 0.7); q.lineWidth = 1.4 * P.px;
    for (const fy of [0.32, 0.58, 0.8]) {
      q.beginPath(); q.moveTo(-box.w / 2, box.h * fy); q.lineTo(box.w / 2, box.h * fy + box.h * 0.03); q.stroke();
    }
    // cracks
    q.lineWidth = 0.9 * P.px;
    for (const fx of [-0.25, 0.15, 0.4]) {
      q.beginPath(); q.moveTo(box.w * fx, box.h * 0.32); q.lineTo(box.w * fx + box.w * 0.02, box.h * 0.58); q.stroke();
    }
  });
  P.layer((q) => {   // grass poking over the top edge
    q.strokeStyle = P2.rgba('#7a8a4e', 0.8); q.lineWidth = 1 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = -box.w * 0.4 + i * box.w * 0.15;
      q.beginPath(); q.moveTo(x, box.h); q.lineTo(x + box.w * 0.02, box.h + box.h * 0.1); q.stroke();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.marks('rivet', { color: '#5e5646', alpha: 0.3, size: 0.02, density: 1 });
}
function drawGrassTuftPatch(q, box) {   // the wild-grass ground print: dense tuft scribbles over a pale graze wash
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  q.beginPath(); q.ellipse(cx, cy, box.w * 0.44, box.h * 0.4, 0, 0, 7);
  q.fillStyle = P2.rgba('#9aa862', 0.35); q.fill();
  q.strokeStyle = P2.rgba('#6e7c46', 0.6); q.lineWidth = 0.018; q.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = cx - box.w * 0.38 + (i / 16) * box.w * 0.76, y = cy - box.h * 0.22 + box.h * ((i * 0.41) % 0.5);
    q.beginPath(); q.moveTo(x, y); q.lineTo(x + box.w * 0.035, y + box.h * 0.14); q.stroke();
    q.beginPath(); q.moveTo(x + box.w * 0.02, y); q.lineTo(x - box.w * 0.015, y + box.h * 0.11); q.stroke();
  }
}
function drawGrazePatch(q, box) {   // cropped-close horse-grazed turf: paler, with a few dark droppings
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  q.beginPath(); q.ellipse(cx, cy, box.w * 0.42, box.h * 0.38, 0, 0, 7);
  q.fillStyle = P2.rgba('#b8b27e', 0.38); q.fill();
  q.fillStyle = P2.rgba('#4e4234', 0.65);
  for (let i = 0; i < 5; i++) {
    q.beginPath(); q.ellipse(cx + Math.sin(i * 2.3) * box.w * 0.28, cy - box.h * 0.2 + box.h * ((i * 0.31) % 0.4), box.h * 0.045, box.h * 0.03, i, 0, 7); q.fill();
  }
}
function paintWood(P) {
  const { box } = P;
  P.gradient('#7a5a3c', '#543e28', 0.4); P.felt(0.5);
  P.marks('rivet', { color: '#543e28', alpha: 0.3, size: 0.03, density: 1 });
}

// =====================================================================================================================
export function buildWildgrassZone(H, rect, folk, ctx) {
  const rng = P2.rng(9500);
  const updaters = [];
  let pieces = 0;
  const keepClear = [];

  // ---- the wild horse herd: 9 horses, most grazing slow, a restless trio that runs in bursts ------------------------
  // grazing animals hold still (grazeRatio); the movers' speed is high with long pauses — they read as
  // grazing walk interrupted by short gallop bursts across the open turf.
  const fauna = makeFauna(H);
  fauna.add('horse', 59, 3, { n: 6, radius: 5.5, speed: 0.5, seed: 97, grazeRatio: 0.75 });
  fauna.add('horse', 62, 7, { n: 3, radius: 4.5, speed: 2.4, seed: 98, grazeRatio: 0 });
  fauna.add('rabbit', 58.5, 9.5, { n: 6, radius: 4, speed: 1.6, seed: 99, grazeRatio: 0.4 });
  fauna.finish();   // ONE bake after every kind is added — a second finish would duplicate the horse mesh
  updaters.push((dt, t) => fauna.update(dt, t));
  pieces += 15;

  // cropped-turf graze patches and droppings where the herd works — flat prints
  {
    const GRAZE_PTS = P2.shape.radial(P2.rng(951), { rx: 2.2, ry: 1.6, lobes: 7, depth: 0.13, n: 60 });
    const GRAZE_MATS = alphaMat(GRAZE_PTS, drawGrazePatch);
    const pl = [];
    for (const [gx, gz] of [[55, 0], [58.5, 3.5], [61, 6.5], [53.5, 4], [59, -1.5]]) {
      if (landBlocked(gx, gz)) continue;
      pl.push({ x: gx, z: gz, y: 0.03, yaw: rng() * PI, scale: 0.8 + rng() * 0.5 });
      pieces++;
    }
    if (pl.length) batchCards(H, flatGeoUV(GRAZE_PTS), [GRAZE_MATS], pl);
  }

  // ---- the nomad camp at (64,9): two small tents, the fire with smoke, cargo, the laundry line -----------------------
  const CAMP = [64, 9];
  {
    // the tents: smaller than the steppe yurts, a red-brown and a slate-blue, ridge silhouettes
    const TENT_PTS = [[-1.1, 0], [1.1, 0], [0.85, 0.42], [0.4, 0.95], [0, 1.15], [-0.4, 0.95], [-0.85, 0.42]];
    const TENTS = [
      { dx: -2.2, dz: -0.8, yaw: 0.5, paint: paintTent('#9a5a40', '#d8c090') },
      { dx: 1.6, dz: 0.6, yaw: -0.9, paint: paintTent('#4e5e74', '#c8b088') },
    ];
    for (const td of TENTS) {
      const tx = CAMP[0] + td.dx, tz = CAMP[1] + td.dz;
      if (landBlocked(tx, tz)) continue;
      const TMATS = H.printed(TENT_PTS, td.paint, { res: 0.9, cross: true });
      const tent = crossCard(TENT_PTS, { materials: TMATS, angle: 76 });
      H.popup(null, null, { node: tent, x: tx, z: tz, yaw: td.yaw, height: 1.15, sway: 0.02 });
      pieces += 2;
    }
    keepClear.push([CAMP[0], CAMP[1], 5]);
    // the fire between the tents: flame cross + stone ring + rising smoke
    const FX = CAMP[0] - 0.3, FZ = CAMP[1] + 0.1;
    const FIRE_PTS = [[-0.28, 0], [0.28, 0], [0.18, 0.48], [0, 0.72], [-0.16, 0.42]];
    const FIRE_MATS = H.printed(FIRE_PTS, paintFire, { res: 0.8, cross: true });
    const fire = crossCard(FIRE_PTS, { materials: FIRE_MATS, angle: 90 });
    const fireH = H.popup(null, null, { node: fire, x: FX, z: FZ, height: 0.72, sway: 0.12 });
    stripShadows(fireH.group);
    H.glowing(fire);
    pieces += 2;
    const plume = smokePlume(H, FX, 0.9, FZ, { scale: 0.55, count: 4, period: 3.6, tint: '#ddd6c4' });
    updaters.push((dt, t) => plume.update(dt, t));
    pieces += 4;
    // fire ring stones
    const PEB_PTS = P2.shape.mound(P2.rng(953), { w: 0.3, h: 0.2, lobes: 4 });
    const PEB_MATS = H.printed(PEB_PTS, paintOutcrop, { res: 0.5, cross: true });
    const pebs = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2;
      pebs.push({ x: FX + Math.cos(a) * 0.5, z: FZ + Math.sin(a) * 0.45, yaw: a });
      pieces++;
    }
    batchCards(H, crossCard(PEB_PTS, { materials: PEB_MATS, angle: 90 }), PEB_MATS, pebs);
    // cargo piles
    const CARGO_PTS = [[-0.55, 0], [0.55, 0], [0.5, 0.5], [-0.48, 0.55]];
    const CARGO_MATS = H.printed(CARGO_PTS, paintCargo, { res: 0.7, cross: true });
    const cargo = [];
    for (const [dx, dz, cyaw, cs] of [[-3.4, 1.1, 0.6, 1], [-3.0, 1.8, 1.4, 0.8], [2.9, -0.7, 0.2, 0.9]]) {
      const cx2 = CAMP[0] + dx, cz2 = CAMP[1] + dz;
      if (landBlocked(cx2, cz2)) continue;
      cargo.push({ x: cx2, z: cz2, yaw: cyaw, scale: cs });
      pieces += 2;
    }
    batchCards(H, crossCard(CARGO_PTS, { materials: CARGO_MATS, angle: 90 }), CARGO_MATS, cargo);
    // the laundry line: two posts with a rope and three cloth pieces fluttering
    const POST_PTS = [[-0.06, 0], [0.06, 0], [0.05, 1.15], [0, 1.24], [-0.05, 1.15]];
    const POST_MATS = H.printed(POST_PTS, paintWood, { res: 0.6, cross: true });
    const posts = [];
    const L0 = [CAMP[0] + 0.5, CAMP[1] + 2.6], L1 = [CAMP[0] + 3.4, CAMP[1] + 3.1];
    for (const [lx, lz] of [L0, L1]) {
      if (landBlocked(lx, lz)) continue;
      posts.push({ x: lx, z: lz, yaw: rng() });
      pieces++;
    }
    batchCards(H, crossCard(POST_PTS, { materials: POST_MATS, angle: 90 }), POST_MATS, posts);
    // the cloth pieces hang along the line and flutter
    const CLOTH_PTS = [[-0.22, 0], [0.22, 0], [0.2, 0.5], [-0.2, 0.5]];
    const hues = ['#b84c3a', '#e0d6bc', '#3e6a92'];
    for (let i = 0; i < 3; i++) {
      const u = 0.25 + i * 0.25;
      const cx2 = L0[0] + (L1[0] - L0[0]) * u, cz2 = L0[1] + (L1[1] - L0[1]) * u;
      const CMATS = H.printed(CLOTH_PTS, paintCloth(hues[i]), { res: 0.7, cross: false });
      const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.5), Array.isArray(CMATS) ? CMATS[0] : CMATS);
      {
        const pos = cm.geometry.getAttribute('position'), uv = cm.geometry.getAttribute('uv');
        for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) + 0.22, pos.getY(k) + 0.25);
      }
      cm.castShadow = false;
      const pivot = new THREE.Group();
      pivot.position.set(cx2, 1.06, cz2);
      const baseYaw = Math.atan2(L1[0] - L0[0], L1[1] - L0[1]) + PI / 2;
      cm.position.y = -0.26;
      pivot.add(cm);
      H.scene.add(pivot);
      updaters.push((dt, t) => {   // flap-like flutter but holding the line's orientation (flap() would overwrite yaw)
        pivot.rotation.y = baseYaw + Math.sin(t * (2.6 + i * 0.5) + i * 1.7) * 0.28;
        pivot.rotation.z = Math.sin(t * (2.6 + i * 0.5) * 0.7 + i * 3.4) * 0.1;
      });
      pieces++;
    }
  }
  // the two nomads of the camp: short loops between the tents and the fire
  folk.add(0, 0, { kind: 'nomad', path: { pts: [[CAMP[0] - 2.6, CAMP[1] - 0.2], [CAMP[0] - 0.9, CAMP[1] + 0.6], [CAMP[0] + 0.9, CAMP[1] + 1.2], [CAMP[0] - 1.2, CAMP[1] + 1.6]], speed: 0.7, pause: 2.4 } });
  folk.add(0, 0, { kind: 'nomad', path: { pts: [[CAMP[0] + 1.8, CAMP[1] + 0.2], [CAMP[0] + 0.2, CAMP[1] - 0.6], [CAMP[0] - 2.0, CAMP[1] + 1.4]], speed: 0.55, pause: 3.2 } });
  pieces += 2;

  // ---- the low-circling hawk over the turf ----------------------------------------------------------------------------
  const birds = makeBirds(H);
  birds.flock({ kind: 'eagle', n: 1, center: [56, 5], radius: 13, alt: [6, 8], speed: 3.4, seed: 37, formation: 'cloud', stretch: 1.15 });
  birds.finish();
  updaters.push((dt, t) => birds.update(dt, t));
  pieces++;

  // ---- grass tuft patches across the turf and the layered rock outcrops ---------------------------------------------
  {
    const TUFT_PTS = P2.shape.radial(P2.rng(955), { rx: 2.4, ry: 1.7, lobes: 8, depth: 0.15, n: 60 });
    const TUFT_MATS = alphaMat(TUFT_PTS, drawGrassTuftPatch);
    const pl = [];
    let n = 0, guard = 0;
    while (n < 11 && guard++ < 400) {
      const x = 50 + rng() * 18, z = -8 + rng() * 20;
      if (grassBlocked(x, z)) continue;
      if (keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
      pl.push({ x, z, y: 0.025, yaw: rng() * PI, scale: 0.85 + rng() * 0.7 });
      n++; pieces++;
    }
    if (pl.length) batchCards(H, flatGeoUV(TUFT_PTS), [TUFT_MATS], pl);

    // the outcrops: flat-bedded ledges breaking out of the turf
    const OUT_PTS = [[-1.6, 0], [1.6, 0], [1.45, 0.5], [1.0, 0.62], [0.95, 1.0], [-0.6, 1.05], [-0.7, 0.6], [-1.45, 0.45]];
    const OUT_MATS = H.printed(OUT_PTS, paintOutcrop, { res: 0.6, cross: true });
    const opl = [];
    for (const [ox, oz, oyaw, os] of [[51.5, 3, 0.4, 1.2], [59, -4.5, -0.6, 0.95], [65.5, 2.5, 1.1, 1.35], [52, 12, 0.2, 0.85]]) {
      if (grassBlocked(ox, oz)) continue;
      opl.push({ x: ox, z: oz, yaw: oyaw, scale: os });
      pieces += 2;
    }
    batchCards(H, crossCard(OUT_PTS, { materials: OUT_MATS, angle: 82 }), OUT_MATS, opl);
  }

  function update(dt, t) {
    for (const u of updaters) u(dt, t);
  }

  H.spots.wildgrass = [[57, 1, 4], [57, 0.5, 4]];

  return {
    update,
    reset() {},
    stats: { pieces, horses: 9, rabbits: 6 },
  };
}

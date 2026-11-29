// fill_beacon.js — CENTRAL pack part F: the beacon hill east of the bay. Three stone beacon towers stepping up the
// ridge — the west one alight, its smoke column climbing (the war signal that ties the hill to the turtle-ship
// battle offshore) — a half-moon earthwork with stake rows and the flapping command flag, soldiers watching the
// sea, and the supply cart with its crates parked behind the line.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeCart, smokePlume, flap } from './fill_shared.js';
import { coastAt } from './map.js';

const PI = Math.PI;

// ---- shared-print construction mechanics (boxShared idiom copied from village.js) ----------------------------------
const MATS = new Map();
function cardM(pts, key, opts) {
  const hit = MATS.get(key);
  if (hit) return makeCard(pts, { ...opts, materials: hit });
  const m = makeCard(pts, opts);
  MATS.set(key, m.material);
  return m;
}
function boxShared(opts) {
  const { w = 4, d = 3, wallH = 3, roofH = 1.8, overhang = 0.2, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, print = {}, cacheKey = 'b' } = opts;
  const g = new THREE.Group();
  const base = { paper, thickness, edgeWidth, back: 'kraft', pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const front = cardM(P2.shape.rect(w, wallH), `${cacheKey}:front`, { ...base, seed, paint: paints.front, folds: ['bottom', 'left', 'right'] });
  const gable = (side) => {
    const pts = [[-d / 2, 0], [d / 2, 0], [d / 2, wallH], [0, wallH + roofH], [-d / 2, wallH]].map(([x, y]) => [(x + d / 2) * side, y]);
    const ordered = side > 0 ? pts : pts.slice().reverse();
    const m = cardM(ordered, `${cacheKey}:gable${side > 0 ? 'R' : 'L'}`, { ...base, seed: seed + (side > 0 ? 3 : 5), paint: paints.gable,
      folds: (x0, y0, x1, y1) => (Math.abs(x0) < 1e-6 && Math.abs(x1) < 1e-6) || (Math.abs(y0) < 1e-6 && Math.abs(y1) < 1e-6) });
    const pv = new THREE.Group(); pv.position.set(side * w / 2, 0, -thickness); pv.add(m);
    return pv;
  };
  const right = gable(1), left = gable(-1);
  const phi = Math.atan2(roofH, d / 2), S = Math.hypot(d / 2, roofH), L = S + overhang;
  const roofF = new THREE.Group(); roofF.position.set(0, wallH, thickness * 1.1);
  roofF.add(cardM(P2.shape.rect(w + 2 * overhang, L).map(([x, y]) => [x, y - overhang]), `${cacheKey}:roofF`, { ...base, seed: seed + 7, paint: paints.roof, folds: ['top'] }));
  const roofB = new THREE.Group(); roofB.position.set(0, S, 0);
  roofB.add(cardM(P2.shape.rect(w + 2 * overhang, L), `${cacheKey}:roofB`, { ...base, seed: seed + 9, paint: paints.roof, folds: ['bottom'] }));
  roofF.add(roofB);
  const ridge = new THREE.Group(); ridge.position.set(0, S, thickness * 1.5); roofF.add(ridge);
  g.add(front, right, left, roofF);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.userData.follow = (p) => {
    const k1 = sm(0.1, 0.6, p), k2 = sm(0.45, 0.95, p);
    right.rotation.y = PI - (PI / 2) * k1;
    left.rotation.y = -PI + (PI / 2) * k1;
    roofF.rotation.x = -(PI / 2 - phi) * k2;
    roofB.rotation.x = -2 * phi * k2;
    ridge.rotation.x = -roofF.rotation.x;
  };
  g.userData.follow(1);
  return g;
}

// ---- static batching: many repeated small cards sharing one print merge into ONE mesh (the draw-call budget) --------
function mergeGeoms(geos) {
  // merge indexed geometries preserving material groups (the lid/side split of extruded cards)
  let vCount = 0, iCount = 0;
  for (const g of geos) { const n = g.getAttribute('position').count; vCount += n; iCount += g.getIndex() ? g.getIndex().count : n; }
  const pos = new Float32Array(vCount * 3), norm = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), idx = new Uint32Array(iCount);
  const out = new THREE.BufferGeometry();
  let vo = 0, io = 0;
  for (const g of geos) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    pos.set(p.array, vo * 3); norm.set(n.array, vo * 3); uv.set(u.array, vo * 2);
    const ni = ix ? ix.count : p.count;
    for (let i = 0; i < ni; i++) idx[io + i] = (ix ? ix.getX(i) : i) + vo;
    for (const gr of g.groups) out.addGroup(gr.start + io, gr.count, gr.materialIndex);
    vo += p.count; io += ni;
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
// batchCrosses(pts, mats, items, H): each item a two-plane cross of the EXTRUDED card silhouette, merged once.
function batchCrosses(pts, mats, items, H) {
  const tpl = makeCard(pts, { materials: mats }).geometry;   // the extruded outline in print coordinates
  const geos = [];
  for (const it of items) {
    const sc = it.scale ?? 1, ang = ((it.angle ?? 90) * PI) / 180;
    const world = new THREE.Matrix4().makeRotationY(it.yaw ?? 0).setPosition(it.x, it.y ?? 0, it.z);
    for (const q of [0, ang]) {
      const g = tpl.clone();
      const local = new THREE.Matrix4().makeRotationY(q).multiply(new THREE.Matrix4().makeScale(sc, sc, sc));
      local.premultiply(world);
      g.applyMatrix4(local);
      geos.push(g);
    }
  }
  const mesh = new THREE.Mesh(mergeGeoms(geos), mats);
  mesh.castShadow = false;   // batched small props stay out of the shadow pass (the draw-call budget)
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  H.scene.add(mesh);
  return mesh;
}
// batchFlats(pts, mats, items, H): upright single extruded cards (walls, fences, stakes), merged once.
function batchFlats(pts, mats, items, H) {
  const tpl = makeCard(pts, { materials: mats }).geometry;
  const geos = [];
  for (const it of items) {
    const sc = it.scale ?? 1;
    const g = tpl.clone();
    const m = new THREE.Matrix4().makeRotationY(it.yaw ?? 0).multiply(new THREE.Matrix4().makeScale(sc, sc, sc));
    m.premultiply(new THREE.Matrix4().setPosition(it.x, it.y ?? 0, it.z));
    if (it.lean) m.multiply(new THREE.Matrix4().makeRotationX(it.lean));
    g.applyMatrix4(m);
    geos.push(g);
  }
  const mesh = new THREE.Mesh(mergeGeoms(geos), mats);
  mesh.castShadow = false;   // batched small props stay out of the shadow pass (the draw-call budget)
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  H.scene.add(mesh);
  return mesh;
}

// ---- paints ------------------------------------------------------------------------------------------------------
function paintBeaconStone(P) {   // pale ashlar with dark slit windows — the tower levels read from the tour distance
  const { box } = P;
  P.gradient('#a39a86', '#78705e', 0.1); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5e5748', 0.45); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + 0.55; y < box.y1 - 0.2; y += 0.55) { q.beginPath(); q.moveTo(box.x0 - 1, y); q.lineTo(box.x1 + 1, y); q.stroke(); }
  });
  P.marks('brick', { color: '#57503f', alpha: 0.3, size: 0.08, width: 1.0, density: 0.8 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 + box.h * 0.45, box.w * 0.16, box.h * 0.2); }, '#2e2a24', { lip: 0.3, shadow: 0.3 });
  P.innerShade('#28241c', { alpha: 0.26, blurPx: 5 });
}
function paintBeaconTop(P) {   // the upper level: one arched watch light, warm-lit on the burning tower's print family
  const { box } = P;
  P.gradient('#ada48e', '#827a66', 0.1); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5e5748', 0.45); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + 0.55; y < box.y1 - 0.2; y += 0.55) { q.beginPath(); q.moveTo(box.x0 - 1, y); q.lineTo(box.x1 + 1, y); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.5, box.w * 0.28, box.h * 0.3); }, '#ffd9a0', { lip: 0.4, shadow: 0.4 });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.5, box.w * 0.28, box.h * 0.3); });
  P.innerShade('#28241c', { alpha: 0.26, blurPx: 5 });
}
function paintWoodpile(P) {   // the pyre: stacked log ends ready for the signal fire
  const { box } = P;
  P.gradient('#6e4f30', '#463018', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = '#c8a878';
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
      const x = box.x0 + box.w * (0.14 + 0.24 * (i + row * 0.5)), y = box.y0 + box.h * (0.2 + row * 0.27);
      q.beginPath(); q.arc(x, y, box.w * 0.08, 0, 7); q.fill();
      q.strokeStyle = '#463018'; q.lineWidth = 1.0 * P.px; q.stroke();
    }
  });
  P.innerShade('#241a0c', { alpha: 0.26, blurPx: 4 });
}
function paintEarthwork(P) {   // the turf-and-stone rampart cards of the half-moon
  const { box } = P;
  P.gradient('#7d8a5e', '#5e6a44', 0.3); P.felt(0.55);
  P.marks('brick', { color: '#4c4a42', alpha: 0.3, size: 0.09, width: 1.1, density: 0.8, region: { x0: box.x0, x1: box.x1, y0: box.y0 + box.h * 0.55, y1: box.y1 } });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2); }, '#8d8a7e', { lip: 0.4, shadow: 0.3, rim: 0 });
  P.innerShade('#2a2e1c', { alpha: 0.26, blurPx: 4 });
}
function paintStake(P) {
  P.gradient('#5e4630', '#3e2e1e', 0.2); P.felt(0.5);
  P.innerShade('#1e140a', { alpha: 0.3, blurPx: 4 });
}
function paintFlag(P) {   // the command flag: deep red with a gold flame roundel
  const { box } = P;
  P.gradient('#9a2e28', '#6e1e1a', 0.15); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = '#eec27c';
    q.beginPath(); q.arc(box.x0 + box.w * 0.38, box.y0 + box.h * 0.5, box.h * 0.26, 0, 7); q.fill();
    q.fillStyle = '#9a2e28';
    q.beginPath(); q.arc(box.x0 + box.w * 0.44, box.y0 + box.h * 0.46, box.h * 0.16, 0, 7); q.fill();
  });
  P.innerShade('#3a0e0c', { alpha: 0.26, blurPx: 4 });
}
function paintCrate(P) {
  const { box } = P;
  P.gradient('#8a6a46', '#61482e', 0.15); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#46341e', 0.7); q.lineWidth = 1.4 * P.px;
    q.strokeRect(box.x0 + 0.04, box.y0 + 0.04, box.w - 0.08, box.h - 0.08);
    q.beginPath(); q.moveTo(box.x0 + 0.04, box.y0 + 0.04); q.lineTo(box.x1 - 0.04, box.y1 - 0.04); q.stroke();
    q.beginPath(); q.moveTo(box.x1 - 0.04, box.y0 + 0.04); q.lineTo(box.x0 + 0.04, box.y1 - 0.04); q.stroke();
  });
  P.innerShade('#2a1c10', { alpha: 0.26, blurPx: 4 });
}
function paintFire(P) {   // the lit pyre: orange-yellow flame licks (glow channel)
  const { box } = P;
  P.gradient('#e8923c', '#a83c1e', 0.3); P.felt(0.4);
  P.draw((q) => {
    q.fillStyle = '#ffd98a';
    for (let i = 0; i < 4; i++) {
      const x = box.x0 + box.w * (0.2 + i * 0.2), h = box.h * (0.3 + (i % 2) * 0.25);
      q.beginPath(); q.moveTo(x - box.w * 0.07, box.y0 + box.h * 0.2);
      q.quadraticCurveTo(x, box.y0 + box.h * 0.2 - h, x + box.w * 0.07, box.y0 + box.h * 0.2);
      q.fill();
    }
  });
  P.glow((q) => { q.fillStyle = 'rgba(255,200,110,0.9)'; q.fillRect(box.x0, box.y0, box.w, box.h * 0.5); });
  P.innerShade('#5e1c0e', { alpha: 0.2, blurPx: 4 });
}

// =================================================================================================================
export function buildBeaconZone(H, rect, folk, ctx) {
  const rng = P2.rng(3300);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const scene = H.scene;
  let pieces = 0;

  const sea = (x, z) => z > coastAt(x) - 1.5;
  const inside = (x, z) => x >= -22 && x <= -2 && z >= 4 && z <= 24 && !sea(x, z);

  // ---- the three beacon towers: a wide base box, a narrower watch level, the pyre woodpile on top --------------------
  const TOWERS = [
    { x: -18, z: 10, lit: true, yaw: 0.3 },
    { x: -10, z: 15, lit: false, yaw: -0.2 },
    { x: -3, z: 19, lit: false, yaw: 0.5 },
  ];
  const PYRE_PTS = P2.shape.mound(P2.rng(44), { w: 1.3, h: 0.7, lobes: 4 });
  const PYRE_MATS = H.printed(PYRE_PTS, paintWoodpile, { res: 0.8, cross: true });
  const FIRE_PTS = [[-0.6, 0], [0.6, 0], [0.4, 0.9], [0, 1.15], [-0.4, 0.9]];
  const FIRE_MATS = H.printed(FIRE_PTS, paintFire, { res: 0.9, cross: true });
  const plumes = [];
  for (const tw of TOWERS) {
    if (!inside(tw.x, tw.z)) continue;
    const g = new THREE.Group();
    const base = boxShared({
      w: 2.4, d: 2.2, wallH: 2.0, roofH: 0.35, paper: H.paper, seed: seed(),
      paints: { front: paintBeaconStone, gable: paintBeaconStone, roof: paintBeaconStone },
      print: { ...H.cardOpts(tw.x, tw.z), pxPerUnit: 26 }, cacheKey: 'bcbase',
    });
    g.add(base);
    const top = boxShared({
      w: 1.7, d: 1.6, wallH: 1.5, roofH: 0.25, paper: H.paper, seed: seed(),
      paints: { front: paintBeaconTop, gable: paintBeaconStone, roof: paintBeaconStone },
      print: { ...H.cardOpts(tw.x, tw.z), pxPerUnit: 26 }, cacheKey: 'bctop',
    });
    top.position.y = 2.3;
    g.add(top);
    const pyre = crossCard(PYRE_PTS, { materials: PYRE_MATS, angle: 90 });
    pyre.position.y = 4.05;
    g.add(pyre);
    if (tw.lit) {
      const fire = crossCard(FIRE_PTS, { materials: FIRE_MATS, angle: 90 });
      fire.position.y = 4.35;
      g.add(fire);
    }
    H.popup(null, null, { node: g, x: tw.x, z: tw.z, yaw: tw.yaw, height: 5.4, level: true });
    H.glowing(g);
    pieces += 3;
    if (tw.lit) {
      plumes.push(smokePlume(H, tw.x, 5.2, tw.z, { scale: 1.0, count: 4, period: 3.4, tint: '#d8d2c2' }));
      pieces++;
    }
  }

  // ---- the half-moon earthwork on the south face of the hill, opening toward the towers --------------------------------
  const EW = { x: -15, z: 7.5, r: 4.6 };
  const EW_PTS = [[-1.0, 0], [1.0, 0], [1.0, 0.8], [-1.0, 0.8]];
  const EW_MATS = H.printed(EW_PTS, paintEarthwork, { res: 0.7 });
  const ewItems = [];
  {
    // the arc spans the south half (facing the sea); the opening looks north up the hill
    const a0 = PI * 0.08, a1 = PI * 0.92, N = 9;
    for (let i = 0; i < N; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / N;
      const wx = EW.x + Math.cos(a) * EW.r, wz = EW.z + Math.sin(a) * EW.r * 0.8;
      if (!inside(wx, wz)) continue;
      ewItems.push({ x: wx, z: wz, yaw: -a - PI / 2 });
      pieces++;
    }
  }
  if (ewItems.length) batchFlats(EW_PTS, EW_MATS, ewItems, H);
  // the stakes: two staggered rows of sharpened posts leaning seaward in front of the rampart
  const STAKE_PTS = [[-0.09, 0], [0.09, 0], [0.05, 1.1], [0, 1.3], [-0.05, 1.1]];
  const STAKE_MATS = H.printed(STAKE_PTS, paintStake, { res: 0.7, cross: true });
  const stakeItems = [];
  for (let row = 0; row < 2; row++) {
    const N = 6 - row;
    for (let i = 0; i < N; i++) {
      const a = PI * (0.15 + 0.7 * (i + 0.5 + row * 0.5) / N);
      const r = EW.r + 1.4 + row * 1.1;
      const sx = EW.x + Math.cos(a) * r, sz = EW.z + Math.sin(a) * r * 0.8;
      if (!inside(sx, sz)) continue;
      stakeItems.push({ x: sx, z: sz, yaw: rng() * PI, angle: 70 + rng() * 30 });
      pieces++;
    }
  }
  if (stakeItems.length) batchCrosses(STAKE_PTS, STAKE_MATS, stakeItems, H);

  // ---- the command flag on the rampart centre -------------------------------------------------------------------------------
  const flappers = [];
  {
    const fx2 = EW.x - 0.5, fz2 = EW.z + 0.4;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 3.2), new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 1 }));
    pole.castShadow = false;
    pole.position.y = 1.6;
    g.add(pole);
    const FLAG_PTS = [[0, 0], [1.15, 0], [1.15, 0.7], [0, 0.7]];
    const FLAG_MATS = H.printed([[0, -0.35], [1.15, -0.35], [1.15, 0.35], [0, 0.35]], paintFlag, { res: 0.9, cross: true });
    const flagPivot = new THREE.Group();
    flagPivot.position.set(0.05, 2.85, 0);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.7), Array.isArray(FLAG_MATS) ? FLAG_MATS[0] : FLAG_MATS);
    { const pos = fm.geometry.getAttribute('position'), uv = fm.geometry.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 1.15 / 2 - 0.575, pos.getY(i)); }
    fm.position.x = 0.575;
    fm.material.side = THREE.DoubleSide;
    flagPivot.add(fm);
    g.add(flagPivot);
    flappers.push(flap(flagPivot, { amp: 0.3, speed: 3.1, phase: 1.2 }));
    if (inside(fx2, fz2)) {
      H.popup(null, null, { node: g, x: fx2, z: fz2, yaw: 0.3, height: 3.2, level: true });
      pieces += 2;
    }
  }

  // ---- soldiers: two watching the sea from the rampart, one patrolling behind ----------------------------------------------
  folk.add(EW.x - 2.5, EW.z + 1.8, { kind: 'soldier', yaw: PI + 0.3 });   // facing the sea (south, larger z)
  folk.add(EW.x + 2.2, EW.z + 1.6, { kind: 'soldier', yaw: PI - 0.2 });
  folk.add(-8, 16.5, { kind: 'soldier', path: { pts: [[-8, 16.5], [-13, 13.5], [-6, 12.5], [-4, 17.5]], speed: 0.8, pause: 1.6 } });

  // ---- the supply cart and crates behind the line ----------------------------------------------------------------------------
  const cartX = -6.5, cartZ = 20.5;
  if (inside(cartX, cartZ)) {
    makeCart(H, { x: cartX, z: cartZ, yaw: 0.9, hay: false, scale: 0.9 });
    pieces += 2;
  }
  const CRATE_PTS = [[-0.5, 0], [0.5, 0], [0.5, 0.55], [-0.5, 0.55]];
  const CRATE_MATS = H.printed(CRATE_PTS, paintCrate, { res: 0.8, cross: true });
  const crateItems = [];
  for (const [cx2, cz2, st] of [[-5.2, 19.6, 0], [-4.6, 20.3, 0], [-4.9, 19.9, 0.55]]) {
    if (!inside(cx2, cz2)) continue;
    crateItems.push({ x: cx2, z: cz2, y: st, yaw: rng() * PI, angle: 90 });
    pieces++;
  }
  if (crateItems.length) batchCrosses(CRATE_PTS, CRATE_MATS, crateItems, H);

  function update(dt, t) {
    for (const p of plumes) p.update(dt, t);
    for (const f of flappers) f(dt, t);
  }

  H.spots.beacon = [[-18, 3, 10], [-18, 2, 10]];

  return {
    update,
    reset() {},
    stats: { pieces, towers: TOWERS.length, folk: 3 },
  };
}

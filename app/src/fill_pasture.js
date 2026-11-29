// fill_pasture.js — CENTRAL pack part D+M: the central pasture heartland and the crossroads market. Three sheep
// herds drifting over the plain inside 3/4-circle dry-stone sheepfolds, herders and a sheepdog working herd one,
// single farms standing on the printed field patches (village.js boxShared idiom re-tuned), two thatched wells,
// hay carts — and the market at the west-road junction: cloth-awning stalls, an inn with a swinging sign, the
// signpost stone, merchants and townsfolk walking short market loops.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna, makeCart, flap } from './fill_shared.js';
import { ROADS, ROADS_EXT, FIELD_PATCHES, coastAt } from './map.js';

const PI = Math.PI;

// ---- shared-print construction mechanics (boxShared copied from village.js — print cost 0 across the pack) -------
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
const cotPaint = (tone, litShare) => (P) => {   // farmhouse walls — same print family as the village cottages
  const { box } = P;
  P.gradient(P2.mix('#8a7258', tone, 0.3), P2.mix('#5e4c3a', tone, 0.3), 0.1); P.felt(0.5);
  P.marks('brick', { color: '#453826', alpha: 0.3, size: 0.07, width: 1.0, density: 0.9 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.4, box.y0 + box.h * 0.05, box.w * 0.2, box.h * 0.5); }, '#3a2c1a', { lip: 0.4, shadow: 0.5 });
  P.draw((q) => {
    q.fillStyle = '#2a1e14';
    q.fillRect(box.x0 + box.w * 0.1 - 0.02, box.y0 + box.h * 0.3 - 0.02, box.w * 0.2 + 0.04, box.h * 0.3 + 0.04);
    q.fillRect(box.x0 + box.w * 0.72 - 0.02, box.y0 + box.h * 0.3 - 0.02, box.w * 0.2 + 0.04, box.h * 0.3 + 0.04);
  });
  P.layer((q) => {
    q.fillRect(box.x0 + box.w * 0.1, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3);
    if (litShare < 0.5) q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3);
  }, '#26323e', { lip: 0.3, shadow: 0.4 });
  if (litShare >= 0.5) {
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3); }, '#ffd9a0', { lip: 0.3, shadow: 0.4 });
    P.glow((q) => { q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3); });
  }
  P.marks('dab', { color: '#2e2418', alpha: 0.2, size: 0.05, density: 0.6 });
  P.innerShade('#241c12', { alpha: 0.24, blurPx: 5 });
};
function paintGable(P) {
  const { box } = P;
  P.gradient('#7c644c', '#56452f', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#3e3222', alpha: 0.3, size: 0.07, width: 1.0, density: 0.8 });
  P.innerShade('#241c12', { alpha: 0.24, blurPx: 5 });
}
function paintThatch(P) {
  const { box } = P;
  P.gradient('#8a7040', '#5e4a28', 0.25); P.felt(0.6);
  P.marks('hatch', { color: '#46361c', alpha: 0.45, size: 0.09, angle: 0.5, width: 1.1, density: 1.1 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.12); }, '#c8b8a0', { lip: 0.4, shadow: 0.3, rim: 0, alpha: 0.4 });
  P.innerShade('#2e2410', { alpha: 0.26, blurPx: 5 });
}
function paintBarnFront(P) {   // the red barn: big double doors, dark interior slit
  const { box } = P;
  P.gradient('#9a4434', '#6e2e22', 0.15); P.felt(0.5);
  P.marks('hatch', { color: '#542014', alpha: 0.3, size: 0.1, angle: PI / 2, width: 1.0, density: 0.8 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3a160e', 0.7); q.lineWidth = 1.4 * P.px;
    q.strokeRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.08, box.w * 0.4, box.h * 0.62);
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.08); q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.7); q.stroke();
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.3, box.y0 + box.h * 0.08); q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.4); q.stroke();
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 + box.h * 0.78, box.w * 0.16, box.h * 0.14); }, '#2a1a10', { lip: 0.3, shadow: 0.3 });
  P.innerShade('#2a0f08', { alpha: 0.26, blurPx: 5 });
}
function paintBarnGable(P) {
  const { box } = P;
  P.gradient('#8a3c2e', '#5e2a1e', 0.15); P.felt(0.5);
  P.innerShade('#2a0f08', { alpha: 0.26, blurPx: 5 });
}
function paintStoneWall(P) {   // the dry-stone sheepfold cards: rough coursed grey
  const { box } = P;
  P.gradient('#8d8a7e', '#6c6a60', 0.2); P.felt(0.55);
  P.marks('brick', { color: '#4c4a42', alpha: 0.45, size: 0.09, width: 1.1, density: 1.1 });
  P.draw((q) => {
    q.fillStyle = P2.rgba('#a8a496', 0.5);
    for (let i = 0; i < 7; i++) q.fillRect(box.x0 + (i / 7) * box.w + box.w * 0.02, box.y0, box.w / 9, box.h * 0.16);
  });
  P.innerShade('#34322c', { alpha: 0.26, blurPx: 4 });
}
function paintTree(P) {   // the pasture shade tree — same family as the village cone tree
  const { box } = P;
  P.gradient('#4e6b3c', '#2e4626', 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 - 1, box.w * 0.16, box.h * 0.22); }, '#4a3524', { lip: 0.2, shadow: 0.3, rim: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6b8a4e', 0.55); q.lineWidth = 1.4 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const y = box.y0 + box.h * (0.3 + i * 0.15), w = box.w * (0.4 - i * 0.05);
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.5 - w, y); q.quadraticCurveTo(box.x0 + box.w * 0.5, y - box.h * 0.05, box.x0 + box.w * 0.5 + w, y); q.stroke();
    }
  });
  P.marks('dab', { color: '#223a1c', alpha: 0.35, size: 0.06, density: 0.9 });
  P.innerShade('#16240f', { alpha: 0.28, blurPx: 5 });
}
function paintHay(P) {
  const { box } = P;
  P.gradient('#c8a04e', '#8a6a30', 0.25); P.felt(0.55);
  P.marks('hatch', { color: '#6e5222', alpha: 0.4, size: 0.08, angle: 0.35, width: 1.0, density: 1.1 });
  P.innerShade('#4a3410', { alpha: 0.26, blurPx: 5 });
}
function paintWellStone(P) {
  const { box } = P;
  P.gradient('#948f80', '#6e6a5c', 0.15); P.felt(0.5);
  P.marks('brick', { color: '#504c40', alpha: 0.4, size: 0.08, width: 1.0, density: 1.0 });
  P.layer((q) => { q.beginPath(); q.ellipse(box.x0 + box.w / 2, box.y0 + box.h * 0.18, box.w * 0.3, box.h * 0.14, 0, 0, 7); q.fill(); }, '#1e2a30', { lip: 0.4, shadow: 0.4 });
  P.innerShade('#34322c', { alpha: 0.26, blurPx: 4 });
}
const paintAwning = (a, b) => (P) => {   // market-stall cloth: broad stripes with a scalloped hem shadow
  const { box } = P;
  P.gradient(a, P2.shade(a, -0.18), 0.2); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = P2.rgba(b, 0.85);
    for (let x = box.x0; x < box.x1; x += box.w / 4) q.fillRect(x, box.y0 - 1, box.w / 8, box.h + 2);
  });
  P.innerShade('#3a2c1c', { alpha: 0.2, blurPx: 5 });
};
function paintTable(P) {   // the display table top: planks with small goods rows (pots, cloth bolts, fruit dots)
  const { box } = P;
  P.gradient('#8a6a48', '#6a4f34', 0.3); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = '#c8703c';
    for (let i = 0; i < 4; i++) { q.beginPath(); q.arc(box.x0 + box.w * (0.15 + i * 0.09), box.y0 + box.h * 0.4, box.h * 0.16, 0, 7); q.fill(); }
    q.fillStyle = '#7a5c8a';
    for (let i = 0; i < 3; i++) q.fillRect(box.x0 + box.w * (0.55 + i * 0.12), box.y0 + box.h * 0.25, box.w * 0.08, box.h * 0.5);
  });
  P.innerShade('#2a1c10', { alpha: 0.2, blurPx: 4 });
}
function paintSign(P) {   // the inn sign: a golden barley sheaf on dark green
  const { box } = P;
  P.gradient('#3c4a34', '#26301e', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = '#eec27c'; q.lineWidth = 1.6 * P.px; q.lineCap = 'round';
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.85); q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.25); q.stroke();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const y = box.y0 + box.h * (0.3 + i * 0.14);
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, y); q.lineTo(box.x0 + box.w * (0.5 + s * 0.22), y - box.h * 0.1); q.stroke();
    }
  });
  P.innerShade('#141a10', { alpha: 0.3, blurPx: 4 });
}
function paintSignpost(P) {   // the junction stone: grey pillar with three carved direction arms
  const { box } = P;
  P.gradient('#8d8a7e', '#6c6a60', 0.15); P.felt(0.5);
  P.marks('dab', { color: '#4c4a42', alpha: 0.3, size: 0.05, density: 0.8 });
  P.layer((q) => {
    for (const [fy, dir] of [[0.2, 1], [0.45, -1], [0.7, 1]]) {
      q.fillRect(dir > 0 ? box.x0 + box.w * 0.45 : box.x0 + box.w * 0.05, box.y0 + box.h * fy, box.w * 0.5, box.h * 0.14);
    }
  }, '#6e5a3c', { lip: 0.4, shadow: 0.4 });
  P.innerShade('#34322c', { alpha: 0.28, blurPx: 4 });
}
function paintWoodRail(P) {   // simple pasture fence rail card
  const { box } = P;
  P.gradient('#7a5c3e', '#543e28', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3e2c1a', 0.6); q.lineWidth = 1.2 * P.px;
    for (const fy of [0.3, 0.7]) { q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * fy); q.lineTo(box.x1, box.y0 + box.h * fy); q.stroke(); }
  });
  P.innerShade('#241a0c', { alpha: 0.24, blurPx: 4 });
}

// =================================================================================================================
export function buildPastureZone(H, rect, folk, ctx) {
  const rng = P2.rng(7100);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const scene = H.scene;
  let pieces = 0;

  const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
  function blocked(x, z) {
    if (z > coastAt(x) - 1.5) return true;
    if (inEllipse(x, z, 54, -8, 34, 27)) return true;
    if (inEllipse(x, z, -98, -62, 46, 30)) return true;
    if (inEllipse(x, z, 102, -60, 42, 29)) return true;
    if (inEllipse(x, z, -8, -68, 46, 26)) return true;
    if (x > 41 && x < 49.5 && z > -31 && z < 9) return true;
    if (inEllipse(x, z, 122, -2, 19, 21)) return true;
    return false;
  }

  // ---- the three herds: instanced sheep grazing and drifting over the plain --------------------------------------
  const fauna = makeFauna(H);
  const HERDS = [
    { cx: -30, cz: -30, r: 15, n: 13, foldA: 0.6 },   // herd 1 — the dog works this one
    { cx: 5, cz: -38, r: 14, n: 12, foldA: 2.4 },
    { cx: 18, cz: -16, r: 12, n: 11, foldA: 4.2 },
  ];
  HERDS.forEach((h, i) => fauna.add('sheep', h.cx, h.cz, { n: h.n, radius: h.r * 0.7, speed: 0.4, seed: 31 + i * 7, grazeRatio: 0.6 }));
  fauna.finish();
  pieces += HERDS.reduce((s, h) => s + h.n, 0);

  // ---- the sheepfolds: 3/4-circle dry-stone walls, one side open toward the herder's approach ---------------------
  const WALL_PTS = [[-0.95, 0], [0.95, 0], [0.95, 0.72], [-0.95, 0.72]];
  const WALL_MATS = H.printed(WALL_PTS, paintStoneWall, { res: 0.6 });
  const wallItems = [];
  for (const h of HERDS) {
    const fx = h.cx + Math.cos(h.foldA) * 4.5, fz = h.cz + Math.sin(h.foldA) * 4.5;   // fold beside the herd, not over it
    const R = 3.6, N = 12, open = 1.1;                                              // gap angle: the gate, facing outward
    const a0 = h.foldA + open / 2, a1 = h.foldA - open / 2 + PI * 2;
    for (let i = 0; i < N; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / N;
      const wx = fx + Math.cos(a) * R, wz = fz + Math.sin(a) * R;
      if (blocked(wx, wz)) continue;
      wallItems.push({ x: wx, z: wz, yaw: -a - PI / 2 });
      pieces++;
    }
  }
  if (wallItems.length) batchFlats(WALL_PTS, WALL_MATS, wallItems, H);
  const railItems = [];   // pasture fence rails, collected in the farm loop and batched after it

  // ---- the sheepdog: a dark cross card orbiting herd 1 fast (the white sheep print tinted dark = the dog silhouette)
  const SHEEP_PRINT = H.printed([[-0.575, 0], [0.575, 0], [0.575, 0.85], [-0.575, 0.85]], (P) => {
    const { box } = P;
    P.gradient(P2.shade('#4a4038', 0.06), P2.shade('#4a4038', -0.14), 0.3); P.felt(0.5);
    P.layer((q) => { q.beginPath(); q.ellipse(box.w * 0.38, box.h * 0.62, box.w * 0.16, box.h * 0.16, -0.15, 0, 7); q.fill(); }, '#3a322c', { lip: 0.4, shadow: 0.3 });
    P.layer((q) => { q.beginPath(); q.arc(-box.w * 0.4, box.h * 0.6, box.w * 0.06, 0, 7); q.fill(); }, '#2e2824', { lip: 0.3, shadow: 0.2 });
    P.innerShade('#1a1614', { alpha: 0.24, blurPx: 4 });
  }, { res: 1, cross: true });
  const dog = crossCard([[-0.575, 0], [0.575, 0], [0.575, 0.85], [-0.575, 0.85]], { materials: SHEEP_PRINT, angle: 90 });
  dog.scale.setScalar(0.62);
  scene.add(dog);
  pieces++;
  const dogOrbit = { cx: HERDS[0].cx, cz: HERDS[0].cz, r: 7.5, speed: 1.5 / 7.5, a0: rng() * 6.3 };

  // ---- herders: one behind herd 1, one behind herd 2, slow loops --------------------------------------------------
  folk.add(-33, -33, { kind: 'herder', path: { pts: [[-33, -33], [-27, -35], [-25, -28], [-32, -26]], speed: 0.5, pause: 2.5 } });
  folk.add(3, -41, { kind: 'herder', path: { pts: [[3, -41], [9, -40], [7, -33], [1, -35]], speed: 0.45, pause: 3.0 } });

  // ---- farms on the printed field patches: 6 houses + 2 red barns, hay, wells, carts -------------------------------
  const PATCHES = FIELD_PATCHES.slice(0, 8);
  const cotClasses = [
    { ck: 'vcA', w: 3.4, d: 2.6, wallH: 1.9, roofH: 1.2, lit: 0.6 },
    { ck: 'vcB', w: 2.9, d: 2.3, wallH: 1.7, roofH: 1.0, lit: 0.3 },
  ];
  const TONES = ['#6e5640', '#7a5c44', '#68513e', '#74604a'];
  const HAY_PTS = P2.shape.mound(P2.rng(33), { w: 1.6, h: 1.0, lobes: 5 });
  const HAY_MATS = H.printed(HAY_PTS, paintHay, { res: 0.7, cross: true });
  const RAIL_PTS = [[-1.3, 0], [1.3, 0], [1.3, 0.55], [-1.3, 0.55]];
  const RAIL_MATS = H.printed(RAIL_PTS, paintWoodRail, { res: 0.6 });
  const hayItems = [];
  let farmN = 0;
  PATCHES.forEach(([px, pz, pw, ph], pi) => {
    if (blocked(px, pz)) return;
    const isBarn = pi === 2 || pi === 5;
    const yaw = rng() * 0.7 - 0.35 + (rng() < 0.5 ? 0 : PI);
    if (isBarn) {
      const node = boxShared({
        w: 3.8, d: 2.9, wallH: 2.1, roofH: 1.3, paper: H.paper, seed: seed(),
        paints: { front: paintBarnFront, gable: paintBarnGable, roof: paintThatch },
        print: { ...H.cardOpts(px, pz), pxPerUnit: 24 }, cacheKey: 'pbarn',
      });
      H.popup(null, null, { node, x: px, z: pz, yaw, height: 3.4, level: true });
      pieces++;
    } else {
      const cc = cotClasses[pi % 2];
      const node = boxShared({
        w: cc.w, d: cc.d, wallH: cc.wallH, roofH: cc.roofH, paper: H.paper, seed: seed(),
        paints: { front: cotPaint(TONES[pi % 4], cc.lit), gable: paintGable, roof: paintThatch },
        print: { ...H.cardOpts(px, pz), pxPerUnit: 24 }, cacheKey: cc.ck,
      });
      H.popup(null, null, { node, x: px, z: pz, yaw, height: cc.wallH + cc.roofH, level: true });
      H.glowing(node);
      pieces++;
    }
    farmN++;
    // a haystack beside every other farm, fence rails along the patch edge (all batched after the loop)
    if (pi % 2 === 0) {
      const hx = px + pw * 0.5, hz = pz + ph * 0.4;
      if (!blocked(hx, hz)) { hayItems.push({ x: hx, z: hz, yaw: rng() * 2, angle: 90 }); pieces++; }
    }
    for (let r = 0; r < 3; r++) {
      const rx = px - pw * 0.5 + r * (pw / 2.4), rz = pz - ph * 0.5 - 0.4;
      if (blocked(rx, rz)) continue;
      railItems.push({ x: rx, z: rz, yaw: yaw + PI / 2 + (rng() - 0.5) * 0.1 });
      pieces++;
    }
  });
  if (railItems.length) batchFlats(RAIL_PTS, RAIL_MATS, railItems, H);
  if (hayItems.length) batchCrosses(HAY_PTS, HAY_MATS, hayItems, H);

  // ---- two wells: stone ring + little roof, between the market and the farms ----------------------------------------
  const WELL_PTS = P2.shape.mound(P2.rng(55), { w: 1.5, h: 0.8, lobes: 4 });
  const WELL_MATS = H.printed(WELL_PTS, paintWellStone, { res: 0.8, cross: true });
  for (const [wx, wz] of [[-6, -18], [16, -22]]) {
    if (blocked(wx, wz)) continue;
    const g = new THREE.Group();
    const ring = crossCard(WELL_PTS, { materials: WELL_MATS, angle: 90 });
    ring.position.y = 0.02;
    g.add(ring);
    // roof: two small leaning cards on a ridge pole
    const RP = [[-0.9, 0], [0.9, 0], [0.9, 0.75], [-0.9, 0.75]];
    for (const s of [-1, 1]) {
      const rm = makeCard(RP, { paint: paintThatch, paper: H.paper, seed: seed(), thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 24, effects: 1 });
      rm.position.set(0, 1.05, s * 0.28);
      rm.rotation.x = s * 0.85;
      g.add(rm);
    }
    for (const s of [-1, 1]) {   // posts
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.3), new THREE.MeshStandardMaterial({ color: '#5a422c', roughness: 1 }));
      pm.position.set(s * 0.6, 0.65, 0);
      g.add(pm);
    }
    g.traverse((o) => { o.castShadow = false; });   // small prop: out of the shadow pass
    H.popup(null, null, { node: g, x: wx, z: wz, yaw: rng() * 2, height: 1.9, level: true });
    pieces += 8;
  }

  // ---- two parked hay carts by the big farms -------------------------------------------------------------------------
  const carts = [];
  for (const [cx2, cz2, cyaw] of [[-24, -30, 0.5], [12, -12, -0.4]]) {
    if (blocked(cx2, cz2)) continue;
    const c = makeCart(H, { x: cx2, z: cz2, yaw: cyaw, hay: true, scale: 0.9 });
    carts.push(c);
    pieces += 2;
  }

  // ---- the cattle pasture: a big railed rectangle paddock in the open mid-east, cattle grazing inside ----------
  const fauna2 = makeFauna(H);
  fauna2.add('horse', 5, -27, { n: 3, radius: 7, speed: 0.32, seed: 91, grazeRatio: 0.5 });
  fauna2.add('goat', 11, -25, { n: 5, radius: 6, speed: 0.38, seed: 92, grazeRatio: 0.55 });
  fauna2.finish();
  pieces += 3;
  const PADDOCK = { cx: 7, cz: -27, w: 14, h: 8.5 };
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    for (const [rx, rz, ryaw] of [
      [PADDOCK.cx - PADDOCK.w / 2 + t * PADDOCK.w, PADDOCK.cz - PADDOCK.h / 2, 0],
      [PADDOCK.cx - PADDOCK.w / 2 + t * PADDOCK.w, PADDOCK.cz + PADDOCK.h / 2, 0],
      [PADDOCK.cx - PADDOCK.w / 2, PADDOCK.cz - PADDOCK.h / 2 + t * PADDOCK.h, PI / 2],
      [PADDOCK.cx + PADDOCK.w / 2, PADDOCK.cz - PADDOCK.h / 2 + t * PADDOCK.h, PI / 2],
    ]) {
      if (blocked(rx, rz)) continue;
      railItems.push({ x: rx, z: rz, yaw: ryaw + (rng() - 0.5) * 0.06 });
      pieces++;
    }
  }
  // hay cocks scattered downwind of the paddock — mid-read texture for the open grass
  for (let i = 0; i < 7; i++) {
    const hx = -2 + rng() * 20, hz = -33 + rng() * 5;
    if (blocked(hx, hz)) continue;
    hayItems.push({ x: hx, z: hz, yaw: rng() * 2, angle: 90 });
    pieces++;
  }

  // ---- pasture shade trees (small clumps near the folds and farms) ------------------------------------------------------
  const TREE_PTS = [[-1.15, 0.55], [1.15, 0.55], [0.55, 2.1], [0.3, 2.9], [0, 3.9], [-0.3, 2.9], [-0.55, 2.1]];
  const TREE_MATS = H.printed(TREE_PTS, paintTree, { res: 0.7, cross: true });
  const treeSpots = [[-36, -34], [-24, -24], [-2, -30], [12, -34], [24, -12], [-40, -24], [4, -24], [-18, -14], [28, -22], [-44, -34]];
  const treeItems = [];
  for (const [tx, tz] of treeSpots) {
    if (blocked(tx, tz)) continue;
    treeItems.push({ x: tx + (rng() - 0.5), z: tz + (rng() - 0.5), yaw: rng() * PI, scale: 0.75 + rng() * 0.4, angle: 80 + rng() * 20 });
    pieces++;
  }
  if (treeItems.length) {
    const trees1 = treeItems.filter((_, i) => i % 3 !== 2);
    const trees2 = treeItems.filter((_, i) => i % 3 === 2);
    if (trees1.length) batchCrosses(TREE_PTS, TREE_MATS, trees1, H);
    if (trees2.length) batchCrosses(TREE_PTS, TREE_MATS2, trees2, H);
  }

  // ================= the crossroads market at (-2,-12) =================================================================
  const MK = { x: -2, z: -12 };
  // stalls: post frame + striped cloth awning sloping forward + a goods table
  const AWNING_PTS = [[-1.1, -0.5], [1.1, -0.5], [1.1, 0.5], [-1.1, 0.5]];
  const awningColors = [
    ['#a84a3c', '#e8dcc2'], ['#3c5a7a', '#e8dcc2'], ['#7a6a2e', '#f2e4c8'], ['#6e3c5a', '#e8dcc2'], ['#3c6e4a', '#f2e4c8'],
  ];
  const AWN_MATS = awningColors.map(([a, b]) => H.printed(AWNING_PTS, paintAwning(a, b), { res: 0.8 }));
  const TABLE_PTS = [[-1.0, -0.55], [1.0, -0.55], [1.0, 0.55], [-1.0, 0.55]];
  const TABLE_MATS = H.printed(TABLE_PTS, paintTable, { res: 0.8 });
  const stallSpots = [
    [-6.5, -10.5, 0.3], [-4, -8.8, 0.1], [0.5, -9.2, -0.2], [2.8, -11.5, -0.5], [-0.5, -14.8, PI - 0.2],
  ];
  const postMat = new THREE.MeshStandardMaterial({ color: '#5a422c', roughness: 1 });
  // static stall frames merge into a handful of meshes: one posts mesh, one tables mesh, one awning mesh per colour
  const postGeos = [], tableGeos = [], awnGeos = [[], [], [], [], []];
  const shapeUV = (g) => { const p2 = g.getAttribute('position'), u2 = g.getAttribute('uv'); for (let k = 0; k < p2.count; k++) u2.setXY(k, p2.getX(k), p2.getY(k)); };
  stallSpots.forEach(([sx, sz, syaw], si) => {
    if (blocked(sx, sz)) return;
    const world = new THREE.Matrix4().makeRotationY(syaw).setPosition(sx, 0, sz);
    for (const [px2, pz2] of [[-0.95, 0.45], [0.95, 0.45], [-0.95, -0.55], [0.95, -0.55]]) {
      const p = new THREE.PlaneGeometry(0.09, 2.0);
      p.applyMatrix4(new THREE.Matrix4().copy(world).multiply(new THREE.Matrix4().setPosition(px2, 1.0, pz2)));
      postGeos.push(p);
    }
    const awn = new THREE.PlaneGeometry(2.2, 1.0); shapeUV(awn);
    const awM = new THREE.Matrix4().makeRotationX(-PI / 2 + 0.38).setPosition(0, 2.0, -0.05);
    awn.applyMatrix4(new THREE.Matrix4().copy(world).multiply(awM));
    awnGeos[si].push(awn);
    const table = new THREE.PlaneGeometry(2.0, 1.1); shapeUV(table);
    const tbM = new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, 0.72, 0.35);
    table.applyMatrix4(new THREE.Matrix4().copy(world).multiply(tbM));
    tableGeos.push(table);
    pieces += 3;
  });
  const addMerged = (geos, mat) => {
    if (!geos.length) return;
    const mesh = new THREE.Mesh(mergeGeoms(geos), mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  };
  addMerged(postGeos, postMat);
  { const tm = Array.isArray(TABLE_MATS) ? TABLE_MATS[0] : TABLE_MATS; tm.side = THREE.DoubleSide; addMerged(tableGeos, tm); }
  awnGeos.forEach((geos, i) => { if (geos.length) { const m = Array.isArray(AWN_MATS[i]) ? AWN_MATS[i][0] : AWN_MATS[i]; m.side = THREE.DoubleSide; addMerged(geos, m); } });

  // the inn: bigger house class, warm windows, a swinging sign on a bracket
  const innX = -7.5, innZ = -14.5;
  let signPivot = null;
  if (!blocked(innX, innZ)) {
    const node = boxShared({
      w: 4.4, d: 3.2, wallH: 2.4, roofH: 1.4, paper: H.paper, seed: seed(),
      paints: { front: cotPaint('#7a5c44', 0.8), gable: paintGable, roof: paintThatch },
      print: { ...H.cardOpts(innX, innZ), pxPerUnit: 24 }, cacheKey: 'vcA',
    });
    H.popup(null, null, { node, x: innX, z: innZ, yaw: 0.5, height: 3.8, level: true });
    H.glowing(node);
    pieces++;
    // the swinging sign: bracket post + small painted card on a pivot
    const sg = new THREE.Group();
    const post = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 2.1), postMat);
    post.position.y = 1.05;
    sg.add(post);
    const arm = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.08), postMat);
    arm.position.set(0.36, 2.0, 0);
    sg.add(arm);
    signPivot = new THREE.Group();
    signPivot.position.set(0.62, 1.98, 0);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), (() => {
      const m = H.printed([[-0.31, -0.25], [0.31, -0.25], [0.31, 0.25], [-0.31, 0.25]], paintSign, { res: 1, cross: true });
      return Array.isArray(m) ? m[0] : m;
    })());
    { const pos = sign.geometry.getAttribute('position'), uv = sign.geometry.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i)); }
    sign.position.y = -0.28;
    signPivot.add(sign);
    sg.add(signPivot);
    sg.traverse((o) => { o.castShadow = false; });
    H.popup(null, null, { node: sg, x: innX + 2.6, z: innZ + 1.6, yaw: 0.5, height: 2.2, level: true });
    pieces += 2;
  }

  // the signpost stone in the junction centre with three direction arms
  const SP_PTS = [[-0.4, 0], [0.4, 0], [0.34, 1.7], [0.2, 2.0], [-0.2, 2.0], [-0.34, 1.7]];
  const SP_MATS = H.printed(SP_PTS, paintSignpost, { res: 0.9, cross: true });
  if (!blocked(MK.x + 1.2, MK.z - 1.5)) {
    const sp = crossCard(SP_PTS, { materials: SP_MATS, angle: 90 });
    H.popup(null, null, { node: sp, x: MK.x + 1.2, z: MK.z - 1.5, yaw: rng(), height: 2.0 });
    pieces++;
  }

  // market folk: merchants behind their stalls, shoppers looping the lanes
  for (const [sx, sz] of [[-6.2, -11.6], [0.8, -10.2]]) folk.add(sx, sz, { kind: 'merchant', yaw: rng() * 2 - 1 });
  const west = ROADS[0];
  const loops = [
    { pts: [[-6, -12], [-2, -10], [2.5, -12.5], [-1, -15]], speed: 0.9, kind: 'town' },
    { pts: [[1.5, -9.5], [-3.5, -9.5], [-6.8, -12], [-1.5, -13.5]], speed: 1.0, kind: 'town' },
    { pts: [west[5], west[6], [MK.x + 2, MK.z + 1], [MK.x - 3, MK.z + 2]], speed: 1.2, kind: 'merchant' },
    { pts: [west[6], west[5], [MK.x - 1, MK.z + 3]], speed: 1.1, kind: 'town' },
  ];
  for (const w of loops) folk.add(0, 0, { kind: w.kind, path: { pts: w.pts.map(([x, z]) => [x + (rng() - 0.5) * 0.5, z + (rng() - 0.5) * 0.5]), speed: w.speed, pause: 0.8 + rng() } });

  const signFlap = signPivot ? flap(signPivot, { amp: 0.24, speed: 1.6, phase: 0.7 }) : null;

  function update(dt, t) {
    fauna.update(dt, t);
    fauna2.update(dt, t);
    // the dog works herd 1: fast circle, always facing along the run
    const a = dogOrbit.a0 + t * dogOrbit.speed;
    const dx = Math.cos(a), dz = Math.sin(a);
    dog.position.set(dogOrbit.cx + dx * dogOrbit.r, 0.02, dogOrbit.cz + dz * dogOrbit.r);
    dog.rotation.y = Math.atan2(-dz, dx);
    if (signFlap) signFlap(dt, t);
  }

  H.spots.market = [[MK.x, 1.5, MK.z], [MK.x, 0.5, MK.z]];

  return {
    update,
    reset() {},
    stats: { pieces, farms: farmN, sheep: HERDS.reduce((s, h) => s + h.n, 0), folk: 8 },
  };
}

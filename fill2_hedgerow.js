// fill2_hedgerow.js — 2차 육지 서쪽+중앙 L1+L2 (world/plan2/LAND_WESTCENTRAL.md): the living-fence net.
// Hedgerow lines along the field patches' south+east edges (partials on north/west for variety) with gate gaps,
// generated programmatically from FIELD_PATCHES and merged into ONE draw; boundary stones at every patch corner
// (one merged draw); two zigzag dry-stone wall runs near (-40,-25); L2 farm detail: three red barns on
// FIELD_PATCHES[1],[5],[9], haycocks, chicken flocks at three farmyards, a doghouse with its dog, and abandoned
// plough/carts at the field edges. Everything repeated is batched; hedgerow/stone/wall meshes never cast shadows.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna, makeCart, smokePlume } from './fill_shared.js';
import { ROADS, ROADS_EXT, FIELD_PATCHES, coastAt } from './map.js';

const PI = Math.PI;

// ---- shared-print construction mechanics (boxShared copied from village.js/fill_pasture.js — print cost 0) ----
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

// ---- static batching (fill_pasture idiom): extruded-card templates merged into single meshes ----------------------
function mergeGeoms(geos) {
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
function batchCrosses(pts, mats, items, H) {
  const tpl = makeCard(pts, { materials: mats }).geometry;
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
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  H.scene.add(mesh);
  return mesh;
}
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
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  H.scene.add(mesh);
  return mesh;
}

// ---- paints --------------------------------------------------------------------------------------------------------
function paintHedge(P) {   // the bushy hedgerow: summer green, leaf dabs, a few white blossom sparks
  const { box } = P;
  P.gradient('#4a6832', '#2e4620', 0.2); P.felt(0.55);
  P.draw((q) => {
    q.fillStyle = P2.rgba('#eef0d8', 0.75);
    for (let i = 0; i < 7; i++) {
      const fx = box.x0 + box.w * (0.1 + ((i * 0.37) % 0.8)), fy = box.y0 + box.h * (0.25 + ((i * 0.53) % 0.55));
      q.beginPath(); q.arc(fx, fy, box.h * 0.045, 0, 7); q.fill();
    }
  });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y1 - box.h * 0.14, box.w + 2, box.h * 0.14 + 1); }, '#4a3826', { lip: 0.2, shadow: 0.3, rim: 0, alpha: 0.55 });   // the woody foot
  P.innerShade('#1c2a12', { alpha: 0.26, blurPx: 4 });
}
function paintBoundStone(P) {   // the corner boundary stone: a small grey boulder, moss foot
  const { box } = P;
  P.gradient('#9a968a', '#6e6a5e', 0.2); P.felt(0.55);
  P.marks('dab', { color: '#54504a', alpha: 0.3, size: 0.05, density: 0.9 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y1 - box.h * 0.2, box.w + 2, box.h * 0.2 + 1); }, '#5d7c42', { lip: 0.2, shadow: 0.2, rim: 0, alpha: 0.6 });
  P.draw((q) => {   // the pale lit face
    q.fillStyle = P2.rgba('#c8c4b4', 0.4);
    q.beginPath(); q.ellipse(box.x0 + box.w * 0.38, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.16, -0.4, 0, 7); q.fill();
  });
  P.innerShade('#34322c', { alpha: 0.26, blurPx: 4 });
}
function paintStoneWall(P) {   // dry-stone zigzag wall: rough coursed grey (sheepfold family)
  const { box } = P;
  P.gradient('#8d8a7e', '#6c6a60', 0.2); P.felt(0.55);
  P.marks('brick', { color: '#4c4a42', alpha: 0.45, size: 0.09, width: 1.1, density: 1.1 });
  P.draw((q) => {
    q.fillStyle = P2.rgba('#a8a496', 0.5);
    for (let i = 0; i < 7; i++) q.fillRect(box.x0 + (i / 7) * box.w + box.w * 0.02, box.y0, box.w / 9, box.h * 0.16);
  });
  P.innerShade('#34322c', { alpha: 0.26, blurPx: 4 });
}
function paintBarnFront(P) {   // the red barn: big double doors, dark interior slit (pasture family)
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
function paintThatch(P) {
  const { box } = P;
  P.gradient('#8a7040', '#5e4a28', 0.25); P.felt(0.6);
  P.marks('hatch', { color: '#46361c', alpha: 0.45, size: 0.09, angle: 0.5, width: 1.1, density: 1.1 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.12); }, '#c8b8a0', { lip: 0.4, shadow: 0.3, rim: 0, alpha: 0.4 });
  P.innerShade('#2e2410', { alpha: 0.26, blurPx: 5 });
}
function paintHaycock(P) {   // the conical haycock: warm straw, banded wound rows
  const { box } = P;
  P.gradient('#c8a04e', '#8a6a30', 0.25); P.felt(0.55);
  P.marks('hatch', { color: '#6e5222', alpha: 0.4, size: 0.08, angle: 0.35, width: 1.0, density: 1.1 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#8a6a30', 0.6); q.lineWidth = 1.2 * P.px;
    for (const fy of [0.35, 0.6]) {
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.12, box.y0 + box.h * fy);
      q.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 + box.h * (fy + 0.06), box.x0 + box.w * 0.88, box.y0 + box.h * fy); q.stroke();
    }
  });
  P.innerShade('#4a3410', { alpha: 0.26, blurPx: 5 });
}
function paintPlough(P) {   // the abandoned plough: dark timber beam and handles, a rusted share
  const { box } = P;
  P.gradient('#6e4f34', '#4a3220', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = '#8a4a2e';   // the rusted iron share near the front foot
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.62, box.y0 + box.h * 0.5);
    q.lineTo(box.x0 + box.w * 0.8, box.y0 + box.h * 0.42);
    q.lineTo(box.x0 + box.w * 0.72, box.y0 + box.h * 0.1);
    q.closePath(); q.fill();
    q.strokeStyle = P2.rgba('#2e1e10', 0.6); q.lineWidth = 1.2 * P.px;
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.08, box.y0 + box.h * 0.45); q.lineTo(box.x0 + box.w * 0.7, box.y0 + box.h * 0.5); q.stroke();
  });
  P.innerShade('#241708', { alpha: 0.28, blurPx: 4 });
}
function paintDoghouse(P) {   // little plank doghouse wall: weathered boards, dark door hole
  const { box } = P;
  P.gradient('#7a5c3e', '#543e28', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3e2c1a', 0.5); q.lineWidth = 1.1 * P.px;
    for (const fx of [0.3, 0.62]) { q.beginPath(); q.moveTo(box.x0 + box.w * fx, box.y0); q.lineTo(box.x0 + box.w * fx, box.y1); q.stroke(); }
  });
  P.innerShade('#241a0c', { alpha: 0.26, blurPx: 4 });
}

// =====================================================================================================================
export function buildHedgerowZone(H, rect, folk, ctx) {
  const rng = P2.rng(8600);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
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
  function roadDist(x, z) {
    let best = 1e9;
    for (const road of [...ROADS, ...ROADS_EXT]) {
      for (let i = 0; i < road.length - 1; i++) {
        const [ax, az] = road[i], [bx, bz] = road[i + 1];
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
        best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)));
      }
    }
    return best;
  }

  // ---- L1: the hedgerow net — bushy cards along each patch's south+east edges (+ alternating partial north/west) ----
  const HEDGE_PTS = P2.shape.mound(P2.rng(431), { w: 1.45, h: 1.0, lobes: 5, depth: 0.22 });
  const HEDGE_MATS = H.printed(HEDGE_PTS, paintHedge, { res: 0.6, cross: true });
  const hedgeItems = [];
  const nearPlaced = (x, z, r) => hedgeItems.some((it) => Math.hypot(it.x - x, it.z - z) < r);
  // first-pass + pack-mate furniture the hedge net must not crowd: the valley stream course (fill2_shore),
  // the pasture sheepfolds' centres, the wells and the parked carts
  const HEDGE_CLEAR = [
    [-2.5, -44.5], [-0.5, -42.2], [1.6, -40.3], [0.4, -37.8], [-1.8, -35.6], [-3.2, -33], [-3.6, -30.2], [-3.2, -27.4],
    [-2.2, -35.5], [-4.2, -30.5], [2, -40],
    [-30, -30], [5, -38], [18, -16], [-6, -18], [16, -22], [-24, -30], [12, -12], [-7.5, -14.5], [-2, -12],
  ];
  // wider halts: hamlet and market centres clear a bigger circle so the net never reads through the houses
  const HEDGE_HALT = [[-48, -38, 6], [-14, -22, 6.5], [2, -14, 6], [22, -8, 5], [-2, -12, 5.5]];
  const clearOfFurniture = (x, z) => !HEDGE_CLEAR.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 2.4)
    && !HEDGE_HALT.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
  const hedgeLine = (ax, az, bx, bz, { gaps = [], skipRoad = 0.9 } = {}) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / 0.6));
    const yawL = Math.atan2(bx - ax, bz - az) - PI / 2;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      if (gaps.some((g) => Math.abs(u - g) < 0.09)) continue;
      const hx = ax + (bx - ax) * u, hz = az + (bz - az) * u;
      if (blocked(hx, hz) || roadDist(hx, hz) < skipRoad || !clearOfFurniture(hx, hz)) continue;
      if (nearPlaced(hx, hz, 0.35)) continue;
      hedgeItems.push({ x: hx, z: hz, yaw: yawL, scale: 1.15 + rng() * 0.3, angle: 80 + rng() * 20 });
      pieces++;
    }
  };
  FIELD_PATCHES.forEach(([fx, fz, fw, fh], pi) => {
    const x0 = fx - fw / 2, x1 = fx + fw / 2, z0 = fz - fh / 2, z1 = fz + fh / 2;
    // the south edge (always, gate at middle) and the east edge (always, gate near the south corner)
    hedgeLine(x0, z1, x1, z1, { gaps: [0.5] });
    hedgeLine(x1, z1, x1, z0, { gaps: [0.2] });
    // partial north AND west edges alternate per patch: coverage ~65% of each field, the net never closes
    if (pi % 2 === 0) hedgeLine(x1 - fw * 0.15, z0, x0 + fw * 0.1, z0, { gaps: [] });
    if (pi % 3 !== 0) hedgeLine(x0, z0 + fh * 0.1, x0, z1 - fh * 0.15, { gaps: [0.55] });
  });
  // two long cross-field hedgerows stitching neighbouring patches into the network
  hedgeLine(-38, -20.5, -30.5, -20.5, { gaps: [0.5] });
  hedgeLine(8, -22.5, 20, -20.5, { gaps: [0.45] });
  if (hedgeItems.length) batchCrosses(HEDGE_PTS, HEDGE_MATS, hedgeItems, H);

  // ---- boundary stones: one at every patch corner, just outside the hedge line -------------------------------------
  const STONE_PTS = P2.shape.mound(P2.rng(733), { w: 0.6, h: 0.5, lobes: 4, depth: 0.24 });
  const STONE_MATS = H.printed(STONE_PTS, paintBoundStone, { res: 0.7, cross: true });
  const stoneItems = [];
  for (const [fx, fz, fw, fh] of FIELD_PATCHES) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const bx = fx + sx * (fw / 2 + 0.35), bz = fz + sz * (fh / 2 + 0.35);
      if (blocked(bx, bz)) continue;
      stoneItems.push({ x: bx, z: bz, yaw: rng() * PI, scale: 0.8 + rng() * 0.5, angle: 90 });
      pieces++;
    }
  }
  if (stoneItems.length) batchCrosses(STONE_PTS, STONE_MATS, stoneItems, H);

  // ---- two zigzag dry-stone wall runs between the ruins and the pasture (near (-40,-25)) -----------------------------
  const WALL_PTS = [[-0.95, 0], [0.95, 0], [0.95, 0.7], [-0.95, 0.7]];
  const WALL_MATS = H.printed(WALL_PTS, paintStoneWall, { res: 0.6 });
  const wallItems = [];
  const zigzag = (pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.7));
      const yawL = Math.atan2(bx - ax, bz - az) - PI / 2;
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        const wx = ax + (bx - ax) * u, wz = az + (bz - az) * u;
        if (blocked(wx, wz) || roadDist(wx, wz) < 1.2) continue;
        wallItems.push({ x: wx, z: wz, yaw: yawL + (rng() - 0.5) * 0.06, scale: 0.95 + rng() * 0.15 });
        pieces++;
      }
    }
  };
  zigzag([[-45.5, -25.8], [-42.5, -24.2], [-39.5, -25.9], [-36.5, -24.3], [-34.5, -25.6]]);
  zigzag([[-44.8, -29.2], [-41.8, -27.6], [-38.8, -29.1], [-36.2, -27.7]]);
  if (wallItems.length) batchFlats(WALL_PTS, WALL_MATS, wallItems, H);

  // ---- L2: three extra red barns on the empty patches F[1], F[5], F[9] -------------------------------------------------
  for (const pi of [1, 5, 9]) {
    const [fx, fz, fw, fh] = FIELD_PATCHES[pi];
    const bx = fx + 0.4, bz = fz - fh * 0.15;
    if (blocked(bx, bz)) continue;
    const node = boxShared({
      w: 3.8, d: 2.9, wallH: 2.1, roofH: 1.3, paper: H.paper, seed: seed(),
      paints: { front: paintBarnFront, gable: paintBarnGable, roof: paintThatch },
      print: { ...H.cardOpts(bx, bz), pxPerUnit: 24 }, cacheKey: 'pbarn',
    });
    H.popup(null, null, { node, x: bx, z: bz, yaw: rng() * 0.7 - 0.35 + (rng() < 0.5 ? 0 : PI), height: 3.4, level: true });
    pieces++;
  }

  // ---- haycocks: conical straw piles scattered through the pasture -----------------------------------------------------
  const COCK_PTS = [[-0.55, 0], [0.55, 0], [0.42, 0.4], [0.24, 0.72], [0.1, 1.02], [0.02, 1.14], [-0.08, 1.04], [-0.26, 0.74], [-0.44, 0.42]];
  const COCK_MATS = H.printed(COCK_PTS, paintHaycock, { res: 0.7, cross: true });
  const cockSpots = [
    [-33.5, -25.5], [-17, -29], [-5.5, -13.2], [12.5, -7.8], [26.5, -13.4], [-39.5, -13.2], [16.5, -26], [0.5, -31],
  ];
  const cockItems = [];
  for (const [cx, cz] of cockSpots) {
    if (blocked(cx, cz) || roadDist(cx, cz) < 1.4) continue;
    cockItems.push({ x: cx, z: cz, yaw: rng() * PI, scale: 0.85 + rng() * 0.35, angle: 80 + rng() * 20 });
    pieces++;
  }
  if (cockItems.length) batchCrosses(COCK_PTS, COCK_MATS, cockItems, H);

  // ---- the doghouse at F[2]'s yard + one farm dog ----------------------------------------------------------------------
  const DH = { x: -6.2, z: -14.6 };
  if (!blocked(DH.x, DH.z)) {
    const g = new THREE.Group();
    const DP = [[-0.55, 0], [0.55, 0], [0.55, 0.62], [0, 0.95], [-0.55, 0.62]];
    const DP_MATS = H.printed(DP, paintDoghouse, { res: 0.9, cross: true });
    const dh = crossCard(DP, { materials: DP_MATS, angle: 90 });
    g.add(dh);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 10), new THREE.MeshBasicMaterial({ color: '#1c130a' }));
    hole.position.set(0, 0.28, 0.043);
    g.add(hole);
    g.traverse((o) => { o.castShadow = false; });
    H.popup(null, null, { node: g, x: DH.x, z: DH.z, yaw: 0.6, height: 0.95, level: true });
    pieces += 2;
  }

  // ---- abandoned gear at the field edges: two hay carts + one plough, all still ----------------------------------------
  const carts = [];
  for (const [cx, cz, cyaw] of [[-34.8, -30.8, 1.9], [4.8, -36.6, -0.8]]) {
    if (blocked(cx, cz) || roadDist(cx, cz) < 1.3) continue;
    const c = makeCart(H, { x: cx, z: cz, yaw: cyaw, hay: true, scale: 0.85 });
    c.group.traverse((o) => { if (o.isMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
    carts.push(c);
    pieces += 2;
  }
  const PLOUGH_PTS = [[-0.62, 0], [0.62, 0], [0.6, 0.34], [0.34, 0.42], [0.16, 0.78], [0.04, 0.78], [0.06, 0.44], [-0.3, 0.5], [-0.56, 0.4]];
  const PLACE = [[29.8, -17.8, 2.4]];
  const PL_MATS = H.printed(PLOUGH_PTS, paintPlough, { res: 0.9, cross: true });
  for (const [px, pz, pyaw] of PLACE) {
    if (blocked(px, pz) || roadDist(px, pz) < 1.2) continue;
    const pl = crossCard(PLOUGH_PTS, { materials: PL_MATS, angle: 85 });
    pl.traverse((o) => { o.castShadow = false; });
    H.popup(null, null, { node: pl, x: px, z: pz, yaw: pyaw, height: 0.8, level: true });
    pieces++;
  }

  // ---- chickens at three farmyards: fast small-radius wander + one yard dog --------------------------------------------
  const fauna = makeFauna(H);
  fauna.add('chicken', -8, -14.2, { n: 5, radius: 2.6, speed: 0.95, seed: 91, grazeRatio: 0.4 });
  fauna.add('chicken', -42.3, -14.5, { n: 4, radius: 2.4, speed: 1.0, seed: 92, grazeRatio: 0.35 });
  fauna.add('chicken', -27.6, -10.8, { n: 4, radius: 2.2, speed: 0.9, seed: 93, grazeRatio: 0.4 });
  fauna.add('dog', DH.x - 1.2, DH.z - 0.8, { n: 1, radius: 2.6, speed: 0.55, seed: 94, grazeRatio: 0 });
  fauna.finish();
  pieces += 14;

  // a farmer couple tending the yards
  folk.add(-9.2, -14.8, { kind: 'herder', path: { pts: [[-9.2, -14.8], [-7, -13.4], [-6.4, -15.6], [-9.6, -16.2]], speed: 0.5, pause: 3.2 } });
  folk.add(-27, -12.4, { kind: 'herder', path: { pts: [[-27, -12.4], [-25.6, -10.6], [-29.2, -10.2], [-29.8, -13]], speed: 0.45, pause: 3.8 } });

  function update(dt, t) {
    fauna.update(dt, t);
  }

  H.spots.hedgerow = [[-30, 1, -22], [-30, 0.5, -22]];

  return {
    update,
    reset() {},
    stats: { pieces, hedges: hedgeItems.length, stones: stoneItems.length, walls: wallItems.length },
  };
}

// fill_orchard.js — CENTRAL pack part E+N: the south meadow between the beacon hill and the coast. A walled fruit
// orchard in blossom at (14,14), a beehive row with bees circling, a scarecrow flapping in the field, two farmers —
// and the little pond at (24,18): ducks circling the printed water, reeds at the edge, a fisherman sitting with his
// rod. The hay-wagon travels the south road segment (28,10) -> (2,8) and back, horse ahead, wheels rolling.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna, makeCart, flap } from './fill_shared.js';
import { coastAt } from './map.js';

const PI = Math.PI;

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
function paintFruitTree(P) {   // short round-canopy fruit tree: green puff over a trunk stub, blossom/fruit dots
  const { box } = P;
  P.gradient('#587a44', '#3a5430', 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.44, box.y0 - 1, box.w * 0.12, box.h * 0.34); }, '#4a3524', { lip: 0.2, shadow: 0.3, rim: 0 });
  P.marks('dab', { color: '#2a4422', alpha: 0.35, size: 0.06, density: 0.9 });
  P.draw((q) => {   // the blossom: white-orange dots scattered over the crown
    for (let i = 0; i < 14; i++) {
      const a = (i * 2.4) % 6.28, rr = 0.1 + (i % 4) * 0.07;
      const x = box.x0 + box.w * (0.5 + Math.cos(a) * rr * 1.6), y = box.y0 + box.h * (0.42 + Math.sin(a) * rr * 0.9);
      q.fillStyle = i % 3 === 0 ? '#e8923c' : '#f2e8dc';
      q.beginPath(); q.arc(x, y, box.w * 0.035, 0, 7); q.fill();
    }
  });
  P.innerShade('#16240f', { alpha: 0.28, blurPx: 5 });
}
function paintFence(P) {   // low orchard fence: two planks on posts
  const { box } = P;
  P.gradient('#8a7454', '#6a563c', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#4e3c26', 0.65); q.lineWidth = 1.2 * P.px;
    for (const fy of [0.32, 0.66]) { q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * fy); q.lineTo(box.x1, box.y0 + box.h * fy); q.stroke(); }
    for (const fx of [0.1, 0.5, 0.9]) { q.beginPath(); q.moveTo(box.x0 + box.w * fx, box.y0); q.lineTo(box.x0 + box.w * fx, box.y1); q.stroke(); }
  });
  P.innerShade('#2e2412', { alpha: 0.22, blurPx: 4 });
}
function paintHive(P) {   // the skep beehive: warm straw dome with amber banding and a dark flight hole
  const { box } = P;
  P.gradient('#c8a04e', '#96702e', 0.25); P.felt(0.55);
  for (const fy of [0.25, 0.5, 0.75]) P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.07); }, '#7a5a26', { lip: 0.35, shadow: 0.3, rim: 0, alpha: 0.8 });
  P.layer((q) => { q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.82, box.w * 0.07, 0, 7); q.fill(); }, '#2e2412', { lip: 0.3, shadow: 0.2 });
  P.innerShade('#4a3410', { alpha: 0.24, blurPx: 4 });
}
function paintReed(P) {   // tall pale-green blades with brown seed heads
  const { box } = P;
  P.gradient('#7a8a4e', '#55652e', 0.3); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#8a9a5a', 0.8); q.lineWidth = 1.4 * P.px; q.lineCap = 'round';
    for (const fx of [0.25, 0.5, 0.75]) {
      q.beginPath(); q.moveTo(box.x0 + box.w * fx, box.y1);
      q.quadraticCurveTo(box.x0 + box.w * (fx + 0.06), box.y0 + box.h * 0.5, box.x0 + box.w * (fx - 0.03), box.y0 + box.h * 0.1);
      q.stroke();
    }
    q.fillStyle = '#6e4a26';
    for (const fx of [0.25, 0.5, 0.75]) q.fillRect(box.x0 + box.w * (fx - 0.03) - box.w * 0.03, box.y0, box.w * 0.06, box.h * 0.22);
  });
  P.innerShade('#2a3414', { alpha: 0.24, blurPx: 4 });
}
function paintScarecrow(P) {   // cross-post figure: dark coat, straw hair, stitched head
  const { box } = P;
  P.gradient('#6e5a3c', '#4e3e26', 0.2); P.felt(0.5);
  P.layer((q) => {   // the arms bar
    q.fillRect(box.x0 - 1, box.y0 + box.h * 0.3, box.w + 2, box.h * 0.1);
  }, '#543e28', { lip: 0.3, shadow: 0.3 });
  P.layer((q) => { q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.14, box.w * 0.16, 0, 7); q.fill(); }, '#c8a878', { lip: 0.4, shadow: 0.3 });
  P.draw((q) => {
    q.fillStyle = '#8a6a30';
    for (let i = 0; i < 5; i++) q.fillRect(box.x0 + box.w * (0.34 + i * 0.06), box.y0 - 1, box.w * 0.03, box.h * 0.12);
  });
  P.marks('patch', { color: '#3e2e1a', alpha: 0.4, size: 0.06, density: 0.7 });
  P.innerShade('#241a0c', { alpha: 0.28, blurPx: 4 });
}
function paintStrawHat(P) {
  const { box } = P;
  P.gradient('#d8bc72', '#a8854a', 0.25); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e5222', 0.6); q.lineWidth = 1.0 * P.px;
    q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.7); q.lineTo(box.x1, box.y0 + box.h * 0.7); q.stroke();
  });
  P.innerShade('#4a3410', { alpha: 0.24, blurPx: 4 });
}
function paintRod(P) {
  P.gradient('#7a5c3e', '#543e28', 0.2); P.felt(0.4);
}

// =================================================================================================================
export function buildOrchardZone(H, rect, folk, ctx) {
  const rng = P2.rng(5200);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const scene = H.scene;
  let pieces = 0;

  const sea = (x, z) => z > coastAt(x) - 1.5;
  const inside = (x, z) => x >= 0 && x <= 30 && z >= 8 && z <= 24 && !sea(x, z);

  // ---- the orchard: a grid of short round-canopy fruit trees inside a low plank fence -------------------------------
  const OC = { x: 14, z: 14 };
  const TREE_PTS = P2.shape.mound(P2.rng(77), { w: 1.5, h: 1.5, lobes: 6 });
  const TREE_MATS = H.printed(TREE_PTS, paintFruitTree, { res: 0.7, cross: true });
  let treeN = 0;
  const treeItems = [];
  for (let gx = 0; gx < 6; gx++) for (let gz = 0; gz < 4; gz++) {
    if ((gx === 2 && gz === 3) || (gx === 3 && gz === 0) || (gx === 5 && gz === 3)) continue;   // irregular gaps
    const tx = 9 + gx * 2.05 + (rng() - 0.5) * 1.6, tz = 10.4 + gz * 2.1 + (rng() - 0.5) * 1.6;
    if (!inside(tx, tz) || treeN >= 22) continue;
    treeItems.push({ x: tx, z: tz, yaw: rng() * PI, scale: 0.9 + rng() * 0.35, angle: 80 + rng() * 20 });
    treeN++; pieces++;
  }
  if (treeItems.length) batchCrosses(TREE_PTS, TREE_MATS, treeItems, H);

  // the fence ring with a gate gap on the west side
  const FENCE_PTS = [[-1.05, 0], [1.05, 0], [1.05, 0.5], [-1.05, 0.5]];
  const FENCE_MATS = H.printed(FENCE_PTS, paintFence, { res: 0.6 });
  const x0 = 7.6, x1 = 20.6, z0 = 8.9, z1 = 19.4;
  const fenceItems = [];
  const fenceLine = (ax, az, bx, bz, gapU = null) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.1);
    const yawL = Math.atan2(bx - ax, bz - az) - PI / 2;   // print +x (the card's length) runs along the line — the fauna yaw convention
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      if (gapU !== null && Math.abs(u - gapU) < 0.13) continue;
      const fx = ax + (bx - ax) * u, fz = az + (bz - az) * u;
      if (!inside(fx, fz)) continue;
      fenceItems.push({ x: fx, z: fz, yaw: yawL });
      pieces++;
    }
  };
  fenceLine(x0, z0, x1, z0);
  fenceLine(x0, z1, x1, z1);
  fenceLine(x0, z0, x0, z1, 0.5);   // the west gate
  fenceLine(x1, z0, x1, z1);
  if (fenceItems.length) batchFlats(FENCE_PTS, FENCE_MATS, fenceItems, H);

  // ---- the beehives: a row south of the trees, bees circling above --------------------------------------------------
  const HIVE_PTS = P2.shape.mound(P2.rng(88), { w: 0.85, h: 0.85, lobes: 5 });
  const HIVE_MATS = H.printed(HIVE_PTS, paintHive, { res: 0.8, cross: true });
  const hives = [];
  const hiveItems = [];
  for (let i = 0; i < 7; i++) {
    const hx = 9.5 + i * 1.35, hz = 20.6 + (rng() - 0.5) * 0.5;
    if (!inside(hx, hz)) continue;
    hiveItems.push({ x: hx, z: hz, yaw: rng() * 2, angle: 90 });
    hives.push([hx, hz]);
    pieces++;
  }
  if (hiveItems.length) batchCrosses(HIVE_PTS, HIVE_MATS, hiveItems, H);
  // bees: tiny dark-amber disc cards circling their hive (small billboards, cheap)
  const beeMat = new THREE.MeshBasicMaterial({ color: '#6e5222' });
  const bees = [];
  for (let i = 0; i < Math.min(5, hives.length); i++) {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.05, 6), beeMat);
    scene.add(b);
    bees.push({ m: b, cx: hives[i][0], cz: hives[i][1], r: 0.5 + rng() * 0.5, sp: 2.2 + rng() * 1.6, ph: rng() * 6.3, h: 1.0 + rng() * 0.5 });
    pieces++;
  }

  // ---- the scarecrow in the field patch east of the orchard, cloth flapping -------------------------------------------
  const SC = { x: 23.5, z: 12 };
  const scareFlaps = [];
  if (inside(SC.x, SC.z)) {
    const SC_PTS = [[-0.5, 0], [0.5, 0], [0.42, 1.35], [-0.42, 1.35]];
    const SC_MATS = H.printed(SC_PTS, paintScarecrow, { res: 0.9, cross: true });
    const g = new THREE.Group();
    const body = crossCard(SC_PTS, { materials: SC_MATS, angle: 85 });
    g.add(body);
    const HAT_PTS = P2.shape.mound(P2.rng(99), { w: 0.55, h: 0.3, lobes: 3 });
    const HAT_MATS = H.printed(HAT_PTS, paintStrawHat, { res: 0.9, cross: true });
    const hat = crossCard(HAT_PTS, { materials: HAT_MATS, angle: 90 });
    hat.position.y = 1.28;
    g.add(hat);
    // the flapping cloth strips tied to the arms
    for (const s of [-1, 1]) {
      const pv = new THREE.Group();
      pv.position.set(s * 0.5, 1.05, 0);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.3),
        new THREE.MeshStandardMaterial({ color: s < 0 ? '#a84a3c' : '#3c5a7a', roughness: 1, side: THREE.DoubleSide }));
      cloth.position.y = -0.15;
      pv.add(cloth);
      g.add(pv);
      scareFlaps.push(flap(pv, { amp: 0.5, speed: 2.6 + rng(), phase: rng() * 6 }));
    }
    g.traverse((o) => { if (o.castShadow && !o.material?.emissiveMap) o.castShadow = false; });
    H.popup(null, null, { node: g, x: SC.x, z: SC.z, yaw: 0.4, height: 1.7 });
    pieces += 3;
  }

  // ---- two farmers at work in the rows ---------------------------------------------------------------------------------
  folk.add(11, 12, { kind: 'herder', path: { pts: [[11, 12], [16, 11.5], [17, 15], [12, 15.5]], speed: 0.5, pause: 3.5 } });
  folk.add(22.5, 13.5, { kind: 'herder', path: { pts: [[22.5, 13.5], [24.5, 11], [25.5, 13], [23, 15]], speed: 0.45, pause: 4 } });

  // ================= the pond at (24,18): ducks, reeds, the fisherman =================================================
  const PD = { x: 24, z: 18 };
  const fauna = makeFauna(H);
  fauna.add('duck', PD.x, PD.z, { n: 4, radius: 2.6, speed: 0.5, seed: 61, grazeRatio: 0, y: 0.02 });
  fauna.finish();
  pieces += 4;

  const REED_PTS = [[-0.2, 0], [0.2, 0], [0.16, 0.95], [-0.16, 0.95]];
  const REED_MATS = H.printed(REED_PTS, paintReed, { res: 0.7, cross: true });
  const reedItems = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + rng() * 0.4;
    const rx = PD.x + Math.cos(a) * (2.6 + rng() * 0.5), rz = PD.z + Math.sin(a) * (2.1 + rng() * 0.5);
    if (!inside(rx, rz)) continue;
    reedItems.push({ x: rx, z: rz, yaw: rng() * PI, scale: 0.8 + rng() * 0.4, angle: 75 + rng() * 25 });
    pieces++;
  }
  if (reedItems.length) batchCrosses(REED_PTS, REED_MATS, reedItems, H);

  // the fisherman: sitting on the west bank, rod card angling out over the water
  const FX = PD.x - 3.1, FZ = PD.z - 0.4;
  if (inside(FX, FZ)) {
    folk.add(FX, FZ, { kind: 'town', yaw: Math.atan2(PD.x - FX, PD.z - FZ) });
    const g = new THREE.Group();
    const rodMat = H.printed([[-0.03, 0], [0.03, 0], [0.03, 1.6], [-0.03, 1.6]], paintRod, { res: 0.7, cross: true });
    const rod = crossCard([[-0.03, 0], [0.03, 0], [0.03, 1.6], [-0.03, 1.6]], { materials: rodMat, angle: 20 });
    rod.position.set(0.3, 0.5, 0);
    rod.rotation.z = -1.0;   // leaning out over the water
    rod.rotation.y = 0.5;
    g.add(rod);
    g.traverse((o) => { o.castShadow = false; });
    H.popup(null, null, { node: g, x: FX + 0.4, z: FZ + 0.3, yaw: 0.6, height: 1.0, level: true });
    pieces++;
  }

  // ================= the hay-wagon: cart + horse + driver on the south road segment ====================================
  const A = [28, 10], B = [2, 8];
  const segLen = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const segYaw = Math.atan2(B[0] - A[0], B[1] - A[1]) - PI / 2;   // cart forward +x
  const cart = makeCart(H, { x: A[0], z: A[1], yaw: segYaw, hay: true, scale: 1 });
  pieces += 2;
  // the horse: one fauna horse we drive by hand along the same line, a length ahead of the cart
  const wagonFauna = makeFauna(H);
  wagonFauna.add('horse', A[0], A[1], { n: 1, radius: 0.5, speed: 0.01, seed: 91, grazeRatio: 1 });
  wagonFauna.finish();
  pieces++;

  let horseMeshRef = null;
  scene.traverse((o) => { if (o.name === 'fauna:horse' && o.count === 1) horseMeshRef = o; });
  // driver: a seated silhouette card glued to the cart bed front
  const drvMat = new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 1 });
  const drv = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.75), drvMat);
  drv.position.set(0.75, 1.45, 0);
  cart.group.add(drv);
  pieces++;
  // access the fauna item: makeFauna keeps items in closure — instead we animate the single instance matrix directly
  const wagon = { u: 0.3, dir: -1, speed: 1.15 / segLen, pauseT: 0 };
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(0.95, 0.95, 0.95), _e = new THREE.Euler();

  function update(dt, t) {
    fauna.update(dt, t);
    wagonFauna.update(dt, t);
    for (const f of scareFlaps) f(dt, t);
    for (const b of bees) {
      const a2 = t * b.sp + b.ph;
      b.m.position.set(b.cx + Math.cos(a2) * b.r, b.h + Math.sin(a2 * 1.7) * 0.18, b.cz + Math.sin(a2) * b.r);
    }
    // the wagon ping-pong along (28,10)-(2,8), pausing at the ends; wheels roll with travel
    if (wagon.pauseT > 0) wagon.pauseT -= dt;
    else {
      wagon.u += wagon.dir * wagon.speed * dt;
      if (wagon.u >= 1) { wagon.u = 1; wagon.dir = -1; wagon.pauseT = 3.2; }
      if (wagon.u <= 0) { wagon.u = 0; wagon.dir = 1; wagon.pauseT = 3.2; }
    }
    const wx = A[0] + (B[0] - A[0]) * wagon.u, wz = A[1] + (B[1] - A[1]) * wagon.u;
    // unit travel direction along the segment (cart forward is always its local +x, flipped by yaw at the turn)
    const dirx = ((B[0] - A[0]) / segLen) * wagon.dir, dirz = ((B[1] - A[1]) / segLen) * wagon.dir;
    const yaw = Math.atan2(dirx, dirz) - PI / 2;
    cart.group.position.set(wx, 0.02, wz);
    cart.group.rotation.y = yaw;
    if (wagon.pauseT <= 0) for (const w of cart.wheels) w.rotation.z -= dt * 1.15 / 0.34;
    // the horse walks a length ahead of the cart along the travel direction, re-posed every step (single instance)
    if (horseMeshRef) {
      _p.set(wx + dirx * 2.0, 0.02, wz + dirz * 2.0);
      _e.set(0, yaw, 0, 'YXZ');
      _q.setFromEuler(_e);
      _m4.compose(_p, _q, _s);
      horseMeshRef.setMatrixAt(0, _m4);
      horseMeshRef.instanceMatrix.needsUpdate = true;
    }
  }

  H.spots.orchard = [[OC.x, 1.5, OC.z], [OC.x, 0.5, OC.z]];
  H.spots.pond = [[PD.x, 1.2, PD.z], [PD.x, 0.5, PD.z]];

  return {
    update,
    reset() {},
    stats: { pieces, trees: treeN, hives: hives.length, folk: 3 },
  };
}

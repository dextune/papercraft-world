// fill_shared.js — shared assets for the world-fill packs (see world/plan/SYSTEMS.md). One module owns the
// repeating prints so the three builder packs never duplicate a print class: animal cross-cards (instanced per
// kind), trees, carts, smoke plumes, flag flapping, and the shared coordinate tables (roads extended, field
// patches, the pilgrim path).
//
// API:
//   const fauna = makeFauna(H);  fauna.add(kind, cx, cz, { n, radius, speed, y })  — a herd instanced in ONE draw per kind
//   fauna.finish(); fauna.update(dt, t)   (wire into H.onStep once)
//   kinds: 'sheep' | 'goat' | 'reindeer' | 'horse' | 'dog' | 'duck' | 'rabbit' | 'crow'
//   makeCart(H, { x, z, yaw, hay })  — a cart with two turning wheels; returns { group, update, reset, wheels }
//   smokePlume(H, x, y, z, { scale })  — looping rising smoke cards; returns { update, reset }
//   flap(card, axis)  — makes a card sway in the wind inside update; returns the updater fn(dt, t)
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';

// ---- shared coordinates live in map.js (the print layer owns them); re-exported here for the fill packs ----
export { ROADS_EXT, PILGRIM_PATH, FIELD_PATCHES } from './map.js';

// ---- animal silhouettes v2: each kind gets a REAL polygon outline (the card is cut to the silhouette,
// not a rectangle). Coordinates are in the kind's w×h box units, x right (facing right), y up, feet at y=0.
// quadShape: a parametric quadruped — body ellipse-ish top, four leg notches, neck+head at the front.
function quadShape({ wl = 0.34, belly = 0.3, back = 0.62, headX = 0.42, headY = 0.72, headW = 0.2, muzzle = 0.5, horn = null, tail = true } = {}) {
  const pts = [];
  // start at the rear hoof, walk the outline clockwise: legs as rectangular notches under the belly line
  pts.push([-wl, 0]);
  pts.push([-wl, belly]);
  pts.push([-wl + 0.07, belly]); pts.push([-wl + 0.07, 0]);            // hind leg 1 gap step
  pts.push([-wl + 0.16, 0]); pts.push([-wl + 0.16, belly * 0.96]);     // hind leg 2
  pts.push([wl - 0.24, belly * 0.92]);
  pts.push([wl - 0.2, 0]); pts.push([wl - 0.11, 0]);                   // fore leg 2
  pts.push([wl - 0.11, belly]);
  pts.push([wl - 0.02, belly * 1.02]);
  // chest rises to the neck and head
  pts.push([wl + 0.06, belly * 1.35]);
  pts.push([headX - headW * 0.15, headY - 0.1]);
  if (horn === 'branch') {
    pts.push([headX - 0.06, headY + 0.1]); pts.push([headX - 0.1, headY + 0.22]); pts.push([headX - 0.04, headY + 0.18]);
    pts.push([headX - 0.02, headY + 0.28]); pts.push([headX + 0.03, headY + 0.2]); pts.push([headX + 0.05, headY + 0.1]);
  } else if (horn === 'small' || horn === 'ibex') {
    pts.push([headX - 0.03, headY + (horn === 'ibex' ? 0.18 : 0.09)]);
    pts.push([headX + 0.02, headY + (horn === 'ibex' ? 0.24 : 0.1)]);
    pts.push([headX + 0.04, headY + 0.04]);
  } else if (horn === 'ears') {
    pts.push([headX - 0.04, headY + 0.12]); pts.push([headX - 0.02, headY + 0.26]); pts.push([headX + 0.02, headY + 0.13]);
    pts.push([headX + 0.04, headY + 0.25]); pts.push([headX + 0.07, headY + 0.1]);
  }
  pts.push([muzzle - 0.02, headY + 0.04]);                              // forehead
  pts.push([muzzle + 0.02, headY - 0.05]);                              // nose
  pts.push([muzzle - 0.01, headY - 0.12]);                              // chin
  pts.push([headX + 0.02, headY - 0.2]);                                // jaw back into the neck
  pts.push([wl + 0.08, belly * 0.9]);                                   // throat to chest
  // the back line home, with a little tail flick
  pts.push([wl + 0.04, back]);
  pts.push([wl * 0.4, back + 0.08]);
  pts.push([-wl * 0.3, back + 0.07]);
  pts.push([-wl - 0.02, back]);
  if (tail) { pts.push([-wl - 0.08, back - 0.02]); pts.push([-wl - 0.06, back - 0.14]); pts.push([-wl - 0.01, back - 0.1]); }
  pts.push([-wl, belly + 0.05]);
  return pts;
}
// small bespoke silhouettes for the non-quadruped kinds
const SHAPES = {
  duck: [[-0.16, 0], [-0.16, 0.12], [-0.05, 0.16], [0.02, 0.3], [0.08, 0.36], [0.16, 0.4], [0.22, 0.36], [0.17, 0.3], [0.1, 0.24], [0.16, 0.2], [0.2, 0.12], [0.12, 0.04], [0.0, 0], [-0.16, 0]],
  dolphin: (() => { const p = []; for (let i = 0; i <= 12; i++) { const u = i / 12, x = -0.8 + u * 1.6, y = 0.28 + Math.sin(u * Math.PI) * 0.3 + (u > 0.35 && u < 0.55 ? 0.16 : 0); p.push([x, y]); } for (let i = 12; i >= 0; i--) { const u = i / 12, x = -0.8 + u * 1.6, y = 0.24 - Math.sin(u * Math.PI) * 0.12; p.push([x, y]); } return p; })(),
  seal: [[-0.6, 0.02], [-0.62, 0.18], [-0.4, 0.3], [0.1, 0.34], [0.35, 0.42], [0.5, 0.5], [0.58, 0.44], [0.5, 0.34], [0.3, 0.26], [0.5, 0.2], [0.55, 0.1], [0.3, 0.02], [-0.6, 0.02]],
  crab: [[-0.18, 0.04], [-0.2, 0.14], [-0.1, 0.2], [0.1, 0.2], [0.2, 0.14], [0.18, 0.04], [0.24, 0.02], [0.26, 0.12], [0.3, 0.16], [0.26, 0.18], [0.2, 0.1], [0.12, 0.02], [-0.12, 0.02], [-0.2, 0.1], [-0.26, 0.18], [-0.3, 0.16], [-0.26, 0.12], [-0.24, 0.02]],
  seabird: [[-0.5, 0.16], [-0.28, 0.22], [-0.08, 0.16], [0, 0.2], [0.08, 0.16], [0.28, 0.22], [0.5, 0.16], [0.3, 0.12], [0.1, 0.1], [0.06, 0.02], [-0.06, 0.02], [-0.1, 0.1], [-0.3, 0.12]],
  eagle: [[-0.7, 0.3], [-0.4, 0.36], [-0.12, 0.26], [0, 0.3], [0.12, 0.26], [0.4, 0.36], [0.7, 0.3], [0.42, 0.2], [0.14, 0.16], [0.1, 0.06], [-0.1, 0.06], [-0.14, 0.16], [-0.42, 0.2]],
  chicken: [[-0.12, 0], [-0.14, 0.14], [-0.06, 0.26], [0.0, 0.3], [0.02, 0.38], [0.06, 0.42], [0.1, 0.38], [0.12, 0.44], [0.16, 0.4], [0.13, 0.32], [0.16, 0.3], [0.13, 0.24], [0.1, 0.14], [0.06, 0], [-0.02, 0]],
  crow: [[-0.14, 0], [-0.16, 0.1], [-0.1, 0.2], [-0.04, 0.24], [0.02, 0.3], [0.06, 0.38], [0.1, 0.4], [0.16, 0.38], [0.11, 0.32], [0.08, 0.26], [0.14, 0.22], [0.12, 0.12], [0.06, 0.04], [0.02, 0], [-0.04, 0]],
};
function shapeFor(kind) {
  if (SHAPES[kind]) return SHAPES[kind];
  switch (kind) {
    case 'sheep': return quadShape({ wl: 0.34, belly: 0.34, back: 0.6, headX: 0.34, headY: 0.62, headW: 0.16, muzzle: 0.46, tail: false });
    case 'goat': return quadShape({ wl: 0.32, belly: 0.32, back: 0.6, headX: 0.36, headY: 0.68, headW: 0.16, muzzle: 0.48, horn: 'small' });
    case 'reindeer': return quadShape({ wl: 0.38, belly: 0.5, back: 0.85, headX: 0.42, headY: 1.05, headW: 0.18, muzzle: 0.56, horn: 'branch' });
    case 'horse': return quadShape({ wl: 0.42, belly: 0.55, back: 0.9, headX: 0.48, headY: 1.05, headW: 0.18, muzzle: 0.62 });
    case 'dog': return quadShape({ wl: 0.2, belly: 0.18, back: 0.3, headX: 0.22, headY: 0.38, headW: 0.1, muzzle: 0.32, horn: 'ears' });
    case 'rabbit': return quadShape({ wl: 0.14, belly: 0.14, back: 0.3, headX: 0.16, headY: 0.34, headW: 0.09, muzzle: 0.24, horn: 'ears', tail: false });
    case 'ibex': return quadShape({ wl: 0.32, belly: 0.36, back: 0.64, headX: 0.36, headY: 0.74, headW: 0.16, muzzle: 0.5, horn: 'ibex' });
    case 'fox': return quadShape({ wl: 0.26, belly: 0.2, back: 0.38, headX: 0.3, headY: 0.44, headW: 0.12, muzzle: 0.42, horn: 'ears' });
    default: return quadShape({});
  }
}

// ---- animal silhouettes: shape points (x right, y up, origin at the feet) ------------------------------------
const FAUNA = {
  sheep:   { w: 1.15, h: 0.85, body: '#ece4d2', dark: '#3c3630', horn: null },
  goat:    { w: 1.1,  h: 0.85, body: '#a88a64', dark: '#4c3f2e', horn: 'small' },
  reindeer:{ w: 1.4,  h: 1.45, body: '#8a7458', dark: '#4a3f30', horn: 'branch' },
  horse:   { w: 1.5,  h: 1.35, body: '#7a5a40', dark: '#3e322a', horn: null },
  dog:     { w: 0.7,  h: 0.5,  body: '#4a4038', dark: '#2e2824', horn: null },
  duck:    { w: 0.45, h: 0.35, body: '#e8e0cc', dark: '#8a6c3c', horn: null },
  rabbit:  { w: 0.5,  h: 0.55, body: '#b8a890', dark: '#5a4f42', horn: 'ears' },
  crow:    { w: 0.4,  h: 0.4,  body: '#2a2b30', dark: '#1a1b20', horn: null },
  dolphin: { w: 1.6, h: 0.7, body: '#5a7a8a', dark: '#2e4450', horn: null },
  seabird: { w: 1.0, h: 0.35, body: '#e8e4da', dark: '#6a7078', horn: null },
  seal:    { w: 1.2, h: 0.5, body: '#8a8478', dark: '#4a4438', horn: null },
  chicken: { w: 0.35, h: 0.45, body: '#e8dcc8', dark: '#8a4432', horn: null },
  ibex:    { w: 1.1, h: 0.95, body: '#9a8468', dark: '#4c4032', horn: 'ibex' },
  eagle:   { w: 1.4, h: 0.5, body: '#4a3a28', dark: '#241c12', horn: null },
  crab:    { w: 0.35, h: 0.22, body: '#c8704a', dark: '#6e3420', horn: null },
  fox:     { w: 0.9, h: 0.5, body: '#c4703a', dark: '#5a3418', horn: 'ears' },
};

function paintAnimal(P, kind) {
  const F = FAUNA[kind], { box } = P;
  P.gradient(P2.shade(F.body, 0.06), P2.shade(F.body, -0.14), 0.3); P.felt(0.5);
  const u = box.w;
  // head at the front (right), slightly raised; legs as two dark strokes; eye dot
  P.layer((q) => { q.beginPath(); q.ellipse(u * 0.38, box.h * 0.62, u * 0.16, box.h * 0.16, -0.15, 0, 7); q.fill(); }, P2.shade(F.body, -0.05), { lip: 0.4, shadow: 0.3 });
  P.layer((q) => {
    for (const lx of [-u * 0.28, -u * 0.1, u * 0.12, u * 0.28]) q.fillRect(lx - u * 0.035, 0, u * 0.07, box.h * 0.34);
  }, P2.shade(F.body, -0.3), { lip: 0.3, shadow: 0.2 });
  if (F.horn === 'branch') P.layer((q) => {
    q.lineWidth = u * 0.045; q.strokeStyle = P2.rgba('#d8ccb8', 0.9); q.lineCap = 'round';
    for (const s of [-1, 1]) {
      q.beginPath(); q.moveTo(u * 0.36, box.h * 0.74);
      q.lineTo(u * 0.28 + s * u * 0.1, box.h * 0.97); q.lineTo(u * 0.2 + s * u * 0.14, box.h * 0.88);
      q.moveTo(u * 0.28 + s * u * 0.1, box.h * 0.97); q.lineTo(u * 0.34 + s * u * 0.1, box.h * 0.9); q.stroke();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  if (F.horn === 'small') P.layer((q) => {
    q.beginPath(); q.moveTo(u * 0.33, box.h * 0.76); q.lineTo(u * 0.26, box.h * 0.95); q.lineTo(u * 0.3, box.h * 0.94); q.closePath(); q.fill();
  }, '#d8ccb8', { lip: 0.3, shadow: 0.2 });
  if (F.horn === 'ears') P.layer((q) => {
    for (const s of [0, 1]) { q.beginPath(); q.ellipse(u * (0.3 + s * 0.09), box.h * 0.92, u * 0.045, box.h * 0.2, s * 0.2 - 0.1, 0, 7); q.fill(); }
  }, P2.shade(F.body, -0.1), { lip: 0.3, shadow: 0.2 });
  // tail and eye
  P.layer((q) => { q.beginPath(); q.arc(-u * 0.4, box.h * 0.6, u * 0.06, 0, 7); q.fill(); }, P2.shade(F.body, 0.1), { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.arc(u * 0.42, box.h * 0.66, u * 0.028, 0, 7); q.fill(); }, '#1d1a16', { lip: 0.2, shadow: 0 });
  P.marks('rivet', { color: P2.shade(F.body, -0.2), alpha: 0.25, size: 0.02, density: 1 });
}

// makeFauna: instanced cross-card animals, one InstancedMesh per kind used. Herds wander looping mini-paths.
export function makeFauna(H) {
  const byKind = new Map();   // kind -> [{ x, z, y, yaw, scale, path, phase, graze }]
  function add(kind, cx, cz, { n = 6, radius = 10, speed = 0.45, y = 0, seed = 1, grazeRatio = 0.3 } = {}) {
    const rng = P2.rng(seed * 7919 + 13);
    if (!byKind.has(kind)) byKind.set(kind, []);
    const list = byKind.get(kind);
    for (let i = 0; i < n; i++) {
      const ax = cx + (rng() - 0.5) * radius, az = cz + (rng() - 0.5) * radius * 0.7;
      const graze = rng() < grazeRatio;
      const pts = [];
      const pn = 3 + Math.floor(rng() * 2);
      for (let k = 0; k < pn; k++) pts.push([ax + (rng() - 0.5) * radius * 0.9, az + (rng() - 0.5) * radius * 0.6]);
      list.push({
        x: ax, z: az, y, yaw: rng() * Math.PI * 2, scale: 0.85 + rng() * 0.3, graze,
        path: graze ? null : { pts, speed: speed * (0.8 + rng() * 0.5), pause: 1.5 + rng() * 4, seg: 0, u: rng(), dir: 1, wait: rng() * 3 },
        phase: rng(),
      });
    }
  }
  const meshes = [];
  function finish() {
    for (const [kind, items] of byKind) {
      if (!items.length) continue;
      const F = FAUNA[kind];
      const shapePts = shapeFor(kind);   // silhouette coordinates are already in the kind's w×h units
      const g1 = new THREE.ShapeGeometry(new THREE.Shape(shapePts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
      const g2 = g1.clone(); g2.rotateY(Math.PI / 2);
      for (const g of [g1, g2]) {
        const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
        for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
      }
      const geo = mergeGeomsLocal([g1, g2]);
      const printedMats = H.printed(
        [[-F.w / 2, 0], [F.w / 2, 0], [F.w / 2, F.h], [-F.w / 2, F.h]],
        (P) => paintAnimal(P, kind), { res: 1, cross: false });
      const mat = Array.isArray(printedMats) ? printedMats[0] : printedMats;
      mat.side = THREE.DoubleSide;
      const mesh = new THREE.InstancedMesh(geo, mat, items.length);
      mesh.castShadow = true; mesh.frustumCulled = false; mesh.name = 'fauna:' + kind;
      const tint = new THREE.Color();
      items.forEach((it, i) => {
        tint.setHSL(0, 0, 0.92 + (it.phase - 0.5) * 0.16);
        mesh.setColorAt(i, tint);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      H.scene.add(mesh);
      meshes.push({ kind, items, mesh });
    }
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function update(dt, t) {
    for (const { items, mesh } of meshes) {
      items.forEach((it, i) => {
        if (it.path) {
          const p = it.path;
          if (p.wait > 0) p.wait -= dt;
          else {
            const a = p.pts[p.seg], b = p.pts[(p.seg + p.dir + p.pts.length) % p.pts.length];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            p.u += (p.speed * dt) / len;
            if (p.u >= 1) {
              p.u = 0; p.seg = (p.seg + p.dir + p.pts.length) % p.pts.length;
              if (p.seg === 0 || p.seg === p.pts.length - 1) p.dir *= -1;
              p.wait = p.pause;
            }
            const a2 = p.pts[p.seg], b2 = p.pts[(p.seg + p.dir + p.pts.length) % p.pts.length];
            it.x = a2[0] + (b2[0] - a2[0]) * p.u; it.z = a2[1] + (b2[1] - a2[1]) * p.u;
            it.yaw = Math.atan2(b2[0] - a2[0], b2[1] - a2[1]) - Math.PI / 2;
          }
        }
        const grazeTilt = it.graze ? 0.22 + Math.sin(t * 0.9 + it.phase * 20) * 0.05 : 0;
        const bob = it.path && it.path.wait <= 0 ? Math.abs(Math.sin(t * 6 + it.phase * 20)) * 0.02 : 0;
        _p.set(it.x, it.y + bob, it.z);
        _e.set(grazeTilt, it.yaw, 0, 'YXZ');
        _q.setFromEuler(_e);
        _s.set(it.scale, it.scale, it.scale);
        _m.compose(_p, _q, _s);
        mesh.setMatrixAt(i, _m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { add, finish, update };
}

function mergeGeomsLocal(list) {
  // minimal 2-plane merge: positions, normals, uvs, index
  let idxOff = 0;
  const pos = [], norm = [], uv = [], idx = [];
  for (const g of list) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u.getX(i), u.getY(i));
    }
    for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + idxOff);
    idxOff += p.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

// ---- birds: instanced cross-card birds in formations. makeBirds(H) -> birds.flock(...), birds.finish(), birds.update(dt, t)
// formation 'v': a V skein following a big closed loop; 'cloud': individuals circling a centre (gulls);
// 'pairs': fast erratic zig-zags (swallows). Wingbeats are papery: the whole card rocks, no morphing.
export function makeBirds(H) {
  const flocks = [];
  function flock({ kind = 'seabird', n = 8, center = [0, 0], radius = 30, alt = [8, 12], speed = 6, seed = 1, formation = 'cloud', stretch = 1.6 } = {}) {
    const rng = P2.rng(seed * 7919 + 31);
    const birds = [];
    for (let i = 0; i < n; i++) birds.push({
      u: rng(), phase: rng(), flank: i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2),
      jx: (rng() - 0.5) * radius * 0.3, jz: (rng() - 0.5) * radius * 0.3, ja: (rng() - 0.5) * 2,
    });
    flocks.push({ kind, center, radius, alt, speed, formation, stretch, birds, seed });
  }
  const built = [];
  function finish() {
    const used = new Map();
    for (const f of flocks) { if (!used.has(f.kind)) used.set(f.kind, []); used.get(f.kind).push(f); }
    for (const [kind, fs] of used) {
      const F = FAUNA[kind];
      const shapePts = shapeFor(kind);
      const g1 = new THREE.ShapeGeometry(new THREE.Shape(shapePts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
      const g2 = g1.clone(); g2.rotateY(Math.PI / 2);
      for (const g of [g1, g2]) {
        const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
        if (!uv) continue;
        for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
      }
      const geo = mergeGeomsLocal([g1, g2]);
      const printedMats = H.printed(
        [[-F.w / 2, 0], [F.w / 2, 0], [F.w / 2, F.h], [-F.w / 2, F.h]],
        (P) => paintAnimal(P, kind), { res: 1, cross: false });
      const mat = Array.isArray(printedMats) ? printedMats[0] : printedMats;
      mat.side = THREE.DoubleSide;
      const total = fs.reduce((a, f) => a + f.birds.length, 0);
      const mesh = new THREE.InstancedMesh(geo, mat, total);
      mesh.castShadow = false; mesh.frustumCulled = false; mesh.name = 'birds:' + kind;
      H.scene.add(mesh);
      let off = 0;
      for (const f of fs) { built.push({ f, mesh, off }); off += f.birds.length; }
    }
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
  function update(dt, t) {
    for (const { f, mesh, off } of built) {
      const T = (2 * Math.PI * f.radius * f.stretch) / Math.max(0.1, f.speed);   // loop seconds approx
      f.birds.forEach((b, i) => {
        let x, y, z, yaw;
        if (f.formation === 'v') {
          const u = ((t / T) + b.u * 0.02) % 1, a = u * Math.PI * 2;
          // leader path: an ellipse around centre; followers trail in a V behind
          const back = b.flank === 0 ? 0 : Math.abs(b.flank) * 2.2, side = Math.sign(b.flank) * Math.abs(b.flank) * 1.8;
          const ua = a - back / (f.radius * f.stretch);
          x = f.center[0] + Math.cos(ua) * f.radius * f.stretch + Math.cos(ua + Math.PI / 2) * side;
          z = f.center[1] + Math.sin(ua) * f.radius + Math.sin(ua + Math.PI / 2) * side;
          yaw = Math.atan2(Math.cos(ua) * f.radius, -Math.sin(ua) * f.radius * f.stretch);
          y = f.alt[0] + (f.alt[1] - f.alt[0]) * (0.5 + 0.5 * Math.sin(t * 0.13 + b.phase * 7));
        } else if (f.formation === 'pairs') {
          const u = ((t * f.speed * 0.02) + b.u) % 1, a = u * Math.PI * 2;
          x = f.center[0] + Math.cos(a) * f.radius * 0.5 + Math.sin(t * 1.7 + b.phase * 9) * 3 + b.jx;
          z = f.center[1] + Math.sin(a * 1.3) * f.radius * 0.4 + b.jz;
          y = f.alt[0] + (f.alt[1] - f.alt[0]) * (0.5 + 0.5 * Math.sin(t * 0.9 + b.phase * 11)) + b.ja;
          yaw = a + Math.PI / 2 + Math.sin(t * 1.3 + b.phase * 5) * 0.6;
        } else {   // cloud
          const u = ((t * f.speed * 0.008) + b.u) % 1, a = u * Math.PI * 2;
          x = f.center[0] + Math.cos(a) * (f.radius * 0.5 + b.jx);
          z = f.center[1] + Math.sin(a) * (f.radius * 0.4 + b.jz);
          y = f.alt[0] + (f.alt[1] - f.alt[0]) * (0.5 + 0.5 * Math.sin(t * 0.4 + b.phase * 13)) + b.ja;
          yaw = Math.atan2(Math.cos(a), -Math.sin(a)) + Math.PI / 2;
        }
        const rock = Math.sin(t * 7 + b.phase * 21) * 0.35;   // papery wingbeat rock
        _p.set(x, y, z);
        _e.set(0, yaw, rock, 'YXZ');
        _q.setFromEuler(_e);
        _m.compose(_p, _q, _s);
        mesh.setMatrixAt(off + i, _m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { flock, finish, update };
}

// ---- carts: a hay cart or wain with two turning wheels. Plane prints on one group — place it with
// group.position / group.rotation, drive wheels[i].rotation.z in your own update (rolling) --------------
export function makeCart(H, { x = 0, z = 0, yaw = 0, hay = true, scale = 1 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = yaw; g.scale.setScalar(scale);
  const bedMat = H.printed(
    [[-1.1, 0], [1.1, 0], [1.1, 0.55], [-1.1, 0.55]],
    (P) => {
      P.gradient('#8a6a48', '#6a4f34', 0.4); P.felt(0.5);
      P.layer((q) => { for (let i = 0; i < 4; i++) q.fillRect(-1.0 + i * 0.55, 0.05, 0.06, 0.45); }, '#5a422c', { lip: 0.3, shadow: 0.2 });
      if (hay) P.layer((q) => { q.beginPath(); q.moveTo(-1.0, 0.55); q.quadraticCurveTo(0, 1.05, 1.0, 0.55); q.closePath(); q.fill(); }, '#d8bc72', { lip: 0.6, shadow: 0.5 });
    }, { res: 1, cross: true });
  const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), Array.isArray(bedMat) ? bedMat[0] : bedMat);
  shapeUVs(bedMesh.geometry);
  bedMesh.position.set(0, 0.9, 0); bedMesh.castShadow = true;
  g.add(bedMesh);
  // side rails: a second cross plane so the cart reads from the side
  const rail = bedMesh.clone(); rail.rotation.y = Math.PI / 2; rail.scale.set(0.5, 1, 1);
  g.add(rail);
  const wheels = [];
  for (const s of [-1, 1]) {
    const wMat = H.printed(
      [[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]],
      (P) => {
        P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
        P.layer((q) => { q.beginPath(); q.arc(0, 0, 0.3, 0, 7); q.fill(); }, '#7a5a3c', { lip: 0.5, shadow: 0.3 });
        P.layer((q) => {
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 4;
            q.save(); q.translate(0, 0); q.rotate(a); q.fillRect(-0.03, -0.28, 0.06, 0.56); q.restore();
          }
          q.beginPath(); q.arc(0, 0, 0.08, 0, 7); q.fill();
        }, '#4a3826', { lip: 0.3, shadow: 0.2 });
      }, { res: 1, cross: false });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), Array.isArray(wMat) ? wMat[0] : wMat);
    shapeUVs(wm.geometry, 0.68);
    wm.position.set(s * 0.7, 0.34, 0.12);
    wm.castShadow = true;
    g.add(wm);
    wheels.push(wm);
  }
  // the shaft the horse pulls by
  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.08),
    new THREE.MeshStandardMaterial({ color: '#5a422c', roughness: 1 })
  );
  shapeUVs(shaft.geometry);
  shaft.position.set(1.5, 0.55, 0); shaft.rotation.z = -0.25;
  g.add(shaft);
  H.scene.add(g);
  return { group: g, wheels, reset() {} };
}
function shapeUVs(geo, size = null) {
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
}

// ---- smokePlume: pale print cards rising, swelling and restarting in a loop. Each card is one mesh in a
// group you place anywhere; drive is internal — just call update(dt, t) ----------------------------------
export function smokePlume(H, x, y, z, { scale = 1, count = 4, period = 3.2, tint = '#e8e2d2' } = {}) {
  const mat = H.printed(
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]],
    (P) => {
      P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
      P.layer((q) => { q.beginPath(); q.ellipse(0, 0, 0.42, 0.34, 0, 0, 7); q.fill(); }, P2.rgba(tint, 0.75), { lip: 0.3, shadow: 0.05 });
      P.layer((q) => { q.beginPath(); q.ellipse(-0.1, 0.08, 0.22, 0.17, 0.4, 0, 7); q.fill(); }, P2.rgba('#f4efe2', 0.55), { lip: 0.2, shadow: 0 });
    }, { res: 1, cross: false });
  const m0 = Array.isArray(mat) ? mat[0] : mat;
  m0.side = THREE.DoubleSide; m0.transparent = true;
  const cards = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m0);
    shapeUVs(mesh.geometry);
    mesh.position.set(x, y, z);
    H.scene.add(mesh);
    cards.push({ mesh, ph: i / count });
  }
  return {
    update(dt, t) {
      for (const { mesh, ph } of cards) {
        const u = ((t / period) + ph) % 1;
        mesh.position.y = y + u * 2.4 * scale;
        mesh.position.x = x + Math.sin((u + ph) * 5) * 0.2 * scale;
        const s = scale * (0.5 + u * 1.1);
        mesh.scale.setScalar(s);
        mesh.rotation.z = u * 0.9 + ph;
        mesh.visible = u < 0.92;
      }
    },
    reset() {},
  };
}

// ---- flap: a small cloth or flag card waving in the wind ------------------------------------------------------
export function flap(pivotOrGroup, { amp = 0.18, speed = 2.4, phase = 0 } = {}) {
  return (dt, t) => {
    if (!pivotOrGroup) return;
    pivotOrGroup.rotation.y = Math.sin(t * speed + phase) * amp;
    pivotOrGroup.rotation.z = Math.sin(t * speed * 0.7 + phase * 2) * amp * 0.4;
  };
}

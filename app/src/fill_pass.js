// fill_pass.js — CENTRAL pack part K: the mountain pass road and the cloud monastery at (-8,-80). A small chapel
// with its bell tower and two annex buildings walled on the printed ridge, prayer flags flapping along the wall,
// four cairns stepping up the pass road, and two monk pilgrims walking the zigzag slowly. Stone cards ground the
// monastery into the printed mountain slope so it never reads as floating.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { flap } from './fill_shared.js';
import { ROADS_EXT } from './map.js';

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
function paintChapelWall(P) {   // whitewashed mountain stone: pale plaster over a stone foot, one deep arched window
  const { box } = P;
  P.gradient('#d8d0bc', '#a89f8a', 0.08); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#8d8570', 0.4); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + 0.6; y < box.y1 - 0.2; y += 0.6) { q.beginPath(); q.moveTo(box.x0 - 1, y); q.lineTo(box.x1 + 1, y); q.stroke(); }
  });
  P.layer((q) => {   // the arched window, warm-lit at altitude
    q.fillRect(box.x0 + box.w * 0.4, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.42);
  }, '#ffd9a0', { lip: 0.5, shadow: 0.5 });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.4, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.42); });
  P.marks('dab', { color: '#7a7260', alpha: 0.25, size: 0.06, density: 0.7 });
  P.innerShade('#3a352a', { alpha: 0.24, blurPx: 5 });
}
function paintAnnexWall(P) {
  const { box } = P;
  P.gradient('#c4bba6', '#9a917c', 0.1); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#847c68', 0.4); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + 0.6; y < box.y1 - 0.2; y += 0.6) { q.beginPath(); q.moveTo(box.x0 - 1, y); q.lineTo(box.x1 + 1, y); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 + box.h * 0.4, box.w * 0.16, box.h * 0.24); }, '#26323e', { lip: 0.3, shadow: 0.3 });
  P.innerShade('#3a352a', { alpha: 0.24, blurPx: 5 });
}
function paintBellTower(P) {   // the slim tower: pale stone, an open belfry arch with the bell silhouette
  const { box } = P;
  P.gradient('#cfc6ae', '#a29a84', 0.08); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#8d8570', 0.4); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + 0.55; y < box.y1 - 0.2; y += 0.55) { q.beginPath(); q.moveTo(box.x0 - 1, y); q.lineTo(box.x1 + 1, y); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.32, box.y0 + box.h * 0.62, box.w * 0.36, box.h * 0.26); }, '#2e2a24', { lip: 0.4, shadow: 0.4 });
  P.draw((q) => {   // the bell inside the arch
    q.fillStyle = '#c8a04e';
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.5 - box.w * 0.09, box.y0 + box.h * 0.82);
    q.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.62, box.x0 + box.w * 0.5 + box.w * 0.09, box.y0 + box.h * 0.82);
    q.closePath(); q.fill();
  });
  P.innerShade('#2e2a20', { alpha: 0.26, blurPx: 5 });
}
function paintSlateRoof(P) {   // dark slate against the snow print — the silhouette read
  const { box } = P;
  P.gradient('#4e5860', '#323a42', 0.25); P.felt(0.5);
  P.marks('hatch', { color: '#232a30', alpha: 0.4, size: 0.09, angle: 0.4, width: 1.0, density: 1.0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.12); }, '#e8e4d8', { lip: 0.4, shadow: 0.3, rim: 0, alpha: 0.5 });
  P.innerShade('#181e24', { alpha: 0.28, blurPx: 5 });
}
function paintStoneWall(P) {
  const { box } = P;
  P.gradient('#98948a', '#767268', 0.2); P.felt(0.55);
  P.marks('brick', { color: '#565248', alpha: 0.45, size: 0.09, width: 1.1, density: 1.1 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.14); }, '#e8e4d8', { lip: 0.3, shadow: 0.2, rim: 0, alpha: 0.55 });
  P.innerShade('#34322c', { alpha: 0.26, blurPx: 4 });
}
function paintRock(P) {   // the grounding boulders: grey granite with snow on the shoulders
  const { box } = P;
  P.gradient('#8d8a84', '#625e58', 0.25); P.felt(0.55);
  P.marks('dab', { color: '#4c4a44', alpha: 0.35, size: 0.06, density: 0.8 });
  P.layer((q) => {
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.1, box.y0 + box.h * 0.28);
    q.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 - box.h * 0.06, box.x0 + box.w * 0.9, box.y0 + box.h * 0.3);
    q.lineTo(box.x0 + box.w * 0.8, box.y0 + box.h * 0.45);
    q.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.2, box.x0 + box.w * 0.18, box.y0 + box.h * 0.46);
    q.closePath(); q.fill();
  }, '#e8e8e2', { lip: 0.3, shadow: 0.2, rim: 0, alpha: 0.85 });
  P.innerShade('#2e2c28', { alpha: 0.28, blurPx: 4 });
}
function paintCairn(P) {   // the waymark cairns: stacked flat stones, snow cap
  const { box } = P;
  P.gradient('#8a867c', '#66625a', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = P2.rgba('#55524a', 0.8);
    for (const [fy, fw] of [[0.75, 0.8], [0.5, 0.6], [0.28, 0.42]]) {
      q.fillRect(box.x0 + box.w * (0.5 - fw / 2), box.y0 + box.h * fy, box.w * fw, box.h * 0.16);
    }
    q.fillStyle = '#e8e8e2';
    q.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.14, box.w * 0.28, box.h * 0.1);
  });
  P.innerShade('#2e2c28', { alpha: 0.28, blurPx: 4 });
}
const paintPrayerFlag = (c) => (P) => {
  P.gradient(c, P2.shade(c, -0.2), 0.15); P.felt(0.5);
  P.marks('dab', { color: P2.shade(c, -0.3), alpha: 0.3, size: 0.05, density: 0.6 });
  P.innerShade('#2a2418', { alpha: 0.16, blurPx: 3 });
};

// =================================================================================================================
export function buildPassZone(H, rect, folk, ctx) {
  const rng = P2.rng(8800);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const scene = H.scene;
  let pieces = 0;
  const flappers = [];

  // ---- the cloud monastery at (-8,-80): chapel + bell tower, two annexes, a stone wall ring, prayer flags -------------
  const MON = { x: -8, z: -80 };
  {
    // the chapel: tall narrow nave, bell tower rising from its front corner
    const g = new THREE.Group();
    const nave = boxShared({
      w: 3.2, d: 2.4, wallH: 2.2, roofH: 1.3, paper: H.paper, seed: seed(),
      paints: { front: paintChapelWall, gable: paintChapelWall, roof: paintSlateRoof },
      print: { ...H.cardOpts(MON.x, MON.z), pxPerUnit: 26 }, cacheKey: 'pnave',
    });
    g.add(nave);
    const tower = boxShared({
      w: 1.2, d: 1.1, wallH: 3.4, roofH: 0.9, paper: H.paper, seed: seed(),
      paints: { front: paintBellTower, gable: paintBellTower, roof: paintSlateRoof },
      print: { ...H.cardOpts(MON.x, MON.z), pxPerUnit: 26 }, cacheKey: 'pbell',
    });
    tower.position.set(-2.1, 0, 0.4);
    g.add(tower);
    H.popup(null, null, { node: g, x: MON.x, z: MON.z, yaw: 0.35, height: 4.3, level: true });
    H.glowing(g);
    pieces += 2;
    // the two annexes: low cells leaning on the chapel's sides
    for (const [ax, az, ayaw] of [[MON.x + 3.4, MON.z + 0.8, 0.5], [MON.x - 0.6, MON.z + 3.0, 0.2]]) {
      const an = boxShared({
        w: 2.2, d: 1.8, wallH: 1.5, roofH: 0.85, paper: H.paper, seed: seed(),
        paints: { front: paintAnnexWall, gable: paintAnnexWall, roof: paintSlateRoof },
        print: { ...H.cardOpts(ax, az), pxPerUnit: 24 }, cacheKey: 'pannex',
      });
      H.popup(null, null, { node: an, x: ax, z: az, yaw: ayaw, height: 2.35, level: true });
      pieces++;
    }
  }
  // the stone wall ring: a broken rectangle round the monastery close, gate gap on the downhill side
  const WALL_PTS = [[-1.0, 0], [1.0, 0], [1.0, 0.62], [-1.0, 0.62]];
  const WALL_MATS = H.printed(WALL_PTS, paintStoneWall, { res: 0.6 });
  {
    const x0 = MON.x - 4.6, x1 = MON.x + 5.2, z0 = MON.z - 3.2, z1 = MON.z + 5.0;
    const wallItems = [];
    const line = (ax, az, bx, bz, gapU = null) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.0);
      const yawL = Math.atan2(bx - ax, bz - az) - PI / 2;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        if (gapU !== null && Math.abs(u - gapU) < 0.14) continue;
        wallItems.push({ x: ax + (bx - ax) * u, z: az + (bz - az) * u, yaw: yawL });
        pieces++;
      }
    };
    line(x0, z0, x1, z0);
    line(x0, z1, x1, z1, 0.35);   // the gate, downhill toward the pass road
    line(x0, z0, x0, z1);
    line(x1, z0, x1, z1);
    if (wallItems.length) batchFlats(WALL_PTS, WALL_MATS, wallItems, H);
  }
  // prayer flags: a string of small bright cloth cards along the chapel wall, flapping
  {
    const colors = ['#3c5a9a', '#e8e2d2', '#a83c2e', '#3c7a4e', '#c8a03c'];
    const poleGeos = [];
    const FLAG_PTS = [[-0.19, -0.26], [0.19, -0.26], [0.19, 0.26], [-0.19, 0.26]];
    const FLAG_MATS = colors.map((c) => H.printed(FLAG_PTS, paintPrayerFlag(c), { res: 0.8, cross: true }));
    for (let i = 0; i < 8; i++) {
      const u = i / 7;
      const fx = MON.x - 3.8 + u * 7.6, fz = MON.z + 4.6;
      const pv = new THREE.Group();
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.52), Array.isArray(FLAG_MATS[i % 5]) ? FLAG_MATS[i % 5][0] : FLAG_MATS[i % 5]);
      { const pos = fm.geometry.getAttribute('position'), uv = fm.geometry.getAttribute('uv');
        for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k), pos.getY(k)); }
      fm.material.side = THREE.DoubleSide;
      fm.position.y = -0.26;
      pv.add(fm);
      const poleH = 1.6 + Math.sin(u * PI) * 0.5;
      // poles merge into one shared mesh; the flapping cloth pivots rise on plain popup hinges
      poleGeos.push((() => {
        const p = new THREE.PlaneGeometry(0.05, poleH);
        p.applyMatrix4(new THREE.Matrix4().makeRotationY(0.3).setPosition(fx, poleH / 2 - 0.2, fz));
        return p;
      })());
      const g = new THREE.Group();
      g.add(pv);
      pv.position.set(0.2, poleH - 0.15, 0);
      flappers.push(flap(pv, { amp: 0.55, speed: 2.8 + rng() * 1.2, phase: rng() * 6 }));
      H.popup(null, null, { node: g, x: fx, z: fz, yaw: 0.3, height: poleH, level: true });
      pieces++;
    }
    if (poleGeos.length) {
      const poles = new THREE.Mesh(mergeGeoms(poleGeos), new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 1 }));
      poles.castShadow = false;
      poles.frustumCulled = false;
      scene.add(poles);
    }
  }
  // the grounding rocks: big granite cards tucked under the monastery base so it sits INTO the printed slope
  {
    const ROCK_PTS = P2.shape.mound(P2.rng(66), { w: 2.6, h: 1.5, lobes: 5 });
    const ROCK_MATS = H.printed(ROCK_PTS, paintRock, { res: 0.7, cross: true });
    const rockItems = [];
    for (const [rx, rz, rsc, ryaw] of [[MON.x - 4, MON.z - 2.4, 1.1, 0.4], [MON.x + 4.2, MON.z - 1.8, 0.9, -0.5], [MON.x - 1, MON.z - 3.4, 1.25, 0.1], [MON.x + 2.5, MON.z + 5.2, 0.8, 0.9]]) {
      rockItems.push({ x: rx, z: rz, yaw: ryaw, scale: rsc, angle: 85 + rng() * 15 });
      pieces++;
    }
    if (rockItems.length) batchCrosses(ROCK_PTS, ROCK_MATS, rockItems, H);
  }

  // ---- the pass road: four cairns stepping up ROADS_EXT[2], pilgrims walking --------------------------------------------
  const road = ROADS_EXT[2];
  const CAIRN_PTS = P2.shape.mound(P2.rng(77), { w: 0.9, h: 1.0, lobes: 3 });
  const CAIRN_MATS = H.printed(CAIRN_PTS, paintCairn, { res: 0.8, cross: true });
  const cairnItems = [];
  for (const ri of [1, 2, 3, 4]) {
    const [cx2, cz2] = road[ri];
    const side = ri % 2 ? 1.6 : -1.6;
    cairnItems.push({ x: cx2 + side, z: cz2 + 0.4, yaw: rng() * PI, angle: 85 });
    pieces++;
  }
  if (cairnItems.length) batchCrosses(CAIRN_PTS, CAIRN_MATS, cairnItems, H);
  // two monk pilgrims on the pass road: slow, long pauses (the climb)
  const jittered = road.map(([x, z]) => [x + (rng() - 0.5) * 0.5, z + (rng() - 0.5) * 0.5]);
  folk.add(0, 0, { kind: 'monk', path: { pts: jittered, speed: 0.55, pause: 3.2 } });
  const half = jittered.slice(1, 5);
  folk.add(0, 0, { kind: 'monk', path: { pts: half, speed: 0.45, pause: 4.2 } });

  function update(dt, t) {
    for (const f of flappers) f(dt, t);
  }

  H.spots.monastery = [[MON.x, 2.5, MON.z], [MON.x, 1, MON.z]];

  return {
    update,
    reset() {},
    stats: { pieces, flags: 8, folk: 2 },
  };
}

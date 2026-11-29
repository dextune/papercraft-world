// zone_storm.js — the lighthouse storm of the wide world (SE storm water): the striped lighthouse on its rock
// skerry with a glowing lamp room and a rotating beam card, the wrecked brig heeled on nearby rocks with torn
// sails and a broken mast, the small rescue boat mid-crossing with rowing folk and a rope line to the wreck,
// rain streak sheets, whitecap foam cards, and periodic quiet lightning glow moments. Idioms copied from
// chapters/07_storm/storm.js, re-tabled ambient.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeBirds } from './fill_shared.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const FLAT = -Math.PI / 2 + 0.01;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rng = P2.rng(7300);

// palette (07_storm)
const C = {
  sea: '#35617a', seaDeep: '#274b5e', seaLight: '#4f8296', foam: '#eee9db', foamDim: '#cfcfc2',
  rock: '#6e7068', rockDark: '#4d5049', ink: '#20222a',
  cream: '#efe6d2', red: '#b04a38', orange: '#e2703a',
  sail: '#e6ddc8', sailTorn: '#d4c9b2', hull: '#5d6470', hullDark: '#3e434c', boat: '#c9662e', boatCream: '#efe2c8',
};

// ---- shared-print builders (07_storm verbatim mechanics) -----------------------------------------------------------
const CACHE = new Map();
function cardM(pts, key, opts) {
  if (!CACHE.has(key)) CACHE.set(key, makeCard(pts, opts).material);
  return makeCard(pts, { ...opts, materials: CACHE.get(key) });
}
function prismShared(footprint, opts) {
  const { h = 3, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, print = {}, cacheKey = 'p', back = 'kraft' } = opts;
  const [p0, p1] = footprint, ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), ca = Math.cos(-ang), sa = Math.sin(-ang);
  let fp = footprint.map(([x, z]) => [(x - p0[0]) * ca - (z - p0[1]) * sa, (x - p0[0]) * sa + (z - p0[1]) * ca]);
  const L0 = fp[1][0];
  fp = fp.map(([x, z]) => [x - L0 / 2, z]);
  if (fp.reduce((s2, [, z]) => s2 + z, 0) > 0) fp = fp.map(([x, z]) => [x, -z]);
  const n = fp.length, base = { paper, thickness, edgeWidth, back, pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const pick = (v, i) => (Array.isArray(v) ? v[i % v.length] : v);
  const len = (i) => Math.hypot(fp[(i + 1) % n][0] - fp[i][0], fp[(i + 1) % n][1] - fp[i][1]);
  const head = (i) => Math.atan2(-(fp[(i + 1) % n][1] - fp[i][1]), fp[(i + 1) % n][0] - fp[i][0]);
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const g = new THREE.Group(), body = new THREE.Group(), joints = [];
  g.add(body);
  let per = 0; for (let i = 0; i < n; i++) per += len(i);
  let fold = n - 2; for (let i = 0, acc = 0; i < n - 1; i++) { acc += len(i); if (acc >= per / 2 - 1e-6) { fold = i; break; } }
  let cx = 0, cz = 0; for (const [x, z] of fp) { cx += x / n; cz += z / n; }
  let frame = body;
  for (let i = 0; i < n; i++) {
    const Li = len(i);
    const wallPts = P2.shape.rect(Li, h).map(([x, y]) => [x + Li / 2, y]);
    const wall = cardM(wallPts, `${cacheKey}:wall${i}`, { ...base, seed: seed + i * 7, paint: pick(paints.wall, i),
      folds: (x0, y0, x1, y1) => (Math.abs(y0) < 1e-6 && Math.abs(y1) < 1e-6) || (Math.abs(x0 - x1) < 1e-6 && (Math.abs(x0) < 1e-6 || Math.abs(x0 - Li) < 1e-6)) });
    const holder = new THREE.Group();
    if (i === 0) holder.position.x = -Li / 2;
    holder.add(wall); frame.add(holder);
    if (i < n - 1) {
      const j = new THREE.Group(); j.position.x = Li; holder.add(j);
      joints.push([j, wrapA(head(i + 1) - head(i)), i === fold ? Math.PI : 0]); frame = j;
    }
  }
  const lid = new THREE.Group(); lid.position.set(0, h, thickness * 0.6);
  const pts = fp.map(([x, z]) => [x, -z]);
  lid.add(cardM(pts, `${cacheKey}:lid`, { ...base, seed: seed + 97, paint: pick(paints.roof, 0), folds: ['bottom'] }));
  const top = new THREE.Group(); top.rotation.x = Math.PI / 2; top.position.set(cx, -cz, thickness * 0.6);
  lid.add(top); g.userData.top = top;
  body.add(lid);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.userData.follow = (p) => {
    const e = sm(0.15, 0.75, p), e2 = sm(0.55, 0.95, p);
    for (const [j, d, f] of joints) { j.rotation.y = f + (d - f) * e; if (f) j.position.z = -thickness * 1.3 * (1 - e); }
    lid.rotation.x = -(Math.PI / 2) * e2;
  };
  g.userData.follow(1);
  g.userData.centroid = [cx, cz];
  return g;
}
function boxShared(opts) {
  const { w = 4, d = 3, wallH = 3, roofH = 1.8, overhang = 0.2, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, print = {}, cacheKey = 'b', back = 'kraft' } = opts;
  const g = new THREE.Group();
  const base = { paper, thickness, edgeWidth, back, pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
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
    right.rotation.y = Math.PI - (Math.PI / 2) * k1;
    left.rotation.y = -Math.PI + (Math.PI / 2) * k1;
    roofF.rotation.x = -(Math.PI / 2 - phi) * k2;
    roofB.rotation.x = -2 * phi * k2;
    ridge.rotation.x = -roofF.rotation.x;
  };
  g.userData.follow(1);
  return g;
}
const MAST_MATS = new Map();
function mastShared(pts, key, opts) {
  const hit = MAST_MATS.get(key);
  const grp = hit ? crossCard(pts, { ...opts, materials: hit }) : crossCard(pts, opts);
  if (!hit) MAST_MATS.set(key, grp.children[0].material);
  return grp;
}

// ---- paints --------------------------------------------------------------------------------------------------------
const rockPaint = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.rock, 0.1), P2.shade(C.rockDark, 0.1), 0.2); P.felt(0.5);
  P.marks('dab', { color: P2.shade(C.rock, -0.25), alpha: 0.4, size: 0.12, density: 1.0 });
  P.marks('tick', { color: P2.shade(C.rock, 0.3), alpha: 0.35, size: 0.1, angle: 1.2, density: 0.8 });
  P.innerShade(P2.shade(C.ink, 0), { alpha: 0.3, blurPx: 5 });
};
const wavePaintS = (P) => {
  const { box } = P;
  P.gradient(P2.mix(C.seaLight, C.sea, 0.5), P2.shade(C.foam, 0.1), 0.12); P.felt(0.55);
  P.layer((q) => { q.beginPath(); q.moveTo(box.x0 - 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 - box.h * 0.34); for (let i = 8; i >= 0; i--) q.lineTo(box.x0 + box.w * (i / 8), box.y1 - box.h * (0.34 + 0.12 * Math.sin(i * 2.1) + 0.05 * Math.sin(i * 4.7))); q.closePath(); q.fill(); }, C.foam, { lip: 0.8, shadow: 0.7, rim: 0.3 });
  P.marks('dab', { color: C.foam, alpha: 0.5, size: 0.1, density: 1.3, region: { x0: box.x0, x1: box.x1, y0: box.y1 - box.h * 0.6, y1: box.y1 } });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.16); }, P2.mix(C.sea, C.seaDeep, 0.55), { lip: 0, shadow: 0, rim: 0 });
  P.innerShade(P2.shade(C.ink, 0.1), { alpha: 0.24, blurPx: 6 });
};

// ====================================================================================================================
export function buildStormZone(H, zone, folk, ctx) {
  const LX = 106, LZ = 55;      // the lighthouse skerry
  const WX = 92, WZ = 47;       // the wreck
  const zoneC = { x0: zone.cx - zone.w / 2 + 7, x1: zone.cx + zone.w / 2 - 7, z0: zone.cz - zone.h / 2 + 7, z1: zone.cz + zone.h / 2 - 7 };

  // ---- the rock skerry: stacked mound cards carrying the tower -----------------------------------------------------
  const ROCK_PTS = P2.roughen(P2.shape.mound(P2.rng(41), { w: 7, h: 2.6, lobes: 4 }), P2.rng(41), { amp: 0.05 });
  const ROCK_MATS = H.printed(ROCK_PTS, rockPaint, { res: 1, cross: true });
  const rockCard = (x, y, z, yaw, scale, order) => {
    const card = makeCard(ROCK_PTS, { materials: ROCK_MATS, thickness: 0.12 });
    card.scale.setScalar(scale);
    const h = hinge(card, { at: new THREE.Vector3(x, y, z), yaw, open: 1, size: 0.5 });
    h.order = order; h.jit = 0; h.swayAmp = 0; h.x = x; h.z = z; h.id = H.hinges.length; H.hinges.push(h);
    H.scene.add(h.group);
    return h;
  };
  for (let i = 0; i < 3; i++) {
    rockCard(LX + (rng() - 0.5) * 2.6, i * 0.6, LZ + (rng() - 0.5) * 2.2, (rng() - 0.5) * 0.9, 1.2 - i * 0.26, 1);
  }
  // skirt rocks around the skerry and the wreck reef
  const skirt = [[LX - 5, LZ - 4], [LX + 5, LZ - 3], [LX + 6, LZ + 3], [LX - 4, LZ + 4], [LX - 7, LZ + 1], [WX - 4, WZ - 2], [WX + 5, WZ + 2], [WX + 2, WZ - 4], [WX - 6, WZ + 3]];
  skirt.forEach(([sx, sz]) => rockCard(sx, 0, sz, (rng() - 0.5) * 1.4, 0.55 + rng() * 0.5, 1));

  // ---- the lighthouse: striped tower box, glowing lamp room, rotating beam card ------------------------------------
  const paintTowerWall = (P) => {
    const { box } = P;
    P.gradient(C.cream, P2.shade(C.cream, -0.25), 0.2); P.felt(0.5);
    for (let i = 0; i < 3; i++) {
      const y0 = box.y0 + box.h * (0.18 + i * 0.3);
      P.layer((q) => { q.fillRect(box.x0 - 1, y0, box.w + 2, box.h * 0.13); }, C.red, { lip: 0.5, shadow: 0.5 });
    }
    P.marks('hatch', { color: P2.shade(C.cream, -0.4), alpha: 0.25, size: 0.07, density: 1.2 });
    P.innerShade(P2.shade(C.ink, 0), { alpha: 0.25, blurPx: 5 });
  };
  const paintTowerRoof = (P) => {
    P.gradient('#38323c', '#241f28', 0.2); P.felt(0.5);
    P.marks('rivet', { color: '#4a4450', alpha: 0.4, size: 0.04, density: 1.4 });
  };
  const tower = boxShared({
    w: 1.7, d: 1.7, wallH: 5.2, roofH: 0.9, paper: H.paper, cacheKey: 'tower',
    paints: { front: paintTowerWall, gable: paintTowerWall, roof: paintTowerRoof },
    print: { ...H.cardOpts(LX, LZ), pxPerUnit: 42, effects: 1 },
  });
  tower.userData.follow(1);
  const th = hinge(tower, { at: new THREE.Vector3(LX, 1.55, LZ), yaw: 0.3, open: 1, size: 0.6 });
  th.order = 2; th.jit = 0; th.swayAmp = 0; th.x = LX; th.z = LZ; th.id = H.hinges.length; H.hinges.push(th);
  H.scene.add(th.group);
  // the lamp room: a small glowing pane band just under the cap
  const lampPts = P2.shape.rect(1.3, 0.5).map(([x, y]) => [x + 0.65, y]);
  const lampCard = makeCard(lampPts, {
    paint: (P) => {
      const { box } = P;
      P.gradient('#fff1c8', '#ffd9a0', 0.2); P.felt(0.4);
      P.draw((q) => { q.strokeStyle = 'rgba(60,50,40,0.7)'; q.lineWidth = 1.2 * P.px; for (let i = 1; i < 4; i++) { q.beginPath(); q.moveTo(box.x0 + box.w * i / 4, box.y0); q.lineTo(box.x0 + box.w * i / 4, box.y1); q.stroke(); } });
      P.glow((q) => { q.fillRect(box.x0, box.y0, box.w, box.h); });
    },
    paper: H.paper, seed: 731, thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 48, effects: 1, back: 'mirror', folds: [],
  });
  const lampGrp = new THREE.Group();
  lampGrp.position.y = 5.62;
  lampGrp.add(lampCard);
  const lampCross = lampCard.clone();
  lampCross.rotation.y = Math.PI / 2;
  lampGrp.add(lampCross);
  tower.add(lampGrp);
  H.glowing(lampGrp);
  // the beam: two translucent fans sweeping the night, additive like the chapter
  const beamG = new THREE.Group(); beamG.position.set(0, 5.62, 0); tower.add(beamG);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffedc8', transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(20, 1.1); shape.lineTo(20, -1.1); shape.closePath();
    const fan = new THREE.Mesh(new THREE.ShapeGeometry(shape), beamMat);
    fan.rotation.x = -Math.PI / 2; if (s < 0) fan.rotation.y = Math.PI;
    beamG.add(fan);
  }
  H.lamp(LX, 7.3, LZ, 1.4, 22);

  // ---- the wrecked brig: heeled on the reef, torn sails, the aft mast snapped --------------------------------------
  const paintHullW = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.hull, 0.12), C.hullDark, 0.25); P.felt(0.5);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.5, box.w + 2, box.h * 0.12); }, P2.shade(C.cream, -0.25), { lip: 0.4, shadow: 0.5 });
    P.marks('rivet', { color: P2.shade(C.hull, 0.35), alpha: 0.45, size: 0.04, density: 1.5 });
    P.innerShade(P2.shade(C.ink, 0), { alpha: 0.3, blurPx: 5 });
  };
  const paintDeckW = (P) => {
    const { box } = P;
    P.gradient(P2.shade('#b3aa9c', 0.1), P2.shade('#8a8274', -0.08), 0.3); P.felt(0.45);
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.shade('#4c4740', -0.1), 0.7); q.lineWidth = 2.2;
      for (let i = 1; i < 8; i++) { const y = box.y0 + box.h * i / 8; q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
    });
  };
  const len = 8.4, wid = 2.5;
  const c = len / 2 - 0.35;
  const fpW = [[-c, 0], [c, 0], [len / 2 + 0.35, -wid / 2], [c, -wid], [-c, -wid]];
  const hullW = prismShared(fpW, {
    h: 2.1, paper: H.paper, seed: 770, thickness: 0.09, edgeWidth: 0.07, cacheKey: 'wreck', back: 'mirror',
    paints: { wall: paintHullW, roof: paintDeckW }, print: { ...H.cardOpts(WX, WZ), pxPerUnit: 36, effects: 1 },
  });
  hullW.userData.follow(1);
  const [cxc, czc] = hullW.userData.centroid;
  const deckW = (dx, dz) => [dx - cxc, dz - czc];
  const topW = hullW.userData.top;
  // torn sails + masts: the fore mast standing ragged, the aft mast snapped low
  const paintSailW = (P) => {
    const { box } = P;
    P.gradient(C.sail, C.sailTorn, 0.3); P.felt(0.5);
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.shade(C.sailTorn, -0.35), 0.5); q.lineWidth = 1.1;
      for (let i = 1; i < 4; i++) { const y = box.y0 + box.h * i / 4; q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
    });
    P.innerShade(P2.shade(C.ink, 0), { alpha: 0.18, blurPx: 4 });
  };
  const paintMastW = (P) => {
    P.gradient('#5e5245', '#42392f', 0.3); P.felt(0.4);
    P.marks('hatch', { color: '#2a241e', alpha: 0.3, size: 0.06, density: 1 });
  };
  const sailPts = (() => {
    const w = 4.0, h = 2.4, pts = [[-w / 2, 0]];
    for (let i = 0; i <= 8; i++) pts.push([-w / 2 + (i / 8) * w, 0.24 * Math.abs(Math.sin(i * 1.9 + 0.6)) + 0.02]);
    pts.push([w / 2 - 0.08, h], [-w / 2 + 0.1, h * 0.97]);
    return pts;
  })();
  const SAILW_MATS = H.printed(sailPts, paintSailW, { res: 1, cross: true });
  const mastsW = [];
  for (const [mx, tall, snapped] of [[-1.9, 4.4, false], [2.0, 1.7, true]]) {
    const mastPts = P2.shape.rect(0.14, tall).map(([mx2, my]) => [mx2 + 0.07, my]);
    const mastGrp = mastShared(mastPts, `wreckmast${snapped ? 'S' : 'T'}`, { paper: H.paper, thickness: 0.07, edgeWidth: 0.06, paint: paintMastW, angle: 90, pxPerUnit: 36, effects: 1 });
    const [ddx, ddz] = deckW(mx, -wid / 2);
    const mh = hinge(mastGrp, { at: new THREE.Vector3(ddx, 0.01, ddz), yaw: 0, open: 1, rest: snapped ? -0.35 : 0 });
    topW.add(mh.group);
    if (!snapped) {
      const sailCard = makeCard(sailPts, { materials: SAILW_MATS, thickness: 0.06, paper: H.paper });
      sailCard.rotation.y = Math.PI / 2 - 0.2;
      sailCard.position.set(0, tall * 0.26, 0.12);
      mh.pivot.add(sailCard);
      const top2 = makeCard(sailPts, { materials: SAILW_MATS, thickness: 0.06, paper: H.paper });
      top2.rotation.y = Math.PI / 2 - 0.2;
      top2.scale.setScalar(0.62);
      top2.position.set(0, tall * 0.64, 0.12);
      mh.pivot.add(top2);
    } else {
      // the snapped stump leans; a rag of sail hangs off it
      mh.pivot.rotation.z = 0.5;
      const rag = makeCard(sailPts.map(([x, y]) => [x * 0.45, y * 0.4]), { materials: SAILW_MATS, thickness: 0.06, paper: H.paper });
      rag.rotation.y = Math.PI / 2 - 0.2;
      rag.position.set(0, tall * 0.35, 0.1);
      rag.rotation.x = 0.5;
      mh.pivot.add(rag);
    }
    mastsW.push(mh);
  }
  const hhW = hinge(hullW, { at: new THREE.Vector3(WX, 0, WZ), yaw: 0.45, open: 1, size: 0.6 });
  hhW.order = 2; hhW.jit = 0; hhW.swayAmp = 0; hhW.x = WX; hhW.z = WZ; hhW.id = H.hinges.length; H.hinges.push(hhW);
  H.scene.add(hhW.group);
  hhW.pivot.rotation.z = 16 * DEG;   // heeled on the rocks — hinge.update writes rotation.x only
  // two sailors stranded on the wreck and one on the skerry rock
  folk.add(WX - 1.5, WZ + 0.5, { y: 2.0, yaw: 0.9, kind: 'sailor' });
  folk.add(WX + 1.6, WZ + 1.2, { y: 2.0, yaw: -0.6, kind: 'sailor' });
  folk.add(LX - 2.8, LZ - 1.5, { y: 0.9, yaw: 2.2, kind: 'sailor' });

  // ---- the rescue boat: mid-crossing between rock and wreck, rowers aboard, a rope line aft -------------------------
  const paintHullB = (P) => {
    const { box } = P;
    P.gradient(C.boat, P2.shade(C.boat, -0.4), 0.2); P.felt(0.5);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.62, box.w + 2, box.h * 0.14); }, C.boatCream, { lip: 0.5, shadow: 0.5 });
    P.innerShade(P2.shade(C.ink, 0), { alpha: 0.28, blurPx: 5 });
  };
  const paintDeckB = (P) => {
    P.gradient(P2.shade(C.boatCream, -0.1), P2.shade(C.boatCream, -0.4), 0.3); P.felt(0.4);
    P.marks('hatch', { color: P2.shade(C.boatCream, -0.5), alpha: 0.3, size: 0.08, density: 1.2 });
  };
  const blen = 4.2, bwid = 1.5;
  const bc = blen / 2 - 0.15;
  const fpB = [[-bc, 0], [bc, 0], [blen / 2 + 0.15, -bwid / 2], [bc, -bwid], [-bc, -bwid]];
  const hullB = prismShared(fpB, {
    h: 0.95, paper: H.paper, seed: 771, thickness: 0.08, edgeWidth: 0.06, cacheKey: 'boat', back: 'mirror',
    paints: { wall: paintHullB, roof: paintDeckB }, print: { ...H.cardOpts(99, 51), pxPerUnit: 40, effects: 1 },
  });
  hullB.userData.follow(1);
  const hhB = hinge(hullB, { at: new THREE.Vector3(99, 0.1, 51), yaw: 0, open: 1, size: 0.5 });
  hhB.order = 3; hhB.jit = 0; hhB.swayAmp = 0; hhB.x = 99; hhB.z = 51; hhB.id = H.hinges.length; H.hinges.push(hhB);
  H.scene.add(hhB.group);
  // the crossing: the boat rows a slow out-and-back line between the skerry and the wreck
  const boatA = [LX - 4.5, LZ - 3.5], boatB = [WX + 4.5, WZ + 3.2];
  const rowers = [];
  for (let k = 0; k < 3; k++) {
    const it = folk.add(boatA[0], boatA[1], { y: 0.98, kind: 'sailor' });
    rowers.push({ it, dx: -1.2 + k * 1.1, dz: -bwid * 0.5 + (k % 2 ? -0.28 : 0.28) - (-bwid * 0.5) * 0 });
  }
  // the rope line to the wreck: a thin ribbon mesh, respanned as the boat moves
  const ropeMat = new THREE.MeshBasicMaterial({ color: '#efe4c8', side: THREE.DoubleSide });
  const ROPE_N = 16;
  const ropeGeo = new THREE.BufferGeometry();
  const ropeVerts = new Float32Array((ROPE_N + 1) * 2 * 3);
  ropeGeo.setAttribute('position', new THREE.BufferAttribute(ropeVerts, 3).setUsage(THREE.DynamicDrawUsage));
  const ropeIdx = [];
  for (let i = 0; i < ROPE_N; i++) { const a = i * 2; ropeIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  ropeGeo.setIndex(ropeIdx);
  const ropeMesh = new THREE.Mesh(ropeGeo, ropeMat);
  ropeMesh.frustumCulled = false;
  H.scene.add(ropeMesh);
  const ropeA = new THREE.Vector3(), ropeB = new THREE.Vector3();
  function spanRope(ax, ay, az, bx, by, bz, sag = 0.7) {
    ropeA.set(ax, ay, az); ropeB.set(bx, by, bz);
    for (let i = 0; i <= ROPE_N; i++) {
      const u = i / ROPE_N, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      const y = ay + (by - ay) * u - sag * 4 * u * (1 - u);
      const dx = (bx - ax) / ROPE_N, dz = (bz - az) / ROPE_N;
      const l = Math.hypot(dx, dz) || 1, px = -dz / l * 0.08, pz = dx / l * 0.08;
      ropeVerts.set([x - px, y, z - pz, x + px, y, z + pz], i * 6);
    }
    ropeGeo.attributes.position.needsUpdate = true;
  }

  // ---- rain streak sheets: tall translucent slanted cards, blue-grey, swaying ---------------------------------------
  // painted streak texture: sparse slanted dashes, never a solid slab
  const rainTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    const q = cv.getContext('2d');
    q.clearRect(0, 0, 256, 256);
    const rr = P2.rng(4242);
    for (let i = 0; i < 90; i++) {
      const x = rr() * 256, y = rr() * 256, len = 24 + rr() * 60, dx = len * 0.28;
      q.strokeStyle = `rgba(190, 208, 216, ${0.25 + rr() * 0.4})`;
      q.lineWidth = 1 + rr() * 1.6;
      q.beginPath(); q.moveTo(x, y); q.lineTo(x - dx, y + len); q.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const rainMat = new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const rainSheets = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.PlaneGeometry(9 + rng() * 6, 9 + rng() * 3);
    const m = new THREE.Mesh(g, rainMat.clone());
    m.material.map = rainTex;
    const x = zoneC.x0 + 4 + rng() * (zoneC.x1 - zoneC.x0 - 8), z = zoneC.z0 + 2 + rng() * (zoneC.z1 - zoneC.z0 - 4);
    m.position.set(x, 5.5, z);
    m.rotation.z = 0.22;
    m.rotation.y = -0.3 + rng() * 0.5;
    H.scene.add(m);
    rainSheets.push({ m, x, z, ph: rng() * TAU, sp: 0.5 + rng() * 0.4 });
  }
  // ---- whitecap foam cards: small flapping storm flaps across the water ---------------------------------------------
  const WCAP_PTS = P2.roughen(P2.shape.mound(P2.rng(99), { w: 2.4, h: 0.75, lobes: 3 }), P2.rng(99), { amp: 0.02 });
  const WCAP_MATS = H.printed(WCAP_PTS, wavePaintS, { res: 0.9, cross: true });
  const caps = [];
  for (let i = 0; i < 30; i++) {
    const x = zoneC.x0 + 2 + rng() * (zoneC.x1 - zoneC.x0 - 4), z = zoneC.z0 + 2 + rng() * (zoneC.z1 - zoneC.z0 - 4);
    // keep the boat lane readable
    if (x > WX + 2 && x < LX - 2 && z > WZ + 1 && z < LZ - 2 && rng() < 0.6) continue;
    const card = makeCard(WCAP_PTS, { materials: WCAP_MATS, thickness: 0.08 });
    card.scale.setScalar(0.8 + rng() * 0.9);
    const hh = hinge(card, { at: new THREE.Vector3(x, 0.02, z), yaw: (rng() - 0.5) * 64 * DEG, open: 1, size: 0.35 });
    H.scene.add(hh.group);
    caps.push({ h: hh, x, z, lam: 11 + rng() * 5, om: TAU / 12, jit: (rng() - 0.5) * 1.4 });
  }

  // ---- lightning: periodic subtle emissive pulses — two high glow planes flashing softly, never bolts ---------------
  const flashMat = new THREE.MeshBasicMaterial({ color: '#c8d4ee', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const flashPlanes = [];
  for (const [fx, fz, fw] of [[88, 40, 26], [116, 44, 22]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(fw, 12), flashMat.clone());
    m.position.set(fx, 8.5, fz);
    m.rotation.x = 0.5;
    H.scene.add(m);
    flashPlanes.push(m);
  }
  // the storm's own little night: a periodic dimmer pass over the beam brightness too

  function boatPose(t) {
    // out and back: 22 s round trip with eases at both ends
    const u = (t % 22) / 22;
    let k;
    if (u < 0.45) { const v = u / 0.45; k = v * v * (3 - 2 * v) * 0.5; }
    else if (u < 0.55) k = 0.5;
    else { const v = (u - 0.55) / 0.45; k = 0.5 + v * v * (3 - 2 * v) * 0.5; }
    // k runs 0 -> 0.5 -> 1: 0..0.5 outward, 0.5..1 return — remap to ping-pong
    const ping = k < 0.5 ? k * 2 : (1 - k) * 2;
    const x = boatA[0] + (boatB[0] - boatA[0]) * ping;
    const z = boatA[1] + (boatB[1] - boatA[1]) * ping;
    const dir = (k < 0.5 ? 1 : -1);
    const yaw = Math.atan2((boatB[1] - boatA[1]) * dir, (boatB[0] - boatA[0]) * dir);
    return { x, z, yaw };
  }

  // ---- the wake: a fading foam trail behind the rowing boat, a ribbon respanned each frame -------------------
  const wakeMat = new THREE.MeshBasicMaterial({ color: '#e8e2d0', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  const WAKE_N = 10, WAKE_LAG = 0.55;
  const wakeGeo = new THREE.BufferGeometry();
  const wakeVerts = new Float32Array((WAKE_N + 1) * 2 * 3);
  wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakeVerts, 3).setUsage(THREE.DynamicDrawUsage));
  const wakeIdx = [];
  for (let i = 0; i < WAKE_N; i++) { const a = i * 2; wakeIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  wakeGeo.setIndex(wakeIdx);
  const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
  wakeMesh.frustumCulled = false;
  H.scene.add(wakeMesh);
  const wakeHist = [];   // ring buffer of past stern positions
  function spanWake() {
    const posA = wakeGeo.attributes.position.array;
    for (let i = 0; i <= WAKE_N; i++) {
      const h2 = wakeHist[Math.min(i * 2, wakeHist.length - 1)] || wakeHist[0] || { x: boatA[0], z: boatA[1] };
      const nx = wakeHist[Math.min(i * 2 + 2, wakeHist.length - 1)] || h2;
      let dx = nx.x - h2.x, dz = nx.z - h2.z;
      const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const halfW = 0.14 + i * 0.09;   // widening aft
      const o = i * 6;
      posA[o] = h2.x - dz * halfW; posA[o + 1] = 0.06; posA[o + 2] = h2.z + dx * halfW;
      posA[o + 3] = h2.x + dz * halfW; posA[o + 4] = 0.06; posA[o + 5] = h2.z - dx * halfW;
    }
    wakeGeo.attributes.position.needsUpdate = true;
  }

  // ---- gulls working the wreck and the boat: instanced cross birds on two circles -------------------------------
  const birds2 = makeBirds(H);
  birds2.flock({ kind: 'seabird', n: 5, center: [WX, WZ], radius: 8, alt: [3, 6], speed: 6, seed: 41, formation: 'cloud' });
  birds2.flock({ kind: 'seabird', n: 3, center: [boatA[0], boatA[1]], radius: 6, alt: [2.5, 5], speed: 5.5, seed: 42, formation: 'cloud' });
  birds2.finish();

  function update(dt, t) {
    // the beam sweeps
    beamG.rotation.y = t * 0.85;
    // the boat rows its crossing, heeling a touch; rowers ride it
    const bp = boatPose(t);
    hhB.group.position.x = bp.x;
    hhB.group.position.z = bp.z;
    hhB.group.rotation.y = -bp.yaw + Math.PI / 2;
    hhB.group.position.y = 0.1 + Math.sin(t * 1.4) * 0.05;
    hullB.rotation.z = Math.sin(t * 1.1 + 2) * 0.04;
    hullB.rotation.x = Math.sin(t * 0.9) * 0.025;
    const cy = Math.cos(-bp.yaw + Math.PI / 2), sy = Math.sin(-bp.yaw + Math.PI / 2);
    for (const rw of rowers) {
      rw.it.x = bp.x + rw.dx * cy + rw.dz * sy;
      rw.it.z = bp.z - rw.dx * sy + rw.dz * cy;
      rw.it.y = 1.06 + hullB.position.y * 0;
      rw.it.yaw = -bp.yaw;
    }
    // the rope: boat stern to the wreck's bow rock
    spanRope(bp.x - Math.cos(bp.yaw) * 2.2, 0.9, bp.z + Math.sin(bp.yaw) * 2.2, WX + 3.2, 1.8, WZ + 1.6, 0.85);
    // the wake trails the stern: push the current stern point, drop old history, respan the ribbon
    const sternX = bp.x - Math.cos(bp.yaw) * 2.2, sternZ = bp.z + Math.sin(bp.yaw) * 2.2;
    const lastW = wakeHist[0];
    if (!lastW || Math.hypot(sternX - lastW.x, sternZ - lastW.z) > 0.18) {
      wakeHist.unshift({ x: sternX, z: sternZ });
      if (wakeHist.length > WAKE_N * 2 + 2) wakeHist.pop();
    }
    spanWake();
    birds2.update(dt, t);
    // whitecaps breathe
    for (const w of caps) {
      const k = 0.62 + 0.38 * Math.sin(w.om * t - (TAU / w.lam) * w.x + w.jit);
      w.h.pivot.rotation.x = FLAT * (1 - k) - 0.06;
    }
    // rain sheets drift and flicker faintly
    for (const rs of rainSheets) {
      rs.m.position.x = rs.x + Math.sin(t * rs.sp + rs.ph) * 1.5;
      rs.m.material.opacity = 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.9 + rs.ph));
    }
    // lightning: a soft double-pulse every ~9 s, offset per plane
    for (let i = 0; i < flashPlanes.length; i++) {
      const cyc = (t + i * 4.7) % 9;
      let o = 0;
      if (cyc < 0.09) o = 0.22;
      else if (cyc > 0.22 && cyc < 0.3) o = 0.13;
      flashPlanes[i].material.opacity = o;
    }
    // the wreck's sails shiver hard in the gusts
    for (const mh of mastsW) mh.pivot.rotation.y = Math.sin(t * 2.2) * 0.02;
  }

  function reset() {
    for (const w of caps) w.h.pivot.rotation.x = -0.06;
  }

  return { update, reset };
}

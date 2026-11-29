// zone_landing.js — the dawn landing of the wide world (south beach): landing craft nosed onto the surf line
// with their bow ramps down, soldier folk wading ashore in looping paths from the ramps to the grass line,
// tank-trap hedgehog crosses scattered on the sand, distant anchored transports in the haze behind, and the
// shore break rolling in forever. Idioms copied from chapters/05_landing/landing.js, re-tabled ambient.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge } from 'papercraft/lib/paperkit-3d.js';

const TAU = Math.PI * 2;
const FLAT = -Math.PI / 2 + 0.01;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rng = P2.rng(5200);

// palette (05_landing)
const C = {
  hull: '#6d7c72', hullDark: '#4e5d54', hullDeep: '#3a463f', hullLight: '#93a298', deck: '#82908a',
  cream: '#efe6d2', ink: '#2b2620', red: '#b8452c',
  foam: '#f2ecda', seaLight: '#66919c', seaDeep: '#2e525e', sea: '#3e6672',
  soldier: '#4a5344', mist: '#f0e9d8', cloudShade: '#c9c2b4', cloudDeep: '#9fa8ac',
};
const DK = P2.mix(C.ink, C.seaDeep, 0.35);

// ---- prints (05_landing, trimmed to what reads at world scale) -----------------------------------------------------
function paintHullCraft(P) {
  const { box } = P;
  P.gradient(P2.shade(C.hull, 0.04), C.hullDeep, 0.15); P.felt(0.55);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3 + 1); }, P2.mix(C.hullDeep, C.ink, 0.3), { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.78, box.w + 2, box.h * 0.14); }, C.hullLight, { lip: 0.5, shadow: 0.5, rim: 0.3 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba(C.ink, 0.5); q.lineWidth = 0.9 * P.px;
    for (let x = box.x0 + 0.35; x < box.x1; x += 0.42) { q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.3); q.lineTo(x, box.y0 + box.h * 0.78); q.stroke(); }
  });
  P.marks('rivet', { color: C.ink, alpha: 0.45, size: 0.05, density: 1.4 });
  P.innerShade(C.ink, { alpha: 0.3, blurPx: 6 });
}
function paintDeckCraft(P) {
  const { box, pts } = P, W = box.h;
  P.gradient(P2.mix(C.hull, C.hullDark, 0.3), P2.mix(C.hullDeep, C.hullDark, 0.5), 0.3); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(C.cream, 0.35); q.lineWidth = 0.05;
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
    q.fillStyle = P2.rgba(C.soldier, 0.85);
    for (let x = box.x0 + 0.5; x < box.x1 - 0.3; x += 0.34) for (const yy of [0.3, 0.7]) {
      q.beginPath(); q.ellipse(x, W * yy, 0.09, 0.07, 0, 0, 7); q.fill();
    }
  });
  P.innerShade(C.ink, { alpha: 0.34, blurPx: 7 });
}
function paintRamp(P) {
  const { box } = P;
  P.gradient(P2.shade(C.hull, 0.08), C.hullDark, 0.2); P.felt(0.55);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.12 + 1); }, C.hullLight, { lip: 0.5, shadow: 0.5, rim: 0.3 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba(C.hullDeep, 0.6); q.lineWidth = 1.1 * P.px;
    for (let x = box.x0 + 0.2; x < box.x1; x += 0.28) { q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.12); q.lineTo(x, box.y1); q.stroke(); }
    q.strokeStyle = P2.rgba(C.cream, 0.3); q.lineWidth = 0.7 * P.px;
    for (let y = 0.3; y < 0.95; y += 0.22) { q.beginPath(); q.moveTo(box.x0 - 1, box.y0 + box.h * y); q.lineTo(box.x1 + 1, box.y0 + box.h * y); q.stroke(); }
  });
  P.marks('rivet', { color: C.ink, alpha: 0.5, size: 0.05, density: 1.3 });
  P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 });
}
function paintHullShip(P) {
  const { box } = P;
  P.gradient(C.hull, C.hullDark, 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.22 + 1); }, C.hullDeep, { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.66, box.w + 2, box.h * 0.12); }, C.hullLight, { lip: 0.5, shadow: 0.5, rim: 0.3 });
  P.marks('rivet', { color: C.ink, alpha: 0.4, size: 0.06, density: 1.2 });
  P.innerShade(C.ink, { alpha: 0.28, blurPx: 7 });
}
function paintDeckShip(P) {
  const { box, pts } = P, W = box.h;
  P.gradient(P2.shade(C.deck, 0.14), C.deck, 0.3); P.felt(0.5);
  P.draw((q) => {
    q.lineWidth = 0.07; q.strokeStyle = P2.rgba(C.cream, 0.4);
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
  });
  P.innerShade(C.ink, { alpha: 0.24, blurPx: 7 });
}
function paintSuper(P) {
  const { box } = P;
  P.gradient(P2.shade(C.hull, 0.1), C.hullDark, 0.15); P.felt(0.5);
  P.marks('window', { color: C.ink, size: 0.07, lit: 0.4, density: 1.3, light: 'rgba(255,220,170,0.55)', region: { x0: box.x0 + 0.15, x1: box.x1 - 0.15, y0: box.y0 + box.h * 0.55, y1: box.y0 + box.h * 0.85 } });
  P.innerShade(C.ink, { alpha: 0.28, blurPx: 6 });
}
function paintFunnel(P) {
  const { box } = P;
  P.gradient(C.hullDark, C.hullDeep, 0.2); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y1 - box.h * 0.22 - 1, box.w + 2, box.h * 0.22 + 1); }, P2.mix(C.ink, C.hullDeep, 0.4), { lip: 0.4, shadow: 0.5, rim: 0 });
  P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 });
}
function paintHedgehog(P) {
  const { box } = P;
  // rusted steel: brown-grey metal, rust-orange streaks bleeding along the beams, bolt plate at the hub
  P.gradient('#6a5a48', '#4a3f34', 0.25); P.felt(0.55);
  P.marks('dab', { color: '#8a5a30', alpha: 0.5, size: 0.07, density: 1.6 });
  P.marks('rivet', { color: '#3a322a', alpha: 0.5, size: 0.03, density: 1.2 });
  P.draw((q) => {
    // rust streaks running down the beams
    q.strokeStyle = P2.rgba('#9a5a28', 0.55); q.lineWidth = 1.3 * P.px; q.lineCap = 'round';
    const cx = box.x0 + box.w / 2, cy = box.y0 + box.h * 0.52;
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2 + 0.2;
      q.beginPath(); q.moveTo(cx, cy);
      q.lineTo(cx + Math.cos(a) * box.w * 0.3, cy + Math.sin(a) * box.h * 0.28); q.stroke();
    }
    // the hub plate
    q.fillStyle = P2.rgba('#3e362c', 0.85);
    q.beginPath(); q.arc(cx, cy, box.w * 0.07, 0, 7); q.fill();
    q.fillStyle = P2.rgba('#8a7a62', 0.5);
    q.beginPath(); q.arc(cx - box.w * 0.015, cy - box.h * 0.015, box.w * 0.03, 0, 7); q.fill();
  });
  P.innerShade('#3a322a', { alpha: 0.25, blurPx: 3 });
}
function paintMist(P) {
  const { box } = P;
  P.gradient(P2.shade(C.mist, 0.15), P2.mix(C.cloudShade, C.mist, 0.55), 0.4); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, P2.mix(C.cloudShade, C.mist, 0.7), { lip: 0, shadow: 0, rim: 0 });
  P.marks('dab', { color: P2.mix(C.cloudShade, C.mist, 0.5), alpha: 0.16, size: 0.12, density: 0.9 });
  P.innerShade(P2.mix(C.cloudDeep, C.sea, 0.4), { alpha: 0.16, blurPx: 14 });
}
const wavePaint = (v) => (P) => {
  const { box } = P;
  P.gradient(P2.mix(C.seaLight, C.sea, 0.45), P2.shade(C.foam, 0.15), 0.12); P.felt(0.55);
  if (v === 0) {
    P.layer((q) => { q.beginPath(); q.moveTo(box.x0 - 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 - box.h * 0.3); for (let i = 8; i >= 0; i--) q.lineTo(box.x0 + box.w * (i / 8), box.y1 - box.h * (0.3 + 0.1 * Math.sin(i * 2.1) + 0.05 * Math.sin(i * 4.7))); q.closePath(); q.fill(); }, C.foam, { lip: 0.8, shadow: 0.7, rim: 0.3 });
    P.marks('dab', { color: C.foam, alpha: 0.5, size: 0.09, density: 1.2, region: { x0: box.x0, x1: box.x1, y0: box.y1 - box.h * 0.55, y1: box.y1 } });
  } else {
    P.layer((q) => { q.beginPath(); q.moveTo(box.x0 - 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 - box.h * 0.35); for (let i = 12; i >= 0; i--) q.lineTo(box.x0 + box.w * (i / 12), box.y1 - box.h * (0.35 + 0.14 * Math.abs(Math.sin(i * 1.8)))); q.closePath(); q.fill(); }, C.foam, { lip: 0.7, shadow: 0.6, rim: 0.3 });
    P.marks('wave', { color: P2.shade(C.foam, 0.15), alpha: 0.45, size: 0.1, density: 1.0 });
  }
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.16); }, P2.mix(C.sea, C.seaDeep, 0.5), { lip: 0, shadow: 0, rim: 0 });
  P.innerShade(DK, { alpha: 0.22, blurPx: 6 });
};

// ---- shared-print prism builder (04/05 naval idiom, verbatim mechanics) -------------------------------------------
function makeShared() {
  const MATS = new Map();
  const cardM = (pts, key, opts) => {
    const hit = MATS.get(key);
    if (hit) return makeCard(pts, { ...opts, materials: hit });
    const m = makeCard(pts, opts);
    MATS.set(key, m.material);
    return m;
  };
  function prismShared(footprint, opts) {
    const { h = 3, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, print = {}, cacheKey = 'p' } = opts;
    const [p0, p1] = footprint, ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), ca = Math.cos(-ang), sa = Math.sin(-ang);
    let fp = footprint.map(([x, z]) => [(x - p0[0]) * ca - (z - p0[1]) * sa, (x - p0[0]) * sa + (z - p0[1]) * ca]);
    const L0 = fp[1][0];
    fp = fp.map(([x, z]) => [x - L0 / 2, z]);
    if (fp.reduce((s2, [, z]) => s2 + z, 0) > 0) fp = fp.map(([x, z]) => [x, -z]);
    const n = fp.length, base = { paper, thickness, edgeWidth, back: 'kraft', pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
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
  return { cardM, prismShared };
}

// ====================================================================================================================
export function buildLandingZone(H, zone, folk, ctx) {
  const { prismShared } = makeShared();
  // surf geometry (from the printed map): shore edge z ~ 35-36, sand z 38-47, grass z 47+
  const SURF = 35.6;

  // ---- the landing craft: 5 in a loose line nosing toward the surf, ramps down -------------------------------------
  const RAMP_PTS = P2.shape.rect(1.05, 0.78).map(([x, y]) => [x, y]);
  const RAMP_MATS = H.printed(RAMP_PTS, paintRamp, { res: 1.2, cross: true });
  const crafts = [];
  const craftTable = [
    [-26, 33.4, 0.18], [-14, 34.2, -0.1], [-3, 33.6, 0.06], [9, 34.4, -0.16], [19, 33.8, 0.12],
  ];
  craftTable.forEach(([cx, cz, yawJ], idx) => {
    const len = 3.6, wid = 1.5, wallH = 0.75;
    const c = len / 2 - 0.2;
    const fp = [[-c, 0], [c, 0], [len / 2 + 0.2, -wid / 2], [c, -wid], [-c, -wid]];
    const node = prismShared(fp, {
      h: wallH, paper: H.paper, seed: 6000 + idx * 17, thickness: 0.09, edgeWidth: 0.07,
      paints: { wall: paintHullCraft, roof: paintDeckCraft },
      print: { ...H.cardOpts(cx, cz), pxPerUnit: 40, effects: 1 },
      cacheKey: 'LC:hull',
    });
    node.userData.follow(1);
    // craft face +z (the shore): hull bow is local +x, yaw -pi/2 swings it toward +z
    const yaw = -Math.PI / 2 + yawJ;
    const h = H.popup(null, null, {
      node, x: cx, z: cz, yaw, height: wallH + 1.2, order: 2.0 + idx * 0.1, level: true, sway: 0.02,
    });
    // the ramp: hinged at the bow edge, laid forward-down into the surf (static ambient pose)
    const [cxc, czc] = node.userData.centroid;
    const rampCard = makeCard(RAMP_PTS.map(([x, y]) => [x * 1.25, y * 1.25]), { materials: RAMP_MATS, folds: [] });
    const rh = hinge(rampCard, { at: new THREE.Vector3(len / 2 - 0.28 - cxc, 0.62, -wid / 2 + 0.03 - czc), yaw: Math.PI / 2, open: 1, size: 0.25, rest: -0.06 });
    rh.pivot.rotation.x = -1.2;   // down onto the water
    node.userData.top.add(rh.group);
    crafts.push({ h, node, x: cx, z: cz, yaw, len, wid, wallH, idx, bobPh: rng() * TAU, rampMouth: null });
  });

  // ---- the soldiers: squads wading ashore in looping paths from each ramp mouth to the grass line -------------------
  let soldierN = 0;
  for (const craft of crafts) {
    // the ramp mouth in world: bow tip pushed toward shore (+z) with the craft yaw applied
    const sy = Math.sin(craft.yaw), cyw = Math.cos(craft.yaw);
    const bowX = craft.x + sy * (craft.len / 2 + 0.6), bowZ = craft.z + cyw * (craft.len / 2 + 0.6);
    craft.rampMouth = [bowX, bowZ];
    for (let k = 0; k < 3; k++) {
      const spread = (k - 1) * 2.1 + (rng() - 0.5) * 1.2;
      const inland = 10 + rng() * 5;
      folk.add(bowX, bowZ, {
        kind: 'soldier',
        path: {
          pts: [
            [bowX, bowZ],
            [bowX + spread * 0.5, bowZ + inland * 0.45 + (rng() - 0.5)],
            [bowX + spread, Math.min(49.5, bowZ + inland)],
          ],
          speed: 1.15 + rng() * 0.4,
          pause: 0.5 + rng() * 0.8,
        },
      });
      soldierN++;
    }
  }
  // a few more already up on the sand: patrolling the grass line and standing by the traps
  for (const [px, pz, kind] of [[-20, 46.5, 'soldier'], [-9, 48, 'soldier'], [4, 47, 'soldier'], [14, 46, 'soldier']]) {
    folk.add(px, pz, {
      kind,
      path: { pts: [[px - 3.5, pz], [px + 3.5, pz - 1.5 + rng() * 3]], speed: 0.9 + rng() * 0.3, pause: 1.4 },
    });
    soldierN++;
  }
  // two sailors still at the craft helms
  for (const craft of crafts.slice(0, 3)) {
    const it = folk.add(craft.x, craft.z, { y: craft.wallH + 0.02, yaw: craft.yaw, kind: 'sailor' });
    craft.helmsman = it;
    soldierN++;
  }

  // ---- beach obstacles: hedgehog crosses and tilted posts scattered on the sand band --------------------------------
  // one solid steel beam leaning 45 degrees; the cross card's perpendicular twin makes the 3D X
  const beamPts = (len = 1.0, wid = 0.3, ang = Math.PI / 4) => {
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)], [px, py] = [Math.sin(ang), -Math.cos(ang)];
    const cx = 0, cy = 0.46;
    return [
      [cx - dx * len / 2 - px * wid / 2, cy - dy * len / 2 - py * wid / 2],
      [cx + dx * len / 2 - px * wid / 2, cy + dy * len / 2 - py * wid / 2],
      [cx + dx * len / 2 + px * wid / 2, cy + dy * len / 2 + py * wid / 2],
      [cx - dx * len / 2 + px * wid / 2, cy - dy * len / 2 + py * wid / 2],
    ].map(([x, y]) => [x, Math.max(0.02, y)]);
  };
  const HOG_PTS = beamPts()
  const HOG_MATS = H.printed(HOG_PTS, paintHedgehog, { res: 0.9, cross: true });
  for (let i = 0; i < 8; i++) {
    const x = -26 + rng() * 46, z = 38.5 + rng() * 6.5;
    H.popup(HOG_PTS, null, { x, z, cross: true, scale: 0.55 + rng() * 0.4, order: 4.6, materials: HOG_MATS, yaw: rng() * 1.2 - 0.6, res: 0.9 });
  }

  // ---- the anchored transports behind: grey hulls low in the haze ---------------------------------------------------
  const FUNNEL_PTS = P2.shape.rect(0.55, 0.8);
  const FUNNEL_MATS = H.printed(FUNNEL_PTS, paintFunnel, { res: 0.9, cross: true });
  const transports = [];
  for (const [tx, tz, tyaw, tl] of [[-30, 29.5, 1.45, 7.2], [-6, 28.8, 1.62, 7.6], [16, 29.6, 1.5, 7.2]]) {
    const wid = 2.0, wallH = 1.1;
    const c = tl / 2 - 0.35;
    const fp = [[-c, 0], [c, 0], [tl / 2 + 0.35, -wid / 2], [c, -wid], [-c, -wid]];
    const node = prismShared(fp, {
      h: wallH, paper: H.paper, seed: 6300 + Math.round(tx), thickness: 0.09, edgeWidth: 0.07,
      paints: { wall: paintHullShip, roof: paintDeckShip },
      print: { ...H.cardOpts(tx, tz), pxPerUnit: 28, effects: 1 },
      cacheKey: 'TR:hull',
    });
    node.userData.follow(1);
    const ride = [];
    const [cxc, czc] = node.userData.centroid;
    const deck = (x, z) => [x - cxc, z - czc];
    const top = node.userData.top;
    // bridge house + funnel: simple mounted crosses riding the deck
    const houseGrp = (() => {
      const g = new THREE.Group();
      const pts = P2.shape.rect(1.4, 0.9).map(([x, y]) => [x + 0.7, y]);
      const m = makeCard(pts, { paint: paintSuper, paper: H.paper, seed: 6400, thickness: 0.07, edgeWidth: 0.06, pxPerUnit: 28, effects: 1, folds: [] });
      g.add(m);
      const m2 = makeCard(pts, { materials: m.material, folds: [] });
      m2.rotation.y = Math.PI / 2; m2.scale.set(0.6, 1, 1);
      g.add(m2);
      return g;
    })();
    const hh = hinge(houseGrp, { at: new THREE.Vector3(deck(-1.7, -wid * 0.5)[0], 0.01, deck(-1.7, -wid * 0.5)[1]), yaw: 0, open: 1, rest: 0 });
    top.add(hh.group);
    const funnelGrp = (() => {
      const g = new THREE.Group();
      g.add(makeCard(FUNNEL_PTS, { materials: FUNNEL_MATS, folds: [] }));
      const half = makeCard(FUNNEL_PTS.map(([x, y]) => [x * 0.9, y * 0.9]), { materials: FUNNEL_MATS, folds: [] });
      half.rotation.y = Math.PI / 2; g.add(half);
      return g;
    })();
    const fh = hinge(funnelGrp, { at: new THREE.Vector3(deck(-2.7, -wid * 0.5 + 0.3)[0], 0.01, deck(-2.7, -wid * 0.5 + 0.3)[1]), yaw: 0, open: 1, rest: 0 });
    top.add(fh.group);
    const h = H.popup(null, null, {
      node, x: tx, z: tz, yaw: tyaw, height: wallH + 1.4, order: 1.5, level: true, sway: 0.012,
    });
    transports.push({ h, node, x: tx, z: tz, bobPh: rng() * TAU });
    // two tiny sailors on each transport deck
    for (let k = 0; k < 2; k++) {
      folk.add(tx + (k - 0.5) * 1.4, tz, { y: wallH + 0.02, kind: 'sailor', yaw: tyaw + Math.PI / 2 });
      soldierN++;
    }
  }

  // ---- haze banks along the ships' line ----------------------------------------------------------------------------
  for (const [mx, mz, mw, mh, yw] of [[-26, 29.5, 20, 1.9, 0.1], [6, 28.5, 22, 2.1, -0.06], [-8, 33, 26, 1.6, 0.03], [24, 31, 14, 1.6, -0.2], [-38, 31, 13, 1.5, 0.25]]) {
    H.popup(P2.shape.mound(rng, { w: mw, h: mh, lobes: 8, depth: 0.1 }), paintMist, { x: mx, z: mz, yaw: yw, order: 6.0, sway: 0.1, res: 0.7 });
  }

  // ---- the shore break: small wave cards marching onto the sand, rising and falling --------------------------------
  const WAVE_PTS = [
    P2.roughen(P2.shape.mound(rng, { w: 2.6, h: 0.8, lobes: 3 }), rng, { amp: 0.02 }),
    P2.roughen(P2.shape.waves(rng, { w: 2.6, h: 0.66, crests: 2 }), rng, { amp: 0.02 }),
  ];
  const WAVE_MATS = WAVE_PTS.map((pts, v) => H.printed(pts, wavePaint(v), { res: 0.9, cross: true }));
  const breakers = [];
  for (let i = 0; i < 26; i++) {
    const x = -36 + rng() * 60, z = SURF - 1.6 + rng() * 2.6;
    const v = i % 2, sc = 0.5 + rng() * 0.35;
    const card = makeCard(WAVE_PTS[v], { materials: WAVE_MATS[v], thickness: 0.08 });
    card.scale.setScalar(sc);
    const hh = hinge(card, { at: new THREE.Vector3(x, 0.02, z), yaw: (rng() - 0.5) * 0.2, open: 1 });
    H.scene.add(hh.group);
    breakers.push({ h: hh, x, z, jit: rng() * 6.28 });
  }
  // foam scraps seaward of the break
  const scraps = [];
  for (let i = 0; i < 30; i++) {
    const x = -36 + rng() * 60, z = 28 + rng() * 6.5;
    const card = makeCard(WAVE_PTS[i % 2], { materials: WAVE_MATS[i % 2], thickness: 0.06 });
    card.scale.setScalar(0.4 + rng() * 0.4);
    const hh = hinge(card, { at: new THREE.Vector3(x, 0.02, z), yaw: (rng() - 0.5) * 0.5, open: 1 });
    H.scene.add(hh.group);
    scraps.push({ h: hh, x, jit: rng() * 6.28 });
  }

  function apply(t) {
    for (const b of breakers) {
      // the shore break rolling in: rising as it approaches the waterline, falling flat as it spends
      const ph = ((t * 0.5 - b.x * 0.02 + b.jit) % 1 + 1) % 1;
      const k = 0.35 + 0.65 * Math.max(0, Math.sin(ph * TAU));
      b.h.pivot.rotation.x = FLAT * (1 - k) - 0.05;
    }
    for (const s2 of scraps) {
      const k = 0.5 + 0.5 * Math.sin(t * 0.8 + s2.jit - s2.x * 0.06);
      s2.h.pivot.rotation.x = FLAT * (1 - k);
    }
    for (const cr of crafts) {
      cr.h.group.position.y = 0.02 + Math.sin(t * 1.2 + cr.bobPh) * 0.02;
      cr.node.rotation.z = Math.sin(t * 0.8 + cr.bobPh) * 0.015;
    }
    for (const tr of transports) {
      tr.node.rotation.z = Math.sin(t * 0.5 + tr.bobPh) * 0.012;
    }
  }
  apply(0);

  return {
    update(dt, t) { apply(t); },
    reset() { apply(0); },
  };
}

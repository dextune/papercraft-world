// zone_train.js — the valley railway of the wide world (valley N): a closed looping line across the meadows and
// over the printed river — the arched stone viaduct on the east connector, a smaller stone bridge west — the
// steam train (loco + tender + three coaches) running the loop forever with smoke rings expanding off the
// stack, pine masses on the slopes, meadow flower drifts, the tiny station with waiting town folk, the level
// crossing, and a farmer walking his field. Idioms copied from chapters/09_train/{train,valley,rail}.js,
// re-tabled ambient (the train never stops: the loop is the film).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge } from 'papercraft/lib/paperkit-3d.js';

const TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const rng = P2.rng(9500);
const seed = () => Math.floor(rng() * 0xfffff) + 1;

// palette (09_train/rail.js)
const C = {
  grass: '#b3a05c', grassDk: '#8a7c42', meadow: '#c9b87a', loam: '#8a6b4a', gravel: '#a89a80',
  pine: '#2f4f38', pineDk: '#1e3527', ridge: '#7e9070', ridgeFar: '#a8b49a', snow: '#f2ede0',
  water: '#7fa3a8', waterDk: '#4a7378', foam: '#efe8d6',
  stone: '#9a8a72', stoneDk: '#6e6152',
  iron: '#4a4640', rust: '#a8643c', locoGreen: '#33503f', locoRed: '#b8502e', brass: '#c8963c',
  cream: '#efe6d2', coal: '#3a3630', smoke: '#efe9da', ink: '#2a2b30', gold: '#e8b25a',
  coachRed: '#a04434', coachCream: '#e6d9bc', roof: '#6b615a', cab: '#8a4a38',
};
const DK = P2.mix(C.ink, C.pineDk, 0.4);

// the printed river's centreline (world/map.js): z = -78 + sin(x*0.11)*4, band ±1.7
const riverZ = (x) => -78 + Math.sin(x * 0.11) * 4;

// ---- shared-print prism builder (09_train/train.js verbatim mechanics) ----------------------------------------------
const MATS = new Map();
function cardM(pts, key, opts) {
  const hit = MATS.get(key);
  if (hit) return makeCard(pts, { ...opts, materials: hit });
  const m = makeCard(pts, opts);
  MATS.set(key, m.material);
  return m;
}
function prismShared(footprint, opts) {
  const { h = 3, paper, seed: sd = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, print = {}, cacheKey = 'p' } = opts;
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
    const wall = cardM(wallPts, `${cacheKey}:wall${i}`, { ...base, seed: sd + i * 7, paint: pick(paints.wall, i),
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
  lid.add(cardM(pts, `${cacheKey}:lid`, { ...base, seed: sd + 97, paint: pick(paints.roof, 0), folds: ['bottom'] }));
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

// ---- train paints (09_train/train.js verbatim) ----------------------------------------------------------------------
function paintLocoSide(P) {
  const { box } = P;
  P.gradient(P2.shade(C.locoGreen, 0.15), P2.shade(C.locoGreen, -0.25), 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.58, box.w * 0.62 + 1, box.h * 0.1); }, P2.mix(C.locoGreen, C.ink, 0.3), { lip: 0.3, shadow: 0.5, rim: 0 });
  for (const bx of [0.12, 0.3, 0.48]) P.layer((q) => { q.fillRect(box.x0 + box.w * bx, box.y0 + box.h * 0.44, box.w * 0.03, box.h * 0.36); }, C.brass, { lip: 0.5, shadow: 0.6, rim: 0.3 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.68, box.y0 + box.h * 0.5, box.w * 0.24, box.h * 0.34); }, C.cream, { lip: 0.5, shadow: 0.7, rim: 0.3 });
  P.draw((q) => {
    q.fillStyle = P2.mix(C.ink, C.locoGreen, 0.3);
    q.beginPath(); q.arc(box.x0 + box.w * 0.8, box.y0 + box.h * 0.72, box.h * 0.07, 0, 7); q.fill();
    q.fillRect(box.x0 + box.w * 0.76, box.y0 + box.h * 0.5, box.w * 0.08, box.h * 0.16);
  });
  P.draw((q) => {
    const wy = box.y0 + box.h * 0.17, r = box.h * 0.15;
    q.fillStyle = P2.mix(C.ink, C.coal, 0.4);
    for (const wx of [0.2, 0.38, 0.56]) { q.beginPath(); q.arc(box.x0 + box.w * wx, wy, r, 0, 7); q.fill(); }
    q.beginPath(); q.arc(box.x0 + box.w * 0.08, wy + r * 0.25, r * 0.62, 0, 7); q.fill();
    q.strokeStyle = P2.rgba(P2.mix(C.iron, C.rust, 0.4), 0.9); q.lineWidth = box.h * 0.04 * P.px;
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.2, wy); q.lineTo(box.x0 + box.w * 0.56, wy); q.stroke();
    q.fillStyle = P2.shade(C.brass, 0.1);
    for (const wx of [0.2, 0.38, 0.56]) { q.beginPath(); q.arc(box.x0 + box.w * wx, wy, r * 0.3, 0, 7); q.fill(); }
  });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w * 0.06 + 1, box.h * 0.3 + 1); }, C.locoRed, { lip: 0.4, shadow: 0.5, rim: 0 });
  P.marks('rivet', { color: P2.shade(C.locoGreen, 0.3), alpha: 0.4, size: 0.02, density: 1.6 });
  P.innerShade(DK, { alpha: 0.3, blurPx: 5 });
}
function paintLocoEnd(P) {
  const { box } = P;
  P.gradient(P2.mix(C.coal, C.ink, 0.4), P2.mix(C.coal, C.ink, 0.65), 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(P2.shade(C.iron, 0.2), 0.8); q.lineWidth = box.h * 0.04 * P.px;
    q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.5, box.h * 0.26, 0, 7); q.stroke();
    q.fillStyle = P2.shade(C.iron, 0.15);
    q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.5, box.h * 0.05, 0, 7); q.fill();
  });
  P.innerShade(DK, { alpha: 0.35, blurPx: 4 });
}
function paintLocoLid(P) {
  P.gradient(P2.mix(C.coal, C.ink, 0.3), P2.shade(C.coal, -0.2), 0.2); P.felt(0.5);
  P.marks('rivet', { color: P2.shade(C.coal, 0.35), alpha: 0.4, size: 0.02, density: 1.5 });
  P.innerShade(DK, { alpha: 0.3, blurPx: 4 });
}
function paintCoachSide(P) {
  const { box } = P;
  P.gradient(P2.shade(C.coachRed, 0.15), P2.shade(C.coachRed, -0.3), 0.12); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.52, box.w + 2, box.h * 0.3); }, P2.shade(C.coachCream, 0.05), { lip: 0.4, shadow: 0.5, rim: 0.2 });
  P.draw((q) => {
    for (let i = 0; i < 5; i++) {
      const x = box.x0 + box.w * (0.12 + i * 0.19), w = box.w * 0.12, y = box.y0 + box.h * 0.57, hh = box.h * 0.2;
      q.fillStyle = i % 3 === 1 ? P2.mix(C.cream, C.coachRed, 0.35) : P2.shade(C.gold, 0.12);
      q.fillRect(x, y, w, hh);
      q.strokeStyle = P2.rgba(P2.mix(C.coachRed, C.ink, 0.4), 0.8); q.lineWidth = 0.6 * P.px;
      q.strokeRect(x, y, w, hh);
      q.beginPath(); q.moveTo(x + w / 2, y); q.lineTo(x + w / 2, y + hh); q.stroke();
    }
  });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.44, box.w + 2, box.h * 0.05); }, P2.shade(C.brass, -0.1), { lip: 0.4, shadow: 0.4, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.14 + 1); }, P2.mix(C.ink, C.coal, 0.4), { lip: 0.3, shadow: 0.4, rim: 0 });
  P.draw((q) => {
    q.fillStyle = P2.mix(C.ink, C.coal, 0.4);
    for (const bx of [0.14, 0.24, 0.76, 0.86]) { q.beginPath(); q.arc(box.x0 + box.w * bx, box.y0 + box.h * 0.09, box.h * 0.075, 0, 7); q.fill(); }
  });
  P.innerShade(DK, { alpha: 0.28, blurPx: 4 });
}
function paintCoachEnd(P) {
  const { box } = P;
  P.gradient(P2.shade(C.coachRed, -0.05), P2.shade(C.coachRed, -0.35), 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.2, box.y0 + box.h * 0.3, box.w * 0.6, box.h * 0.5); }, P2.mix(C.coachRed, C.ink, 0.3), { lip: 0.4, shadow: 0.5, rim: 0 });
  P.innerShade(DK, { alpha: 0.3, blurPx: 4 });
}
function paintCoachRoof(P) {
  const { box } = P;
  P.gradient(P2.shade(C.roof, 0.15), P2.shade(C.roof, -0.2), 0.3); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(P2.shade(C.roof, -0.35), 0.6); q.lineWidth = 0.8 * P.px;
    for (let i = 1; i < 7; i++) { q.beginPath(); q.moveTo(box.x0 + box.w * i / 7, box.y0); q.lineTo(box.x0 + box.w * i / 7, box.y1); q.stroke(); }
  });
  P.innerShade(DK, { alpha: 0.25, blurPx: 4 });
}
function paintTenderSide(P) {
  const { box } = P;
  P.gradient(P2.shade(C.locoGreen, 0.1), P2.shade(C.locoGreen, -0.3), 0.12); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y1 - box.h * 0.3, box.w + 2, box.h * 0.3 + 1); }, P2.mix(C.coal, C.ink, 0.35), { lip: 0.5, shadow: 0.6, rim: 0.2 });
  P.draw((q) => {
    q.fillStyle = P2.mix(C.ink, C.coal, 0.4);
    for (const bx of [0.2, 0.4, 0.62, 0.82]) { q.beginPath(); q.arc(box.x0 + box.w * bx, box.y0 + box.h * 0.1, box.h * 0.08, 0, 7); q.fill(); }
  });
  P.marks('dab', { color: P2.mix(C.coal, C.ink, 0.5), alpha: 0.4, size: 0.04, density: 1.6, region: { x0: box.x0, x1: box.x1, y0: box.y1 - box.h * 0.3, y1: box.y1 } });
  P.innerShade(DK, { alpha: 0.3, blurPx: 4 });
}
function paintRing(P) {
  const { box } = P;
  P.gradient(C.smoke, P2.mix(C.smoke, C.ridgeFar, 0.45), 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(P2.mix(C.smoke, C.ink, 0.35), 0.5); q.lineWidth = box.w * 0.05 * P.px; q.lineCap = 'round';
    q.beginPath();
    for (let a = 0; a <= 5.4; a += 0.25) {
      const r = box.w * (0.3 + a * 0.012), x = box.x0 + box.w / 2 + Math.cos(a) * r, y = box.y0 + box.h / 2 + Math.sin(a) * r;
      a === 0 ? q.moveTo(x, y) : q.lineTo(x, y);
    }
    q.stroke();
  });
  P.marks('dab', { color: P2.mix(C.smoke, C.ridgeFar, 0.5), alpha: 0.3, size: 0.05, density: 1.2 });
  P.innerShade(P2.mix(C.smoke, C.ink, 0.3), { alpha: 0.2, blurPx: 6 });
}

// ====================================================================================================================
export function buildTrainZone(H, zone, folk, ctx) {
  // ---- the looping line: two legs following the river's meander, connectors crossing it east and west --------------
  // north leg z = riverZ - 2.2 (north bank), south leg z = riverZ + 8.5 (the meadow bench), joined at x -32 / +14
  const CTRL = [];
  // west connector (going east along the south bank), south leg west->east
  CTRL.push([-32, riverZ(-32) + 2.0], [-30, riverZ(-30) + 7.5]);
  for (const x of [-24, -16, -8, 0, 8]) CTRL.push([x, riverZ(x) + 8.5]);
  CTRL.push([12, riverZ(12) + 6.0]);
  // east connector crossing north
  CTRL.push([14.5, riverZ(14.5) - 2.2]);
  // north leg east->west
  for (const x of [8, 0, -8, -16, -24]) CTRL.push([x, riverZ(x) - 2.2]);
  CTRL.push([-29, riverZ(-29) - 1.2]);
  // wrap for a closed loop
  const closed = [...CTRL, CTRL[0], CTRL[1], CTRL[2]];
  const line = P2.pathLine(closed, { step: 0.4 });
  const pts = line.pts;
  // arclength table (closed: the last point coincides with the first)
  const S = [0];
  for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = S[S.length - 1];

  function at(s) {
    s = ((s % total) + total) % total;
    let lo = 0, hi = S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m; else hi = m; }
    const k = (s - S[lo]) / Math.max(1e-6, S[hi] - S[lo]);
    const [x0, z0] = pts[lo], [x1, z1] = pts[Math.min(hi, pts.length - 1)];
    const x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
    let tx = x1 - x0, tz = z1 - z0; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return { x, z, tx, tz, y: heightAt(s) };
  }
  // height profile: gentle meadow grades, rising onto the two bridge decks near the river crossings.
  // find the two crossings: arclengths where the track is closest to the river centreline
  const crossings = [];
  {
    let prev = 1e9;
    for (let i = 0; i < pts.length; i++) {
      const d = Math.abs(pts[i][1] - riverZ(pts[i][0]));
      if (d < 1.6 && prev >= 1.6) crossings.push({ sStart: S[i] });
      if (d < 1.6) crossings[crossings.length - 1].sEnd = S[i];
      prev = d;
    }
  }
  const spans = crossings.map((cr) => (cr.sStart + cr.sEnd) / 2);
  // the line rides low embankments everywhere and rises onto the viaduct decks near the crossings
  function heightAt(s) {
    let h = 0.25;
    for (const sc of spans) {
      const dd = Math.min(Math.abs(s - sc), total - Math.abs(s - sc));
      const bump = 1 - smooth(3.2, 9, dd);   // 1 at the crossing, 0 beyond 9 units out
      h = Math.max(h, 0.25 + 1.55 * bump);
    }
    return h;
  }


  const SPEED = 4.4;
  const sAtT = (t) => ((t * SPEED) % total + total) % total;

  // ---- the viaducts: arched stone cards straddling each river crossing -----------------------------------------------
  const paintCoping = (P) => {   // the pale cap stones along the viaduct crown: sun-bleached, darker joints
    const { box } = P;
    P.gradient(P2.shade(C.stone, 0.4), P2.shade(C.stone, 0.1), 0.2); P.felt(0.5);
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.mix(C.stoneDk, C.ink, 0.2), 0.5); q.lineWidth = Math.max(0.8, 1.1 * P.px);
      for (let i = 1; i < 9; i++) { const x = box.x0 + box.w * i / 9; q.beginPath(); q.moveTo(x, box.y0 - 1); q.lineTo(x, box.y1 + 1); q.stroke(); }
    });
    P.innerShade(DK, { alpha: 0.2, blurPx: 3 });
  };
  const paintArch = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.stone, 0.12), P2.shade(C.stoneDk, -0.1), 0.2); P.felt(0.55);
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.mix(C.stoneDk, C.ink, 0.3), 0.5); q.lineWidth = Math.max(1, 0.03 * box.h * P.px / 6);
      for (let i = 1; i < 5; i++) { q.beginPath(); q.moveTo(box.x0 - 1, box.y0 + box.h * i / 5); q.lineTo(box.x1 + 1, box.y0 + box.h * i / 5); q.stroke(); }
    });
    P.layer((q) => {   // the arch rings
      q.fillStyle = P2.rgba(P2.mix(C.ink, C.waterDk, 0.4), 0.9);
      const nA = 3;
      for (let i = 0; i < nA; i++) {
        const cx = box.x0 + box.w * (0.18 + i * 0.32), cy = box.y0 + box.h * 0.08, r = box.w * 0.11;
        q.beginPath(); q.arc(cx, cy, r, Math.PI, 0, false);
        q.lineTo(cx + r, box.y0 - 1); q.lineTo(cx - r, box.y0 - 1); q.closePath(); q.fill();
      }
    }, null, { lip: 0, shadow: 0 });
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.shade(C.stone, 0.35), 0.8); q.lineWidth = 1.6 * P.px;
      const nA = 3;
      for (let i = 0; i < nA; i++) {
        const cx = box.x0 + box.w * (0.18 + i * 0.32), cy = box.y0 + box.h * 0.08, r = box.w * 0.11;
        q.beginPath(); q.arc(cx, cy, r, Math.PI, 0, false); q.stroke();
      }
    });
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y1 - box.h * 0.14, box.w + 2, box.h * 0.14 + 1); }, P2.mix(C.stone, C.meadow, 0.3), { lip: 0.5, shadow: 0.5, rim: 0.2 });
    P.marks('dab', { color: P2.mix(C.stone, C.grassDk, 0.4), alpha: 0.25, size: 0.06, density: 1 });
    P.innerShade(DK, { alpha: 0.32, blurPx: 5 });
  };
  const bridges = [];
  spans.forEach((sc, bi) => {
    // the crossing site: two arched walls along the track sides spanning the river band
    const pA = at(sc - 4.2), pB = at(sc + 4.2);
    const span = Math.hypot(pB.x - pA.x, pB.z - pA.z);
    const midX = (pA.x + pB.x) / 2, midZ = (pA.z + pB.z) / 2;
    const dirX = (pB.x - pA.x) / span, dirZ = (pB.z - pA.z) / span;
    const nX = -dirZ, nZ = dirX;
    const deckY = heightAt(sc);
    const wallH = deckY + 0.1;
    const big = bi === spans.length - 1 ? deckY > 1 : deckY > 1;   // both get arches; scale by height
    // one tall arched wall per side with REAL cut openings: the papercraft arch reads as light through stone.
    // wall coords: x along the span (0..span+1.6, centred), y up 0..wallH; the arch holes are local.
    const wL = span + 1.6;
    const wallPts = [[-wL / 2, 0], [wL / 2, 0], [wL / 2, wallH], [-wL / 2, wallH]];
    // arch hole shapes: two pointed arches cut through, proportions of the wall box
    const archHoles = [];
    for (const u of [0.32, 0.68]) {
      const ax = -wL / 2 + wL * u, aw = wL * 0.13, ah = wallH * 0.62, spring = wallH * 0.34;
      const hp = [];
      for (let k = 0; k <= 12; k++) {   // semicircle top, straight jambs, flipped to cut upward from the base
        const aa = Math.PI - (k / 12) * Math.PI;
        hp.push([ax + Math.cos(aa) * aw, spring + Math.sin(aa) * aw * 0.9]);
      }
      // close down the jambs to the base
      hp.push([ax - aw, spring], [ax - aw, 0.02], [ax + aw, 0.02], [ax + aw, spring]);
      archHoles.push(hp);
    }
    const wallYaw = Math.atan2(-dirZ, dirX);   // card +x runs along the track's direction of travel
    for (const side of [-0.62, 0.62]) {
      H.popup(wallPts, paintArch, {
        x: midX + nX * side, z: midZ + nZ * side,
        yaw: wallYaw,
        order: 5.3, sway: 0, res: 1.1, holes: archHoles, level: true,
      });
    }
    // stone piers standing in the water under the deck, on wide battered cutwater footings:
    // the footing reads as a dark stone raft at the waterline — the pier grows out of it rather than floating
    for (const u of [0.3, 0.7]) {
      const px = pA.x + (pB.x - pA.x) * u, pz = pA.z + (pB.z - pA.z) * u;
      const pw = 1.5, ph = deckY + 0.05;
      H.popup([[-pw / 2, 0], [pw / 2, 0], [pw / 2, ph], [-pw / 2, ph]], paintArch, {
        x: px, z: pz, yaw: Math.atan2(-dirZ, dirX), order: 5.25, sway: 0, res: 0.9, level: true,
      });
      // the cutwater: a pointed stone prow at the up-river face, wider than the pier
      const cw = [[-pw * 0.9, 0], [pw * 0.9, 0], [pw * 0.55, 0.62], [0, 1.0], [-pw * 0.55, 0.62]];
      H.popup(cw, paintArch, {
        x: px, z: pz, yaw: Math.atan2(-dirZ, dirX), order: 5.2, sway: 0, res: 0.8, height: 0.62, level: true,
      });
    }
    // the coping band: a pale flat stone card along the wall tops, wider than the wall — the viaduct's crown line
    {
      const copPts = [[-span / 2 - 1.0, 0], [span / 2 + 1.0, 0], [span / 2 + 1.0, 0.14], [-span / 2 - 1.0, 0.14]];
      for (const side of [-0.62, 0.62]) {
        H.popup(copPts, paintCoping, {
          x: midX + nX * side, z: midZ + nZ * side,
          yaw: wallYaw,
          order: 5.4, sway: 0, res: 0.7, height: 0.14, level: true,
        });
      }
    }
    bridges.push({ sc, midX, midZ });
  });

  // ---- the track ribbon: gravel bed + sleepers + rails printed once, rolled around the loop --------------------------
  const paintBed = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.gravel, 0.14), P2.shade(C.gravel, -0.18), 0.05); P.felt(0.5);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w * 0.1, box.h + 2); q.fillRect(box.x1 - box.w * 0.1 + 1, box.y0 - 1, box.w * 0.1 + 1, box.h + 2); },
      P2.mix(C.gravel, C.loam, 0.5), { lip: 0, shadow: 0, rim: 0 });
    for (const uy of [0.14, 0.39, 0.64, 0.89]) {
      P.layer((q) => { q.fillRect(box.x0 + box.w * 0.14, box.y0 + box.h * uy, box.w * 0.72, box.h * 0.075); },
        P2.mix(C.loam, C.ink, 0.35), { lip: 0.12, shadow: 0.3, rim: 0 });
    }
    for (const ux of [0.36, 0.64]) {
      P.layer((q) => { q.fillRect(box.x0 + box.w * (ux - 0.03), box.y0 - 1, box.w * 0.06, box.h + 2); },
        P2.mix(C.iron, C.ink, 0.3), { lip: 0.15, shadow: 0.3, rim: 0 });
      P.layer((q) => { q.fillRect(box.x0 + box.w * (ux - 0.009), box.y0 - 1, box.w * 0.022, box.h + 2); },
        P2.mix(P2.shade(C.iron, 0.5), C.rust, 0.2), { lip: 0, shadow: 0, rim: 0 });
    }
    P.innerShade(DK, { alpha: 0.12, blurPx: 4 });
  };
  {
    const STEP = 0.5, HW = 0.62;
    const N = Math.floor(total / STEP);
    const pos = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= N; i++) {
      const s = Math.min(total - 0.01, i * STEP);
      const p = at(s), nx = -p.tz, nz = p.tx;
      pos.set([p.x - nx * HW, p.y + 0.035, p.z - nz * HW, p.x + nx * HW, p.y + 0.035, p.z + nz * HW], i * 6);
      uv.set([0, s / 3.2, 1, s / 3.2], i * 4);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const mat = H.printed([[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], paintBed, { res: 1.2 })[0];
    mat.side = THREE.DoubleSide;
    mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.name = 'trackbed';
    H.scene.add(mesh);
  }

  // ---- the train: loco + tender + 3 coaches at 0.6 scale — 10-16 units total ------------------------------------------
  const K = 0.6;
  const PRINT = { ...H.cardOpts(0, -70), pxPerUnit: 44, effects: 1 };
  const trainG = new THREE.Group();
  H.scene.add(trainG);
  const fprint = (len, wid) => [[-len / 2, -wid / 2], [len / 2, -wid / 2], [len / 2, wid / 2], [-len / 2, wid / 2]];
  function buildLoco() {
    const node = prismShared(fprint(4.6 * K, 1.3 * K), {
      h: 1.35 * K, paper: H.paper, seed: seed(), thickness: 0.07, edgeWidth: 0.06,
      paints: { wall: [paintLocoSide, paintLocoEnd, paintLocoSide, paintLocoEnd], roof: paintLocoLid },
      print: PRINT, cacheKey: 'loco',
    });
    const chim = prismShared(fprint(0.26 * K, 0.26 * K), {
      h: 0.5 * K, paper: H.paper, seed: seed(), thickness: 0.05, edgeWidth: 0.05,
      paints: { wall: paintLocoEnd, roof: paintLocoLid }, print: PRINT, cacheKey: 'chimney',
    });
    chim.position.set(1.6 * K, 0.05, 0.26 * K);
    node.userData.top.add(chim);
    const cowPts = [[-0.5 * K, 0], [0.5 * K, 0], [0.2 * K, 0.5 * K], [-0.2 * K, 0.5 * K]];
    const cow = makeCard(cowPts, {
      paint: (P) => {
        P.gradient(C.locoRed, P2.shade(C.locoRed, -0.3), 0.1); P.felt(0.4);
        P.innerShade(DK, { alpha: 0.3, blurPx: 3 });
      },
      paper: H.paper, seed: seed(), thickness: 0.06, edgeWidth: 0.06, pxPerUnit: 44, effects: 1, back: 'mirror', folds: [],
    });
    cow.position.set(2.32 * K, -1.1 * K, 0.26 * K);
    cow.rotation.x = -0.5;
    node.userData.top.add(cow);
    return { node, len: 4.6 * K, chimLocal: [1.55 * K, 1.9 * K, 0.26 * K] };
  }
  function buildTender() {
    const node = prismShared(fprint(2.9 * K, 1.3 * K), {
      h: 1.2 * K, paper: H.paper, seed: seed(), thickness: 0.07, edgeWidth: 0.06,
      paints: { wall: paintTenderSide, roof: paintLocoLid },
      print: PRINT, cacheKey: 'tender',
    });
    return { node, len: 2.9 * K };
  }
  function buildCoach() {
    const node = prismShared(fprint(4.0 * K, 1.3 * K), {
      h: 1.25 * K, paper: H.paper, seed: seed(), thickness: 0.07, edgeWidth: 0.06,
      paints: { wall: [paintCoachSide, paintCoachEnd, paintCoachSide, paintCoachEnd], roof: paintCoachRoof },
      print: PRINT, cacheKey: 'coach',
    });
    return { node, len: 4.0 * K };
  }
  const vehicles = [];
  {
    const makes = [buildLoco, buildTender, buildCoach, buildCoach, buildCoach];
    const lens = makes.map((m) => m === buildLoco ? 4.6 * K : m === buildTender ? 2.9 * K : 4.0 * K);
    const defs = [];
    let acc = 0;
    makes.forEach((make, i) => {
      if (i === 0) acc = lens[0] / 2;
      else acc += lens[i - 1] / 2 + 0.2 + lens[i] / 2;
      defs.push({ make, lead: acc });
    });
    defs.forEach((d, vi) => {
      const v = d.make();
      const [, cz] = v.node.userData.centroid;
      const yawFrame = new THREE.Group();
      yawFrame.rotation.order = 'YXZ';
      const inner = new THREE.Group();
      inner.position.z = cz;
      inner.add(v.node);
      yawFrame.add(inner);
      const h = hinge(yawFrame, { at: new THREE.Vector3(0, 0.02, 0), yaw: 0, open: 1, size: 0.4 });
      trainG.add(h.group);
      vehicles.push({ h, yawFrame, inner, node: v.node, len: v.len, lead: d.lead, idx: vi, chim: v.chimLocal || null, phase: rng() * TAU });
    });
  }
  const loco = vehicles[0];

  // ---- smoke rings: a pool of annulus cards (a real cut hole), camera-facing, expanding as they rise -------------------
  const RING_OUT = [];
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU; RING_OUT.push([Math.cos(a) * 0.5, Math.sin(a) * 0.5]); }
  const RING_HOLE = [];
  for (let i = 20; i >= 0; i--) { const a = (i / 20) * TAU; RING_HOLE.push([Math.cos(a) * 0.26, Math.sin(a) * 0.26]); }
  const RING_MATS = H.printed(RING_OUT, paintRing, { res: 1, cross: true });
  const NR = 22;
  const rings = [];
  for (let i = 0; i < NR; i++) {
    const card = makeCard(RING_OUT, { materials: RING_MATS, holes: [RING_HOLE], folds: [] });
    const mesh = new THREE.Mesh(card.geometry, card.material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    trainG.add(mesh);
    rings.push({ mesh, born: -99, seed: rng() });
  }
  let ringHead = 0, lastPuff = -9;
  const _sp = new THREE.Vector3();
  function stackPos(t, out) {
    const sH = sAtT(t);
    const sp = at(sH - (loco.lead - 1.55 * K));
    out.set(sp.x, sp.y + 1.9 * K + 0.35, sp.z);
    return out;
  }

  // ---- the pines: cross-card clusters on the north slopes and the meadow edges ----------------------------------------
  function paintPine(P) {
    const { box } = P;
    P.gradient(P2.mix(C.pine, C.grass, 0.35), P2.mix(C.pineDk, C.ink, 0.2), 0.2); P.felt(0.5);
    for (let i = 0; i < 4; i++) P.layer((q) => {
      const y = box.y0 + box.h * (0.06 + i * 0.23), w = box.w * (0.92 - i * 0.19);
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.5 - w * 0.5, y + box.h * 0.1); q.lineTo(box.x0 + box.w * 0.5, y + box.h * 0.34); q.lineTo(box.x0 + box.w * 0.5 + w * 0.5, y + box.h * 0.1); q.closePath(); q.fill();
    }, i % 2 ? P2.mix(C.pine, C.ink, 0.15) : P2.mix(C.pine, C.grass, 0.45), { lip: 0.5, shadow: 0.8, rim: 0.3 });
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.44, box.y0 - 1, box.w * 0.12, box.h * 0.13 + 1); }, P2.shade(C.loam, -0.3), { lip: 0.3, shadow: 0.3, rim: 0 });
    P.marks('dab', { color: P2.shade(C.pine, 0.3), alpha: 0.3, size: 0.05, density: 1.2 });
    P.innerShade(DK, { alpha: 0.3, blurPx: 5 });
  }
  const PINE_PTS = [[-0.85, 0], [-0.34, 0.55], [-0.52, 0.68], [-0.14, 1.2], [-0.28, 1.32], [0, 2.05], [0.28, 1.32], [0.14, 1.2], [0.52, 0.68], [0.34, 0.55], [0.85, 0]];
  const PINE_MATS = H.printed(PINE_PTS, paintPine, { res: 0.8, cross: true });
  const noise = P2.tileNoise(256, 8, P2.rng(seed()));
  const nmask = (x, z) => noise[(Math.floor((z + 95) / 60 * 256) & 255) * 256 + (Math.floor((x + 48) / 80 * 256) & 255)];
  let pineN = 0;
  for (let tries = 0; tries < 900 && pineN < 95; tries++) {
    const x = -44 + rng() * 68, z = -86 + rng() * 32;
    if (line.dist(x, z) < 2.4) continue;
    if (Math.abs(z - riverZ(x)) < 2.2) continue;   // out of the river
    const north = z < riverZ(x) - 1 ? 1 : 0.45;
    if (rng() > north * (0.3 + 0.9 * nmask(x, z))) continue;
    const sc = 1.0 + rng() * 1.1;
    H.popup(PINE_PTS, null, { x, z, cross: true, materials: PINE_MATS, scale: sc, order: 6.5 + rng() * 0.4, sway: 0.25, res: 0.7 });
    pineN++;
  }

  // ---- meadow flower drifts: small bright cross cards scattered in the south meadow -----------------------------------
  const FLOWER_PTS = P2.roughen(P2.shape.mound(rng, { w: 0.34, h: 0.3, lobes: 4 }), rng, { amp: 0.015 });
  const paintFlower = (v) => (P) => {
    const { box } = P;
    P.gradient(P2.mix(C.grass, C.meadow, 0.5), P2.mix(C.grassDk, C.loam, 0.2), 0.2); P.felt(0.5);
    P.draw((q) => {
      const cols = v ? [C.gold, C.cream, C.locoRed] : [C.cream, C.gold];
      for (let i = 0; i < 5; i++) {
        q.fillStyle = cols[i % cols.length];
        q.beginPath(); q.arc(box.x0 + box.w * (0.15 + 0.17 * i), box.y0 + box.h * (0.25 + 0.2 * ((i * 3) % 2)), box.w * 0.09, 0, 7); q.fill();
      }
    });
    P.innerShade(DK, { alpha: 0.2, blurPx: 3 });
  };
  const FLOWER_MATS = [0, 1].map((v) => H.printed(FLOWER_PTS, paintFlower(v), { res: 0.8, cross: true }));
  let flowerN = 0;
  for (let tries = 0; tries < 500 && flowerN < 110; tries++) {
    const x = -42 + rng() * 62, z = riverZ(0) + 4 + rng() * 12 + (x * 0.02);
    if (z < riverZ(x) + 2.4 || z > -52) continue;
    if (line.dist(x, z) < 1.5) continue;
    H.popup(FLOWER_PTS, null, { x, z, cross: true, materials: FLOWER_MATS[flowerN % 2], scale: 0.9 + rng() * 1.2, order: 5.9, sway: 0.3, res: 0.7 });
    flowerN++;
  }
  // (grass texture here is fill5_meadow's blade-fan tufts — the lumpy cross mounds read as debris)

  // ---- the station: a platform card + house + signal on the south leg at x ~0 -------------------------------------------
  const sStation = (() => {
    let best = 0, bd = 1e9;
    for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - 0, pts[i][1] - (riverZ(0) + 8.5)); if (d < bd) { bd = d; best = i; } }
    return S[best];
  })();
  const pSt = at(sStation);
  const snX = -pSt.tz, snZ = pSt.tx;   // track normal; the platform on the meadow side (south: away from the river)
  const sSide = snZ > 0 ? 1 : -1;
  const platX = pSt.x + snX * sSide * 1.6, platZ = pSt.z + snZ * sSide * 1.6;
  const platYaw = Math.atan2(pSt.tx, pSt.tz) - Math.PI / 2;
  const paintPlat = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.gravel, 0.12), P2.shade(C.gravel, -0.15), 0.2); P.felt(0.55);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2 + 1); }, P2.mix(C.loam, C.stone, 0.4), { lip: 0.5, shadow: 0.4, rim: 0.2 });
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.mix(C.loam, C.ink, 0.4), 0.55); q.lineWidth = 1 * P.px;
      for (let i = 0; i < 12; i++) { const x = box.x0 + box.w * (i + 0.5) / 12; q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y0 + box.h * 0.2); q.stroke(); }
    });
    P.innerShade(DK, { alpha: 0.25, blurPx: 4 });
  };
  // the platform: a low long box card facing the track
  H.popup([[-4.4, 0], [4.4, 0], [4.4, 0.55], [-4.4, 0.55]], paintPlat, { x: platX, z: platZ, yaw: platYaw, order: 6.8, sway: 0 });
  // the station house behind it: a boxFold cottage with golden windows
  const paintHouseFront = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.coachCream, 0.15), P2.shade(C.coachCream, -0.1), 0.12); P.felt(0.5);
    for (const wx of [0.25, 0.72]) P.layer((q) => {
      q.fillRect(box.x0 + box.w * (wx - 0.08), box.y0 + box.h * 0.45, box.w * 0.16, box.h * 0.3);
    }, C.gold, { lip: 0.5, shadow: 0.7, rim: 0.3 });
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 - 1, box.w * 0.16, box.h * 0.42); }, P2.mix(C.loam, C.ink, 0.25), { lip: 0.4, shadow: 0.6, rim: 0 });
    P.innerShade(DK, { alpha: 0.25, blurPx: 5 });
  };
  const paintGableS = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.coachCream, 0.1), P2.shade(C.coachCream, -0.14), 0.12); P.felt(0.5);
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.4, box.y0 + box.h * 0.42, box.w * 0.2, box.h * 0.3); }, C.gold, { lip: 0.5, shadow: 0.7, rim: 0.3 });
    P.innerShade(DK, { alpha: 0.25, blurPx: 5 });
  };
  const paintRoofS = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.cab, 0.1), P2.shade(C.cab, -0.3), 0.3); P.felt(0.5);
    P2.scallopTiles(P, { x0: box.x0 - 1, x1: box.x1 + 1, y0: box.y0 - 1, y1: box.y1 + 1 }, { color: C.cab, rows: 5 });
    P.innerShade(P2.shade(C.cab, -0.5), { alpha: 0.3, blurPx: 4 });
  };
  // simple cross-fold house: front + roof cards as popups (cheaper than boxFold at this scale)
  const houseX = platX + snX * sSide * 2.6, houseZ = platZ + snZ * sSide * 2.6;
  const HW = 3.0, HH = 1.5;
  H.popup([[-HW / 2, 0], [HW / 2, 0], [HW / 2, HH], [HW * 0.28, HH + 0.8], [-HW * 0.28, HH + 0.8], [-HW / 2, HH]], paintHouseFront, {
    x: houseX, z: houseZ, yaw: platYaw, cross: 'half', order: 6.9, sway: 0, scale: 1.4,
    second: { pts: [[-HW / 2, 0], [HW / 2, 0], [HW / 2, HH], [0, HH + 0.8], [-HW / 2, HH]], paint: paintGableS },
  });

  // ---- the level crossing: posts + a striped barrier west of the station ------------------------------------------------
  const sCross = sStation - 14;
  const pCr = at((sCross + total) % total);
  const cnX = -pCr.tz, cnZ = pCr.tx;
  const postPaint = (P) => {
    const { box } = P;
    P.gradient(C.cream, P2.shade(C.cream, -0.2), 0.1); P.felt(0.4);
    for (let i = 0; i < 3; i++) P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * (0.2 + i * 0.28), box.w + 2, box.h * 0.12); }, C.locoRed, { lip: 0.3, shadow: 0.4, rim: 0 });
    P.innerShade(DK, { alpha: 0.25, blurPx: 3 });
  };
  const POST_PTS = [[-0.07, 0], [0.07, 0], [0.07, 1.4], [-0.07, 1.4]];
  const barriers = [];
  for (const side of [-1, 1]) {
    const bx = pCr.x + cnX * side * 1.3, bz = pCr.z + cnZ * side * 1.3;
    const hh = H.popup(POST_PTS, postPaint, { x: bx, z: bz, cross: true, order: 7.0, sway: 0.05 });
    // the striped arm: a slender card hinged at the post top, swinging down as the train nears
    const armCard = makeCard([[0, -0.05], [1.9, -0.05], [1.9, 0.1], [0, 0.1]], {
      paint: (P) => {
        const { box } = P;
        P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.1); P.felt(0.4);
        for (let i = 0; i < 5; i++) if (i % 2 === 0) P.layer((q) => { q.fillRect(box.x0 + box.w * i / 5, box.y0 - 1, box.w / 5, box.h + 2); }, C.locoRed, { lip: 0.3, shadow: 0.3, rim: 0 });
        P.innerShade(DK, { alpha: 0.25, blurPx: 3 });
      },
      paper: H.paper, seed: seed(), thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 44, effects: 1, back: 'mirror', folds: [],
    });
    const armPivot = new THREE.Group();
    armPivot.position.set(0.02, 1.25, 0.06);
    armPivot.add(armCard);
    armPivot.rotation.z = side > 0 ? -1.1 : -1.1;
    armPivot.rotation.y = Math.atan2(pCr.tx, pCr.tz) + (side > 0 ? 0 : Math.PI);
    hh.group.children[0].add(armPivot);
    barriers.push({ pivot: armPivot, side });
  }

  // ---- folk: the station master, waiting passengers on the platform, a farmer and his rows ------------------------------
  folk.add(platX - pSt.tx * 1.5, platZ - pSt.tz * 1.5, { y: 0.55, yaw: platYaw + Math.PI, kind: 'town' });   // the station master
  folk.add(platX + pSt.tx * 0.5, platZ + pSt.tz * 0.5, { y: 0.55, yaw: platYaw + Math.PI, kind: 'town' });
  folk.add(platX + pSt.tx * 2.2, platZ + pSt.tz * 2.2, { y: 0.55, yaw: platYaw + Math.PI * 0.9, kind: 'child' });
  folk.add(houseX + 1.2, houseZ + 0.8, { y: 0, yaw: -0.8, kind: 'town' });
  // a passenger pacing the platform
  folk.add(platX, platZ, {
    y: 0.55, kind: 'town',
    path: { pts: [[platX - pSt.tx * 3.4, platZ - pSt.tz * 3.4], [platX + pSt.tx * 3.4, platZ + pSt.tz * 3.4]], speed: 0.55, pause: 1.6 },
  });
  // the farmer walking his rows in the west meadow
  folk.add(-26, -62, {
    kind: 'town', yaw: 0.6,
    path: { pts: [[-28, -61], [-22, -64], [-25, -67.5], [-30, -64.5]], speed: 0.8, pause: 1.2 },
  });
  // a child watching the train from the meadow edge
  folk.add(8, -63, { kind: 'child', yaw: -2.4 });
  folk.add(9.2, -63.5, { kind: 'town', yaw: -2.2 });

  // ---- mist banks low in the valley mouths ----------------------------------------------------------------------------
  const paintMistV = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.foam, 0.1), P2.mix(C.ridgeFar, C.foam, 0.5), 0.4); P.felt(0.5);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, P2.mix(C.ridgeFar, C.foam, 0.6), { lip: 0, shadow: 0, rim: 0 });
    P.innerShade(P2.mix(C.ridgeFar, C.grassDk, 0.4), { alpha: 0.16, blurPx: 14 });
  };
  for (const [mx, mz, mw, mh, yw] of [[-38, -80, 14, 1.5, 0.1], [18, -79, 12, 1.4, -0.12], [-8, -56, 16, 1.3, 0.02]]) {
    H.popup(P2.shape.mound(rng, { w: mw, h: mh, lobes: 8, depth: 0.1 }), paintMistV, { x: mx, z: mz, yaw: yw, order: 6.0, sway: 0.08, res: 0.7 });
  }

  function update(dt, t) {
    const sHead = sAtT(t);
    for (const v of vehicles) {
      const sC = sHead - v.lead;
      const half = v.len * 0.42;
      const pF = at(sC + half), pR = at(sC - half);
      const mx = (pF.x + pR.x) / 2, mz = (pF.z + pR.z) / 2, my = (pF.y + pR.y) / 2;
      v.h.group.position.set(mx, my + 0.06, mz);
      const dx = pF.x - pR.x, dz = pF.z - pR.z, dy = pF.y - pR.y;
      v.yawFrame.rotation.y = -Math.atan2(dz, dx);
      const horiz = Math.hypot(dx, dz) || 1;
      v.yawFrame.rotation.z = -Math.atan2(dy, horiz);
      v.yawFrame.rotation.x = Math.sin(t * 2.1 + v.phase) * 0.012;
    }
    // steam rings off the stack: faster on the bridges
    const sMid = sHead - loco.lead;
    const nearBridge = spans.some((sc) => Math.min(Math.abs(sMid - sc), total - Math.abs(sMid - sc)) < 7);
    const rate = nearBridge ? 0.34 : 0.55;
    if (t - lastPuff > rate) {
      lastPuff = t;
      const r = rings[ringHead++ % NR];
      r.born = t;
      stackPos(t, _sp);
      r.x = _sp.x; r.y = _sp.y; r.z = _sp.z;
    }
    for (const r of rings) {
      const age = t - r.born;
      if (age < 0 || age > 3.4) { r.mesh.visible = false; continue; }
      r.mesh.visible = true;
      const u = age / 3.4;
      const drift = u * 2.2;
      r.mesh.position.set(
        r.x - drift * 0.55 + Math.sin(r.seed * 9 + u * 4) * 0.2,
        r.y + u * 3.1,
        r.z - drift * 0.2 + Math.cos(r.seed * 7 + u * 3) * 0.16,
      );
      const sc = (0.3 + u * 1.7) * (1 - smooth(0.86, 1, u)) * 0.62;
      r.mesh.scale.setScalar(Math.max(0.001, sc * 1.05));
      r.mesh.quaternion.copy(H.camera.quaternion);
      r.mesh.rotateZ(r.seed * TAU + u * 1.4);
    }
    // the crossing barriers: down while the train is near the crossing
    const dd = Math.min(Math.abs(sHead - ((sCross + total) % total)), total - Math.abs(sHead - ((sCross + total) % total)));
    const down = 1 - smooth(10, 18, dd);
    for (const b of barriers) {
      b.pivot.rotation.z = -1.1 + down * 1.1;
    }
  }

  function reset() {
    lastPuff = -9;
    for (const r of rings) { r.born = -99; r.mesh.visible = false; }
  }

  return { update, reset };
}

// zone_turtle.js — the turtle ship battle of the wide world (west-central sea): the armored roofed turtle ship
// with a small fleet of wooden panokseon exchanging cannon fire with the enemy squadron. Muzzle flash cards
// blink, paper smoke puffs drift, confetti splashes land around the hulls, gentle wake ribbons trail the
// ships as they heel and rock. Idioms copied from chapters/04_turtle/{turtle,naval,war}.js, re-tabled for
// the ambient world clock (continuous volleys, no film timeline).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge, crossCard } from 'papercraft/lib/paperkit-3d.js';

const TAU = Math.PI * 2;
const FLAT = -Math.PI / 2 + 0.01;
const CYCLE = 12;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const rng = P2.rng(4100);

// palette (04_turtle)
const C = {
  wood: '#7d5a38', woodDark: '#59402a', woodDeep: '#42311f', woodLight: '#a07b4d',
  roof: '#474c4e', roofDark: '#31363a', gold: '#e0a94e', goldDeep: '#b57f2e', brass: '#c98f3c',
  enemy: '#38332c', enemyDark: '#241f18', enemyBand: '#a8643c',
  canvas: '#e9dfc4', canvasShade: '#cbbd99', red: '#b8452c', cream: '#efe6d2',
  foam: '#f0e8d5', seaLight: '#6d9aa5', seaDeep: '#385e6e', ink: '#2b2620', orange: '#e2703a',
  smoke: ['#f1ebdf', '#e6e2d8', '#d3d3cb', '#e9dcc6'],
};

// ---- prints (04_turtle/turtle.js verbatim, trimmed to what the miniature reads) -----------------------------------
function paintHullPanok(P) {
  const { box } = P;
  P.gradient(C.wood, C.woodDark, 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2 + 1); }, C.woodDeep, { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.68, box.w + 2, box.h * 0.13); }, C.woodLight, { lip: 0.5, shadow: 0.5, rim: 0.3 });
  P.draw((q) => { q.strokeStyle = P2.rgba(C.woodDeep, 0.45); q.lineWidth = 0.9 * P.px; for (let y = 0.3; y < 0.68; y += 0.13) { q.beginPath(); q.moveTo(box.x0 - 1, box.y0 + box.h * y); q.lineTo(box.x1 + 1, box.y0 + box.h * y); q.stroke(); } });
  P.marks('rivet', { color: C.ink, alpha: 0.45, size: 0.06, density: 1.3 });
  P.innerShade(C.ink, { alpha: 0.28, blurPx: 7 });
}
function paintHullTurtle(P) {
  const { box } = P;
  P.gradient(P2.mix(C.wood, C.ink, 0.25), C.woodDeep, 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2 + 1); }, P2.mix(C.ink, C.woodDeep, 0.4), { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.62, box.w + 2, box.h * 0.16); }, C.red, { lip: 0.5, shadow: 0.5, rim: 0.2 });
  P.marks('rivet', { color: C.ink, alpha: 0.5, size: 0.07, density: 1.5 });
  P.marks('hatch', { color: C.brass, alpha: 0.25, size: 0.1, angle: 0.8, width: 1.1, density: 0.8 });
  P.innerShade(C.ink, { alpha: 0.32, blurPx: 7 });
}
function paintHullEnemy(P) {
  const { box } = P;
  P.gradient(P2.mix(C.enemy, '#6a8090', 0.3), C.enemyDark, 0.15); P.felt(0.55);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2 + 1); }, P2.mix(C.enemyDark, C.ink, 0.5), { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.66, box.w + 2, box.h * 0.14); }, C.enemyBand, { lip: 0.5, shadow: 0.5, rim: 0 });
  P.marks('rivet', { color: '#141210', alpha: 0.55, size: 0.06, density: 1.4 });
  P.innerShade('#141210', { alpha: 0.34, blurPx: 7 });
}
function paintDeckWood(P) {
  const { box, pts } = P, x1 = box.x1, W = box.h;
  P.gradient(P2.shade(C.wood, 0.18), C.wood, 0.3); P.felt(0.5);
  P.draw((q) => {
    q.lineWidth = 0.07; q.strokeStyle = P2.rgba(C.cream, 0.55);
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
    q.strokeStyle = P2.rgba(C.woodDeep, 0.5); q.lineWidth = 0.045;
    for (let x = box.x0 + 0.5; x < x1 - 0.4; x += 0.5) { q.beginPath(); q.moveTo(x, 0.2); q.lineTo(x, W - 0.2); q.stroke(); }
  });
  P.innerShade(C.ink, { alpha: 0.24, blurPx: 7 });
}
function paintDeckEnemy(P) {
  const { box, pts } = P, W = box.h;
  P.gradient(P2.mix(C.enemy, C.enemyBand, 0.15), C.enemy, 0.3); P.felt(0.5);
  P.draw((q) => {
    q.lineWidth = 0.07; q.strokeStyle = P2.rgba(C.enemyBand, 0.7);
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
  });
  P.innerShade('#141210', { alpha: 0.3, blurPx: 7 });
}
function paintTurtleRoof(P) {
  const { box, pts } = P, x0 = box.x0, x1 = box.x1, W = box.h;
  P.gradient(C.roof, C.roofDark, 0.25); P.felt(0.55);
  P.draw((q) => {
    const rh = W / 5.2, rw = 0.62;
    for (let row = 0; row < 5; row++) {
      const y = row * rh + rh * 0.5, off = (row % 2) * rw * 0.5;
      for (let x = x0 - rw; x < x1 + rw; x += rw) {
        const cx = x + off + rw * 0.5;
        q.fillStyle = row % 2 ? P2.rgba(P2.shade(C.roof, 0.08), 0.9) : P2.rgba(P2.shade(C.roof, -0.08), 0.9);
        q.beginPath();
        q.moveTo(cx, y - rh * 0.42); q.lineTo(cx + rw * 0.46, y); q.lineTo(cx, y + rh * 0.42); q.lineTo(cx - rw * 0.46, y);
        q.closePath(); q.fill();
        q.strokeStyle = P2.rgba(C.ink, 0.55); q.lineWidth = 0.5 * P.px; q.stroke();
        q.strokeStyle = P2.rgba(C.brass, 0.5); q.lineWidth = 0.7 * P.px;
        q.beginPath(); q.moveTo(cx - rw * 0.46, y); q.lineTo(cx, y - rh * 0.42); q.lineTo(cx + rw * 0.46, y); q.stroke();
      }
    }
    q.strokeStyle = P2.rgba(C.ink, 0.7); q.lineWidth = 0.07;
    q.beginPath(); q.moveTo(x0 + 0.2, W * 0.5); q.lineTo(x1 - 0.2, W * 0.5); q.stroke();
    q.fillStyle = P2.rgba(C.brass, 0.85);
    for (let x = x0 + 0.6; x < x1 - 0.5; x += 0.75) { q.beginPath(); q.moveTo(x, W * 0.5 - 0.09); q.lineTo(x + 0.12, W * 0.5); q.lineTo(x, W * 0.5 + 0.09); q.closePath(); q.fill(); }
    for (let x = x0 + 0.7; x < x1 - 0.6; x += 0.85) for (const yy of [0.12, 0.88]) {
      q.fillStyle = P2.rgba(C.ink, 0.85); q.fillRect(x, W * yy - 0.09, 0.2, 0.18);
      q.strokeStyle = P2.rgba(C.brass, 0.6); q.lineWidth = 0.4 * P.px; q.strokeRect(x, W * yy - 0.09, 0.2, 0.18);
    }
    q.lineWidth = 0.08; q.strokeStyle = P2.rgba(C.brass, 0.75);
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
  });
  P.innerShade('#10100e', { alpha: 0.3, blurPx: 8 });
}
const DRAGON_PTS = [
  [-1.9, 0], [-1.2, 0.02], [-0.7, 0.12], [-0.3, 0.3], [-0.1, 0.55], [0.02, 0.86], [0.14, 0.6], [0.3, 0.78], [0.42, 0.62],
  [0.5, 0.5], [0.85, 0.46], [1.0, 0.34], [0.72, 0.24], [0.82, 0.1], [0.56, 0.02], [0.34, -0.08], [0.05, -0.03], [-0.3, 0.1], [-0.8, 0], [-1.3, -0.08],
];
function paintDragon(P) {
  const { box } = P;
  P.gradient(C.gold, C.goldDeep, 0.2); P.felt(0.5);
  P.layer((q) => { q.beginPath(); q.moveTo(0.3, 0.06); q.lineTo(0.7, 0.09); q.lineTo(0.62, 0.2); q.lineTo(0.42, 0.14); q.closePath(); q.fill(); }, P2.mix(C.red, C.ink, 0.4), { lip: 0.4, shadow: 0.5 });
  P.draw((q) => {
    q.fillStyle = C.ink; q.beginPath(); q.arc(0.38, 0.4, 0.045, 0, 7); q.fill();
    q.fillStyle = P2.rgba(C.cream, 0.9); q.beginPath(); q.arc(0.375, 0.41, 0.018, 0, 7); q.fill();
    q.strokeStyle = P2.rgba(C.ink, 0.65); q.lineWidth = 1.1 * P.px; q.lineCap = 'round';
    q.beginPath(); q.moveTo(0.28, 0.47); q.quadraticCurveTo(0.42, 0.52, 0.52, 0.45); q.stroke();
  });
  P.innerShade(P2.shade(C.goldDeep, -0.5), { alpha: 0.28, blurPx: 5 });
}
function paintSail(P) {
  const { box } = P;
  P.gradient(P2.shade(C.canvas, 0.12), C.canvasShade, 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.62, box.w + 2, box.h * 0.1); }, C.red, { lip: 0.4, shadow: 0.5, rim: 0.2 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba(P2.shade(C.canvasShade, -0.25), 0.5); q.lineWidth = 0.7 * P.px;
    for (let y = 0.18; y < 0.6; y += 0.14) { q.beginPath(); q.moveTo(box.x0 - 1, box.y0 + box.h * y); q.lineTo(box.x1 + 1, box.y0 + box.h * y); q.stroke(); }
  });
  P.innerShade(P2.shade(C.canvasShade, -0.5), { alpha: 0.26, blurPx: 6 });
}
function paintSailEnemy(P) {
  const { box } = P;
  P.gradient(P2.mix(C.canvas, C.enemyBand, 0.12), P2.shade(C.canvasShade, -0.15), 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.3, box.w + 2, box.h * 0.09); }, P2.mix(C.enemy, C.ink, 0.3), { lip: 0.4, shadow: 0.5, rim: 0.2 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.68, box.w + 2, box.h * 0.09); }, P2.mix(C.enemy, C.ink, 0.3), { lip: 0.4, shadow: 0.5, rim: 0 });
  P.innerShade(P2.mix(C.enemyDark, C.ink, 0.4), { alpha: 0.28, blurPx: 6 });
}
function paintMastWood(P) {
  const { box } = P;
  P.gradient(C.wood, C.woodDark, 0.3); P.felt(0.4);
  P.layer((q) => { q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.82, box.w * 0.5, 0, 7); q.fill(); }, C.woodLight, { lip: 0.8, shadow: 0.8 });
  P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 });
}
function paintFlag(P) {
  const { box } = P;
  P.gradient(P2.shade(C.cream, 0.1), P2.shade(C.cream, -0.08), 0.2); P.felt(0.4);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.24); }, C.red, { lip: 0.5, shadow: 0.5, rim: 0 });
  P.innerShade(P2.shade(C.cream, -0.5), { alpha: 0.24, blurPx: 4 });
}
function paintFlagEnemy(P) {
  const { box } = P;
  P.gradient(P2.mix(C.enemy, C.ink, 0.2), C.enemyDark, 0.2); P.felt(0.4);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.24); }, C.enemyBand, { lip: 0.5, shadow: 0.5, rim: 0 });
  P.innerShade('#141210', { alpha: 0.26, blurPx: 4 });
}
function paintWakeFoam(P) {
  const { box } = P;
  P.gradient('#fdfaf2', C.foam, 0); P.felt(0.5);
  P.layer((q) => { for (let i = 0; i < 26; i++) { const t = Math.pow(i / 26, 1.2), x = box.x0 + box.w * (0.5 + 0.34 * Math.sin(i * 2.3)), y = box.y0 + box.h * t, r = box.w * (0.08 + 0.1 * Math.sin(i * 1.7) ** 2); q.lineWidth = 2.0 * P.px; q.beginPath(); q.arc(x, y, r, 0.4, 4.2); q.stroke(); } }, C.seaLight, { lip: 0, shadow: 0, rim: 0, alpha: 0.45 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.05); }, C.foam, { lip: 0, shadow: 0, rim: 0, alpha: 0.9 });
  P.marks('dab', { color: C.seaLight, alpha: 0.16, size: 0.07, density: 1.0 });
  P.innerShade(C.seaDeep, { alpha: 0.14, blurPx: 8 });
}
// war prints (04_turtle/war.js)
function burstPts(R, r, n, rr) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2, k = i % 2 ? r : R, w = 0.85 + 0.3 * rr(); const x = Math.cos(a) * k * w, y = Math.sin(a) * k * w * 0.9 + R * 0.78; out.push([x, Math.max(0, y)]); }
  return out;
}
function paintFlash(P) {
  const { box } = P, cx = (box.x0 + box.x1) / 2, cy = box.y0 + box.h * 0.45, R = box.w * 0.5;
  P.gradient('#ffd56a', '#f08a3a', 0.2); P.felt(0.5);
  P.layer((q) => { q.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, k = i % 2 ? 0.3 : 0.6, x = cx + Math.cos(a) * R * k, y = cy + Math.sin(a) * R * k; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath(); q.fill(); }, '#fff4d0', { lip: 0.8, shadow: 0.8, rim: 0.3 });
  P.glow((q) => { q.beginPath(); q.arc(cx, cy, R * 0.34, 0, 7); q.fill(); });
  P.innerShade('#7a2a12', { alpha: 0.2, blurPx: 6 });
}
function paintSplash(P) {
  const { box } = P, cx = (box.x0 + box.x1) / 2, cy = box.y0 + box.h * 0.45, R = box.w * 0.5;
  P.gradient(C.foam, '#cfd9da', 0.2); P.felt(0.6);
  P.layer((q) => { q.beginPath(); for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU, k = i % 2 ? 0.3 : 0.62, x = cx + Math.cos(a) * R * k, y = cy + Math.sin(a) * R * k * 0.9; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath(); q.fill(); }, '#fdf9ee', { lip: 1, shadow: 1, rim: 0.4 });
  P.layer((q) => { q.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU + 0.2, k = i % 2 ? 0.12 : 0.33, x = cx + Math.cos(a) * R * k, y = cy + Math.sin(a) * R * k * 0.9; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath(); q.fill(); }, '#ffffff', { lip: 1, shadow: 1, rim: 0.3 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba(C.seaLight, 0.55); q.lineWidth = 1.3 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.1; q.beginPath(); q.moveTo(cx + Math.cos(a) * R * 0.66, cy + Math.sin(a) * R * 0.6); q.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.8); q.stroke(); }
  });
  P.innerShade('#5d7076', { alpha: 0.22, blurPx: 10 });
}
function paintBoom(P) {
  const { box } = P, cx = (box.x0 + box.x1) / 2, cy = box.y0 + box.h * 0.45, R = box.w * 0.5;
  P.gradient('#e8dcc2', '#c9a06a', 0.2); P.felt(0.6);
  P.layer((q) => { q.beginPath(); for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU, k = i % 2 ? 0.3 : 0.62, x = cx + Math.cos(a) * R * k, y = cy + Math.sin(a) * R * k * 0.9; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath(); q.fill(); }, '#f0b14a', { lip: 1, shadow: 1, rim: 0.4 });
  P.layer((q) => { q.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU + 0.2, k = i % 2 ? 0.12 : 0.33, x = cx + Math.cos(a) * R * k, y = cy + Math.sin(a) * R * k * 0.9; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath(); q.fill(); }, '#f8eed8', { lip: 1, shadow: 1, rim: 0.3 });
  P.innerShade('#7a2a12', { alpha: 0.25, blurPx: 10 });
}

// ---- shared-print builders (04_turtle/naval.js verbatim mechanics) ------------------------------------------------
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
    let lid = null;
    lid = new THREE.Group(); lid.position.set(0, h, thickness * 0.6);
    const pts = fp.map(([x, z]) => [x, -z]);
    lid.add(cardM(pts, `${cacheKey}:lid`, { ...base, seed: seed + 97, paint: pick(paints.roof, 0), folds: ['bottom'] }));
    const top = new THREE.Group(); top.rotation.x = Math.PI / 2; top.position.set(cx, -cz, thickness * 0.6);
    lid.add(top); g.userData.top = top;
    body.add(lid);
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    g.userData.follow = (p) => {
      const e = sm(0.15, 0.75, p), e2 = sm(0.55, 0.95, p);
      for (const [j, d, f] of joints) { j.rotation.y = f + (d - f) * e; if (f) j.position.z = -thickness * 1.3 * (1 - e); }
      if (lid) lid.rotation.x = -(Math.PI / 2) * e2;
    };
    g.userData.follow(1);
    g.userData.footprint = fp;
    g.userData.centroid = [cx, cz];
    return g;
  }
  const MAST_MATS = new Map();
  const mastShared = (pts, key, opts) => {
    const hit = MAST_MATS.get(key);
    const grp = hit ? crossCard(pts, { ...opts, materials: hit }) : crossCard(pts, opts);
    if (!hit) MAST_MATS.set(key, grp.children[0].material);
    return grp;
  };
  return { cardM, prismShared, mastShared };
}

// ---- wake ribbons (04_turtle/naval.js makeWake, verbatim mechanics) -----------------------------------------------
function makeWake(H, wakeMat, s, { WAKE_N = 22, y = 0.035 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(WAKE_N * 2 * 3), uv = new Float32Array(WAKE_N * 2 * 2), idx = [];
  for (let i = 0; i < WAKE_N; i++) {
    const v = (i / (WAKE_N - 1)) * 5;
    uv.set([-1.4, v, 1.4, v], i * 4);
    if (i < WAKE_N - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const nrm = new Float32Array(WAKE_N * 2 * 3);
  for (let i = 0; i < WAKE_N * 2; i++) nrm[i * 3 + 1] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  const mesh = new THREE.Mesh(geo, wakeMat);
  mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'wake';
  H.scene.add(mesh);
  const buf = [];
  const halfW = (u) => lerp(0.5, s.len * 0.34, u) * 0.5 * (1 - smooth(0.55, 1, u));
  const at = (f) => {
    const i = Math.min(Math.max(0, buf.length - 2), Math.max(0, Math.floor(f))), k = Math.min(1, Math.max(0, f - i));
    const a = buf[Math.min(i, buf.length - 1)], b = buf[Math.min(i + 1, buf.length - 1)];
    return [lerp(a.x, b.x, k), lerp(a.z, b.z, k)];
  };
  return {
    mesh,
    step(sternX, sternZ) {
      if (!buf.length || Math.hypot(sternX - buf[0].x, sternZ - buf[0].z) > 0.5) {
        buf.unshift({ x: sternX, z: sternZ });
        if (buf.length > WAKE_N) buf.pop();
      } else { buf[0].x = sternX; buf[0].z = sternZ; }
    },
    draw(K) {
      const n = buf.length;
      if (n < 2 || K <= 0.001) { mesh.visible = false; return; }
      mesh.visible = true;
      const e = Math.min(n - 1, K * (WAKE_N - 1));
      for (let i = 0; i < WAKE_N; i++) {
        const f = Math.min(i, e), u = Math.min(1, i / Math.max(1, e));
        const [x, z] = at(f);
        const [x2, z2] = at(Math.min(f + 1, n - 1)), [x0, z0] = at(Math.max(0, f - 1));
        let dx = x2 - x0, dz = z2 - z0;
        const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        const taper = i <= e ? Math.min(1, e - i + 1) : 0;
        const ww = Math.max(0.0001, halfW(u) * Math.min(1, taper));
        const o = i * 6;
        pos[o] = x - dz * ww; pos[o + 1] = y; pos[o + 2] = z + dx * ww;
        pos[o + 3] = x + dz * ww; pos[o + 4] = y; pos[o + 5] = z - dx * ww;
      }
      geo.attributes.position.needsUpdate = true;
    },
    reset() { buf.length = 0; mesh.visible = false; },
  };
}

// ---- paper smoke puffs (04_turtle/naval.js makePuffs, verbatim) ---------------------------------------------------
function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d8d2c6'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
  for (let a = 0; a <= 9.5; a += 0.2) { const r = (0.08 + a * 0.06) * 64, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; a === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makePuffs(H, n, smokeCols, rr) {
  const geo = new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; return new THREE.Vector2(Math.cos(a) * 0.5, Math.sin(a) * 0.5); })));
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, map: puffTexture() }), n);
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < n; i++) mesh.setColorAt(i, new THREE.Color('#ffffff'));
  mesh.count = 0; H.scene.add(mesh);
  const S = Array.from({ length: n }, () => ({ on: false })); let cur = 0;
  const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _qz = new THREE.Quaternion(), _Z = new THREE.Vector3(0, 0, 1), _c = new THREE.Color();
  return {
    spawn(x, y, z, { vx = 0, vy = 0, vz = 0, s0 = 0.6, life = 3.5 } = {}) {
      const p = S[cur++ % n];
      Object.assign(p, { on: true, age: 0, life, x, y, z, vx, vy, vz, s0, spin: (rr() - 0.5) * 0.7, ph: rr() * 6.28, col: smokeCols[(rr() * smokeCols.length) | 0] });
    },
    update(dt, camQuat) {
      let shown = 0;
      for (let i = 0; i < n; i++) {
        const p = S[i]; if (!p.on) continue;
        p.age += dt; if (p.age >= p.life) { p.on = false; continue; }
        const u = p.age / p.life, k = 1 - 0.8 * dt;
        p.vx *= k; p.vz *= k; p.vy += 0.3 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const s = p.s0 * (0.4 + 0.6 * Math.min(1, u * 4)) * (1 - smooth(0.62, 1, u));
        _p.set(p.x, p.y, p.z); _q.copy(camQuat).multiply(_qz.setFromAxisAngle(_Z, p.spin * p.age + p.ph)); _s.setScalar(Math.max(1e-3, s));
        mesh.setMatrixAt(shown, _m.compose(_p, _q, _s)); mesh.setColorAt(shown, _c.set(p.col)); shown++;
      }
      mesh.count = shown; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    reset() { for (const p of S) p.on = false; mesh.count = 0; cur = 0; },
  };
}

// ====================================================================================================================
export function buildTurtleZone(H, zone, folk, ctx) {
  const { prismShared, mastShared } = makeShared();
  const zc = zone.cz, cx0 = zone.cx;

  // shared prints
  const wakePts = [[-1.4, 0], [1.4, 0], [1.4, 5], [-1.4, 5]];
  const wakeMat = H.printed(wakePts, paintWakeFoam, { res: 0.8 })[0];
  wakeMat.side = THREE.DoubleSide;
  wakeMat.map.wrapS = wakeMat.map.wrapT = THREE.RepeatWrapping;
  const SAIL_PTS = [[-1.5, -2.2], [-1.62, -1.1], [-1.5, 0], [1.5, 0], [1.62, -1.1], [1.5, -2.2]];
  const SAIL_MATS = H.printed(SAIL_PTS, paintSail, { res: 1, cross: true });
  const ESAIL_MATS = H.printed(SAIL_PTS, paintSailEnemy, { res: 1, cross: true });
  const FLAG_PTS = [[0, 0], [0.85, 0.1], [0.8, 0.42], [0, 0.5]];
  const FLAG_MATS = H.printed(FLAG_PTS, paintFlag, { res: 1, cross: true });
  const EFLAG_MATS = H.printed(FLAG_PTS, paintFlagEnemy, { res: 1, cross: true });
  const DRAGON_MATS = H.printed(DRAGON_PTS, paintDragon, { res: 1.2, cross: true });
  const FLASH_PTS = [0, 1].map((k) => burstPts(1.1, 0.48, 12, P2.rng(700 + k)));
  const FLASH_MATS = FLASH_PTS.map((pts) => H.printed(pts, paintFlash, { res: 1 }));
  const SPLASH_PTS = [0, 1].map((k) => burstPts(1.8, 0.75, 14, P2.rng(820 + k)));
  const SPLASH_MATS = SPLASH_PTS.map((pts) => H.printed(pts, paintSplash, { res: 1 }));
  const BOOM_PTS = [0, 1].map((k) => burstPts(1.7, 0.75, 14, P2.rng(760 + k)));
  const BOOM_MATS = BOOM_PTS.map((pts) => H.printed(pts, paintBoom, { res: 1 }));
  const BALL_PTS = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU; BALL_PTS.push([Math.cos(a) * 0.16, Math.sin(a) * 0.16 + 0.16]); }
  const BALL_MATS = H.printed(BALL_PTS, (P) => {
    P.gradient('#4a4438', C.ink, 0.2); P.felt(0.4);
    P.layer((q) => { q.beginPath(); q.arc(0, 0.18, 0.07, 0, 7); q.fill(); }, '#8a8375', { lip: 0.6, shadow: 0.6, rim: 0 });
  }, { res: 1.2, cross: true });

  const puffs = makePuffs(H, 180, C.smoke, rng);
  const splashConfetti = ctx.life?.bursts({ capacity: 72, colors: [C.foam, C.seaLight, '#ffffff', '#e0a94e'], size: [0.09, 0.16] });

  /** A piece riding the hull's choreography (04's mount idiom). */
  const mount = (ride, n, frame, x, y, z, yaw, [a, b]) => {
    const hh = hinge(n, { at: new THREE.Vector3(x, y, z), yaw, open: 0, rest: 0 });
    frame.add(hh.group);
    ride.push((p) => { const k = smooth(a, b, p); hh.pivot.rotation.x = FLAT * (1 - k); n.userData.follow?.(k); });
  };

  function hullFor(s, deckPrint, hullPaint, ck) {
    const c = s.len / 2 - 0.35;
    const fp = [[-c, 0], [c, 0], [s.len / 2 + 0.35, -s.wid / 2], [c, -s.wid], [-c, -s.wid]];
    return prismShared(fp, {
      h: s.wallH, paper: H.paper, seed: 6000 + s.idx * 17, thickness: 0.09, edgeWidth: 0.07,
      paints: { wall: hullPaint, roof: deckPrint },
      print: { ...H.cardOpts(s.x0, s.z0), pxPerUnit: 30, effects: 1 },
      cacheKey: `${ck}:hull`,
    });
  }

  // ---- the ships --------------------------------------------------------------------------------------------------
  // friendlies west facing +x; enemy east facing -x; the water gap between them is the firing lane
  const TABLE = [
    { side: 'friendly', kind: 'turtle', x0: cx0 - 9, z0: zc + 0.5, len: 9.5, wid: 2.8, wallH: 1.15 },
    { side: 'friendly', kind: 'panokseon', x0: cx0 - 17, z0: zc - 7, len: 7.6, wid: 2.5, wallH: 1.4 },
    { side: 'friendly', kind: 'panokseon', x0: cx0 - 19, z0: zc + 3, len: 7.6, wid: 2.5, wallH: 1.4 },
    { side: 'friendly', kind: 'panokseon', x0: cx0 - 16, z0: zc + 11, len: 7.6, wid: 2.5, wallH: 1.4 },
    { side: 'enemy', kind: 'atakebune', x0: cx0 + 8, z0: zc - 3.5, len: 7.8, wid: 2.7, wallH: 1.7 },
    { side: 'enemy', kind: 'atakebune', x0: cx0 + 11, z0: zc + 8, len: 7.8, wid: 2.7, wallH: 1.7 },
    { side: 'enemy', kind: 'sekibune', x0: cx0 + 5, z0: zc + 14, len: 5.6, wid: 1.9, wallH: 0.95 },
    { side: 'enemy', kind: 'sekibune', x0: cx0 + 6, z0: zc - 11, len: 5.6, wid: 1.9, wallH: 0.95 },
  ];

  const ships = [];
  TABLE.forEach((t, idx) => {
    const enemy = t.side === 'enemy';
    const ck = `${enemy ? 'E' : 'F'}:${t.kind}`;
    const s = {
      ...t, idx, yaw: enemy ? Math.PI : 0, order: 1.5 + idx * 0.1,
      sails: [], flags: [], folk: [],
      driftPh: rng() * TAU, driftSp: 0.09 + rng() * 0.05, driftAmp: 1.6 + rng() * 1.2,
      heelPh: rng() * TAU, pitchPh: rng() * TAU,
    };
    const deckPrint = enemy ? paintDeckEnemy : paintDeckWood;
    const hullPaint = t.kind === 'turtle' ? paintHullTurtle : enemy ? paintHullEnemy : paintHullPanok;
    const node = hullFor(s, deckPrint, hullPaint, ck);
    const ride = [];
    const [cxc, czc] = node.userData.centroid;
    const deck = (x, z) => [x - cxc, z - czc];
    const top = node.userData.top;
    const opts = { ...H.cardOpts(s.x0, s.z0), pxPerUnit: 30 };

    if (t.kind === 'turtle') {
      // the scale-printed roof prism capping the hull + the golden dragon head at the bow
      const roof = prismShared([[-2.7, 0], [2.7, 0], [3.2, -0.8], [2.7, -1.9], [-2.7, -1.9], [-3.2, -0.8]].map(([x, z]) => [x * 1.35, z * 1.35]), {
        h: 1.1, paper: H.paper, seed: 6150, thickness: 0.09, edgeWidth: 0.07,
        paints: { wall: paintHullTurtle, roof: paintTurtleRoof }, print: { ...opts, pxPerUnit: 40, effects: 1 }, cacheKey: 'T:roof',
      });
      mount(ride, roof, top, ...[deck(0.1, -t.wid * 0.5 + 0.7)[0], 0.01, deck(0.1, -t.wid * 0.5 + 0.7)[1]], 0, [0.72, 0.95]);
      const dragonGrp = (() => {
        const g = new THREE.Group();
        const main = makeCard(DRAGON_PTS, { materials: DRAGON_MATS, folds: [] });
        g.add(main);
        for (const sd of [1, -1]) {
          const half = makeCard(DRAGON_PTS.map(([x, y]) => [x * 0.7, y * 0.7]), { materials: DRAGON_MATS, folds: [] });
          half.position.x = 0.2; half.rotation.y = sd * Math.PI / 2;
          g.add(half);
        }
        return g;
      })();
      dragonGrp.scale.setScalar(2.4);
      mount(ride, dragonGrp, top, ...[deck(3.9, -t.wid * 0.5 + 0.6)[0], 0.01, deck(3.9, -t.wid * 0.5 + 0.6)[1]], Math.PI / 2, [0.85, 1]);
      mount(ride, mastShared(P2.shape.rect(0.09, 2.2).map(([x, y]) => [x + 0.045, y]), 'mastT', { ...opts, paint: paintMastWood, angle: 90 }), top, ...[deck(-3.0, -t.wid * 0.5 + 0.6)[0], 0.01, deck(-3.0, -t.wid * 0.5 + 0.6)[1]], 0, [0.86, 1]);
    } else {
      // panokseon / enemy classes: one or two masts with unfurling square sails and a command flag
      const big = t.kind !== 'sekibune';
      const masts = big ? [[1.4, 2.9, 1.0], [-1.6, 2.3, 0.82]] : [[0.4, 2.2, 0.85]];
      for (const [mx, mh, sw] of masts) {
        mount(ride, mastShared(P2.shape.rect(0.1, mh).map(([x, y]) => [x + 0.05, y]), `mast${ck}${mx}`, { ...opts, paint: paintMastWood, angle: 90 }), top, ...[deck(mx, -t.wid * 0.5)[0], 0.01, deck(mx, -t.wid * 0.5)[1]], 0, [0.8, 0.97]);
        const card = makeCard(SAIL_PTS.map(([x, y]) => [x * sw * 1.3, y * sw * 1.3]), { materials: enemy ? ESAIL_MATS : SAIL_MATS, folds: [] });
        const hh = hinge(card, { at: new THREE.Vector3(deck(mx, -t.wid * 0.5)[0], mh - 0.12, deck(mx, -t.wid * 0.5)[1]), yaw: 0, open: 1, size: 0.3 });
        top.add(hh.group);
        hh.pivot.rotation.x = 0.05;
        s.sails.push({ h: hh, ph: rng() * 6.28 });
        const fcard = makeCard(FLAG_PTS, { materials: enemy ? EFLAG_MATS : FLAG_MATS, folds: [] });
        const fh = hinge(fcard, { at: new THREE.Vector3(deck(mx + 0.06, -t.wid * 0.5)[0], mh + 0.08, deck(mx + 0.06, -t.wid * 0.5)[1]), yaw: 0, open: 1, size: 0.15 });
        top.add(fh.group);
        fh.pivot.rotation.x = 0.03;
        s.flags.push({ h: fh, ph: rng() * 6.28 });
      }
    }
    const follow = node.userData.follow;
    node.userData.follow = (p) => { follow(p); for (const r of ride) r(p); };
    node.userData.follow(1);
    s.h = H.popup(null, null, {
      node, x: s.x0, z: s.z0, yaw: s.yaw, height: t.wallH + 2.0,
      order: s.order, level: true, sway: 0.015,
    });
    s.baseY = s.h.group.position.y;
    s.node = node;
    s.wake = makeWake(H, wakeMat, s);
    // deck crew: several tiny sailors per ship, positions re-derived every frame
    const crew = t.kind === 'sekibune' ? 2 : 3;
    for (let k = 0; k < crew; k++) {
      const dx = (-0.3 + 0.6 * (k / Math.max(1, crew - 1))) * t.len * 0.7;
      const dz = -t.wid * (0.2 + 0.5 * ((k * 7 + idx) % 3) / 2);
      const it = folk.add(s.x0, s.z0, { y: t.wallH + 0.02, yaw: s.yaw + Math.PI / 2, kind: 'sailor' });
      s.folk.push({ it, dx, dz });
    }
    ships.push(s);
  });
  const turtle = ships[0];

  /** hull-local [dx along bow, dz from starboard edge] -> world, given the ship's current drifted pose */
  function shipLocal(s, dx, dz, t) {
    const p = poseAt(s, t);
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    return [p.x + dx * cy + dz * sy, p.z + dz * cy - dx * sy];
  }
  function poseAt(s, t) {
    // a slow beam-sea drift: each ship walls back and forth along its heading, never leaving the melee
    const d = Math.sin(t * s.driftSp * TAU * 0.16 + s.driftPh) * s.driftAmp;
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    return { x: s.x0 + cy * d, z: s.z0 - sy * d };
  }

  // ---- the cannon war: continuous volleys on a 12 s cycle — friendlies speak, the enemy answers -------------------
  // shots: { active, t0, T, p0, p3, apex, dart, splash, flash hinge, boom hinge }
  const POOL = [];
  function makeShot() {
    const dart = new THREE.Group();
    for (const k of [0, 1]) { const c = makeCard(BALL_PTS, { materials: BALL_MATS, folds: [] }); c.rotation.y = k * Math.PI / 2; dart.add(c); }
    dart.visible = false;
    H.scene.add(dart);
    const flash = (() => {
      const v = (rng() * 2) | 0;
      const h = hinge(makeCard(FLASH_PTS[v], { materials: FLASH_MATS[v], folds: [] }), { at: new THREE.Vector3(0, 0, 0), yaw: 0, open: 0, rest: -0.04, size: 0.3 });
      h.id = 900 + POOL.length; h.size = 0.3; H.scene.add(h.group);
      return h;
    })();
    const boom = (() => {
      const v = (rng() * 2) | 0;
      const h = hinge(makeCard(SPLASH_PTS[v], { materials: SPLASH_MATS[v], folds: [] }), { at: new THREE.Vector3(0, 0, 0), yaw: 0, open: 0, rest: -0.1, size: 0.3 });
      h.id = 940 + POOL.length; h.size = 0.3; H.scene.add(h.group);
      return h;
    })();
    const boomHit = (() => {
      const v = (rng() * 2) | 0;
      const h = hinge(makeCard(BOOM_PTS[v], { materials: BOOM_MATS[v], folds: [] }), { at: new THREE.Vector3(0, 0, 0), yaw: 0, open: 0, rest: -0.1, size: 0.3 });
      h.id = 980 + POOL.length; h.size = 0.3; H.scene.add(h.group);
      return h;
    })();
    return { active: false, dart, flash, boom, boomHit, t0: 0, T: 1.1, p0: [0, 0, 0], p3: [0, 0, 0], pc: [0, 0, 0], splash: true };
  }
  for (let i = 0; i < 8; i++) POOL.push(makeShot());

  function fireShot(shooter, targetShip, t, wantHit) {
    const M = POOL.find((m) => !m.active);
    if (!M) return;
    const dz = -shooter.wid * (0.25 + rng() * 0.5);
    const [gx, gz] = shipLocal(shooter, shooter.len / 2 - 0.4, dz, t);
    const gy = shooter.wallH + 0.35;
    // aim at the victim's waterline a touch off the hull; misses fall into foam nearby
    const tp = poseAt(targetShip, t + 1.1);
    const err = wantHit ? 0.4 : 2.2 + rng() * 2.5;
    const tx = tp.x + (rng() - 0.5) * err * 2, tz = tp.z + (rng() - 0.5) * err * 2;
    const ty = wantHit ? targetShip.wallH * 0.7 : 0.15;
    M.active = true; M.t0 = t; M.T = 1.05 + rng() * 0.2;
    M.p0 = [gx, gy, gz]; M.p3 = [tx, ty, tz];
    const D = Math.hypot(tx - gx, tz - gz);
    const hx = (tx - gx) / D, hz = (tz - gz) / D;
    M.pc = [gx + hx * D * 0.5, 1.8 + D * 0.1, gz + hz * D * 0.5];
    M.splash = !wantHit;
    // the muzzle: flash card up briefly + a breath of smoke
    M.flash.group.position.set(gx, gy + 0.05, gz);
    M.flash.group.rotation.y = Math.atan2(-hz, -hx) + Math.PI / 2;
    M.flash.set(1, 0);
    for (let k = 0; k < 3; k++) { const a = rng() * 6.28, sp = 0.8 + rng() * 1.4; puffs.spawn(gx, gy + 0.1, gz, { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.7, vy: -0.1 + rng() * 0.7, s0: 0.5 + rng() * 0.4, life: 1.8 + rng() * 0.9 }); }
    // the splash/burst card pre-positioned at the fall point
    const bc = M.splash ? M.boom : M.boomHit;
    bc.group.position.set(tx, Math.max(0.06, ty - 0.3), tz);
    bc.group.rotation.y = rng() * 2;
    M.dart.visible = true;
  }

  function updateShot(M, t) {
    if (!M.active) return;
    const u = (t - M.t0) / M.T;
    if (u < 0) return;
    if (u >= 1) {
      // impact: dart dies, burst card blooms, confetti + puffs
      M.active = false; M.dart.visible = false;
      M.flash.set(0, 0);
      const bc = M.splash ? M.boom : M.boomHit;
      bc.set(1, 0);
      bc.userData_closeAt = t + 1.4;
      M.closeAt = t + 1.4;
      const c = M.p3;
      if (M.splash) {
        splashConfetti?.spawn([c[0], c[1] + 0.3, c[2]], { count: 12, colors: [C.foam, C.seaLight, '#ffffff'], speed: [1.4, 2.8], upBoost: 1.5, life: [1.0, 1.8] });
        for (let k = 0; k < 5; k++) { const a = rng() * 6.28, sp = 0.9 + rng() * 1.6; puffs.spawn(c[0], c[1] + 0.2, c[2], { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.6, vy: 0.6 + rng() * 1.4, s0: 0.5 + rng() * 0.4, life: 1.9 + rng() * 0.9 }); }
      } else {
        splashConfetti?.spawn([c[0], c[1] + 0.3, c[2]], { count: 14, speed: [1.6, 3.0], upBoost: 1.3, life: [1.2, 2.0] });
        for (let k = 0; k < 6; k++) { const a = rng() * 6.28, sp = 1.2 + rng() * 2.0; puffs.spawn(c[0], c[1] + 0.3, c[2], { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.6, vy: 0.6 + rng() * 1.6, s0: 0.55 + rng() * 0.45, life: 2.2 + rng() * 1.1 }); }
      }
      return;
    }
    // low flat quadratic bezier
    const v = 1 - u;
    const x = v * v * M.p0[0] + 2 * v * u * M.pc[0] + u * u * M.p3[0];
    const y = v * v * M.p0[1] + 2 * v * u * M.pc[1] + u * u * M.p3[1];
    const z = v * v * M.p0[2] + 2 * v * u * M.pc[2] + u * u * M.p3[2];
    M.dart.position.set(x, y, z);
    if (M.closeAt && t < M.closeAt) { /* still flying */ }
  }

  let firedF = -1, firedE = -1;
  function volleys(t) {
    const u = t % CYCLE;
    const cyc = Math.floor(t / CYCLE);
    if (u >= 1.6 && firedF !== cyc) {
      firedF = cyc;
      const guns = ships.filter((s) => s.side === 'friendly');
      const tgts = ships.filter((s) => s.side === 'enemy');
      const n = 2 + (cyc % 2);
      for (let i = 0; i < n; i++) {
        const sh = guns[(cyc * 2 + i) % guns.length];
        const tg = tgts[(cyc + i * 2) % tgts.length];
        fireShot(sh, tg, t + i * 0.28, (cyc + i) % 3 === 0);
      }
    }
    if (u >= 7.6 && firedE !== cyc) {
      firedE = cyc;
      const guns = ships.filter((s) => s.side === 'enemy');
      const n = 2;
      for (let i = 0; i < n; i++) {
        const sh = guns[(cyc + i) % guns.length];
        const tg = i === 0 ? turtle : ships[(cyc + i) % 3 + 1];
        fireShot(sh, tg, t + i * 0.32, (cyc + i) % 4 === 1);
      }
    }
    // close spent burst cards
    for (const M of POOL) {
      if (M.closeAt && t > M.closeAt) { M.boom.set(0, 0); M.boomHit.set(0, 0); M.closeAt = 0; }
      updateShot(M, t);
    }
  }

  function update(dt, t) {
    volleys(t);
    for (const s of ships) {
      const p = poseAt(s, t);
      s.h.group.position.x = p.x;
      s.h.group.position.z = p.z;
      // heel and pitch on the swell
      s.node.rotation.z = Math.sin(t * 0.7 + s.heelPh) * 0.035;
      s.node.rotation.x = Math.sin(t * 0.55 + s.pitchPh) * 0.018;
      // sails breathe, flags flutter
      for (const sl of s.sails) sl.h.pivot.rotation.z = 0.1 * Math.sin(t * 1.1 + sl.ph);
      for (const f of s.flags) f.h.pivot.rotation.z = (0.3 * Math.sin(t * 2.6 + f.ph) + 0.12 * Math.sin(t * 5.1 + f.ph * 2));
      // crew ride the deck
      for (const cf of s.folk) {
        const [wx, wz] = shipLocal(s, cf.dx, cf.dz, t);
        cf.it.x = wx; cf.it.z = wz; cf.it.y = s.wallH + 0.02;
      }
      // wake at the stern
      const sternDx = -s.len / 2 - 0.2;
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
      s.wake.step(p.x + cy * sternDx, p.z - sy * sternDx);
      s.wake.draw(0.8);
    }
    // the dragon breathes smoke while the melee runs
    if ((t * 2 | 0) !== ((t - dt) * 2 | 0)) {
      const [hx, hz] = shipLocal(turtle, turtle.len / 2 + 1.2, -turtle.wid * 0.3, t);
      puffs.spawn(hx, 1.3 + rng() * 0.3, hz, { vx: 1.2 + rng() * 1.0, vy: 0.25 + rng() * 0.4, vz: (rng() - 0.5) * 0.5, s0: 0.35 + rng() * 0.3, life: 2.2 + rng() });
    }
    // the war cards run on their own springs (04's ownHinge idiom): flashes bloom and die, splashes open late
    for (const M of POOL) {
      M.flash.update(dt); M.boom.update(dt); M.boomHit.update(dt);
      M.flash.group.visible = !(M.flash.open === 0 && M.flash.p < 0.05);
      M.boom.group.visible = !(M.boom.open === 0 && M.boom.p < 0.05);
      M.boomHit.group.visible = !(M.boomHit.open === 0 && M.boomHit.p < 0.05);
    }

    puffs.update(dt, H.camera.quaternion);
  }

  function reset() {
    firedF = firedE = -1;
    for (const M of POOL) {
      M.active = false; M.dart.visible = false; M.closeAt = 0;
      M.flash.reset(0); M.boom.reset(0); M.boomHit.reset(0);
    }
    for (const s of ships) { s.wake.reset(); s.node.rotation.z = 0; s.node.rotation.x = 0; }
    puffs.reset();
  }

  return { update, reset };
}

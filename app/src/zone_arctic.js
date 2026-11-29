// zone_arctic.js — the ice shelf NW: the red icebreaker steaming the channel on a continuous convoy loop,
// zigzag cracks opening behind it, ice floes tilting, polar bears ambling a floe edge, seals bobbing,
// aurora curtains swaying high. Idioms copied from chapters/02_arctic/arctic.js.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge, prismFold, crossCard } from 'papercraft/lib/paperkit-3d.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const C = {
  ice: '#c8dcec', iceDeep: '#a4c2d8', iceShade: '#8aacc8', snow: '#eef4f8', foam: '#f4f8fa',
  water: '#1e3a4a', waterDeep: '#142c3a', ink: '#23262c',
  red: '#b8382c', redDark: '#8c2a22', cream: '#efe6d2',
  cargo: '#5a6a72', cargoDark: '#3e4c54', rust: '#a8643c',
  lilac: '#8898c8', bear: '#f2ecdc', bearShade: '#cfc4a8',
  aurora1: '#7ec8a8', aurora2: '#88a8d8', aurora3: '#a888c8',
};
const DK = P2.mix(C.ink, C.water, 0.4);
const TAU = Math.PI * 2;
const FLAT = -Math.PI / 2 + 0.01;
const rng = P2.rng(5200);
const seed = () => Math.floor(rng() * 0xfffff) + 1;

// ----------------------------------------------------------------------------------------------------------------------
// shared paints (copied from the arctic chapter)
// ----------------------------------------------------------------------------------------------------------------------
function paintIceFloe(P) {
  const { box } = P;
  P.gradient(P2.shade(C.snow, 0.1), P2.mix(C.ice, C.iceShade, 0.6), 0.3); P.felt(0.55);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, P2.mix(C.iceShade, C.lilac, 0.5), { lip: 0.3, shadow: 0.3, rim: 0 });
  P.marks('hatch', { color: P2.mix(C.iceShade, C.lilac, 0.3), alpha: 0.3, size: 0.1, angle: 0.8, width: 1.2, density: 0.7, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.4 } });
  P.marks('dab', { color: P2.shade(C.snow, 0.12), alpha: 0.3, size: 0.08, density: 0.9, region: { x0: box.x0, x1: box.x1, y0: box.y0 + box.h * 0.35, y1: box.y1 } });
  P.innerShade(DK, { alpha: 0.2, blurPx: 7 });
}
function paintCrack(P) {
  const { box } = P;
  P.gradient(P2.mix(C.water, C.ice, 0.2), C.waterDeep, 0.3); P.felt(0.55);
  P.layer((q) => { q.beginPath(); q.moveTo(box.x0 - 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 + 1); q.lineTo(box.x1 + 1, box.y1 - box.h * 0.3); for (let i = 8; i >= 0; i--) q.lineTo(box.x0 + box.w * (i / 8), box.y1 - box.h * (0.3 + 0.12 * Math.abs(Math.sin(i * 2.3)))); q.closePath(); q.fill(); }, C.snow, { lip: 0.6, shadow: 0.4, rim: 0.2 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2); }, P2.mix(C.iceShade, C.lilac, 0.4), { lip: 0.2, shadow: 0.2, rim: 0 });
  P.marks('hatch', { color: P2.shade(C.snow, -0.1), alpha: 0.4, size: 0.08, angle: 1.2, width: 1.1, density: 0.9 });
  P.innerShade(DK, { alpha: 0.25, blurPx: 6 });
}
function paintBerg(P) {
  const { box } = P;
  P.gradient(P2.shade(C.snow, 0.12), P2.mix(C.ice, C.iceShade, 0.5), 0.25); P.felt(0.55);
  P.layer((q) => { q.beginPath(); q.moveTo(box.x0, box.y0); q.lineTo(box.x0 + box.w * 0.3, box.y0 + box.h * 0.55); q.lineTo(box.x0 + box.w * 0.55, box.y0 + box.h * 0.3); q.lineTo(box.x0 + box.w * 0.75, box.y0 + box.h * 0.6); q.lineTo(box.x1, box.y0 + box.h * 0.2); q.lineTo(box.x1, box.y0); q.closePath(); q.fill(); }, P2.mix(C.iceShade, C.lilac, 0.35), { lip: 0.4, shadow: 0.5, rim: 0.1 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.14); }, P2.mix(C.water, C.ice, 0.3), { lip: 0.2, shadow: 0.2, rim: 0 });
  P.marks('hatch', { color: P2.mix(C.iceShade, C.ink, 0.2), alpha: 0.3, size: 0.1, angle: 1.1, width: 1.2, density: 0.8 });
  P.marks('dab', { color: P2.shade(C.snow, 0.15), alpha: 0.3, size: 0.07, density: 0.8, region: { x0: box.x0, x1: box.x1, y0: box.y0 + box.h * 0.5, y1: box.y1 } });
  P.innerShade(DK, { alpha: 0.22, blurPx: 8 });
}
function paintHullRed(P) {
  const { box } = P;
  P.gradient(C.red, C.redDark, 0.12); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.24 + 1); }, P2.mix(C.ink, C.waterDeep, 0.3), { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.7, box.w + 2, box.h * 0.12); }, C.cream, { lip: 0.5, shadow: 0.5, rim: 0 });
  P.draw((q) => { q.strokeStyle = P2.rgba(C.ink, 0.35); q.lineWidth = 1.1 * P.px; for (let x = box.x0 + 0.9; x < box.x1; x += 1.1) { q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.2); q.lineTo(x, box.y0 + box.h * 0.7); q.stroke(); } });
  P.marks('rivet', { color: C.ink, alpha: 0.45, size: 0.07, density: 1.3, region: { x0: box.x0 + 0.3, x1: box.x1 - 0.3, y0: box.y0 + box.h * 0.4, y1: box.y0 + box.h * 0.55 } });
  P.innerShade(C.ink, { alpha: 0.28, blurPx: 7 });
}
function paintHullCargo(P) {
  const { box } = P;
  P.gradient(C.cargo, C.cargoDark, 0.12); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.24 + 1); }, P2.mix(C.ink, C.waterDeep, 0.35), { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.7, box.w + 2, box.h * 0.1); }, C.rust, { lip: 0.5, shadow: 0.5, rim: 0 });
  P.draw((q) => { q.strokeStyle = P2.rgba(C.ink, 0.35); q.lineWidth = 1.1 * P.px; for (let x = box.x0 + 0.9; x < box.x1; x += 1.1) { q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.2); q.lineTo(x, box.y0 + box.h * 0.7); q.stroke(); } });
  P.innerShade(C.ink, { alpha: 0.3, blurPx: 7 });
}
const superPaint = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.snow, 0.05), P2.mix(C.ice, C.iceShade, 0.5), 0.1); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.55, box.w + 2, box.h * 0.12); }, C.red, { lip: 0.5, shadow: 0.5, rim: 0 });
  P.marks('window', { color: C.ink, size: 0.1, lit: 0.35, density: 1.3, light: 'rgba(255,240,210,0.6)', region: { x0: box.x0 + 0.1, x1: box.x1 - 0.1, y0: box.y0 + box.h * 0.12, y1: box.y0 + box.h * 0.5 } });
  P.innerShade(C.ink, { alpha: 0.28, blurPx: 6 });
};
const roofPaint = (P) => {
  P.gradient(P2.shade(C.snow, 0.02), P2.mix(C.ice, C.iceShade, 0.55), 0.4); P.felt(0.4);
  P.layer((q) => { q.fillRect(P.box.x0 - 1, P.box.y0 - 1, P.box.w + 2, P.box.h * 0.18); }, C.red, { lip: 0.4, shadow: 0.4, rim: 0 });
  P.innerShade(C.ink, { alpha: 0.25, blurPx: 5 });
};
const deckPaint = (accent) => (P) => {
  const { box, pts } = P, W = box.h, x1 = box.x1;
  P.gradient(P2.mix(C.cargo, C.snow, 0.35), C.cargoDark, 0.3); P.felt(0.5);
  P.draw((q) => {
    q.lineWidth = 0.08; q.strokeStyle = P2.rgba(C.cream, 0.75);
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
    q.fillStyle = P2.rgba(accent, 0.8);
    q.beginPath(); q.moveTo(x1 - 0.1, W * 0.5); q.lineTo(x1 - 0.5, W * 0.65); q.lineTo(x1 - 0.5, W * 0.35); q.closePath(); q.fill();
  });
  P.innerShade(C.ink, { alpha: 0.25, blurPx: 6 });
};

export function buildArcticZone(H, zone, folk, ctx) {
  const X0 = zone.cx - zone.w / 2 + 7, X1 = zone.cx + zone.w / 2 - 7;   // [-131, -65]
  const Z0 = zone.cz - zone.h / 2 + 7, Z1 = zone.cz + zone.h / 2 - 7;   // [-79, -41]

  // the convoy course: west-east along the printed channel z = -64 + sin curve
  const zc = (x) => -60 + Math.sin(x * 0.09) * 5 - 4;

  // ---- ships: prism hulls riding hinges, steaming the loop forever
  function buildShip({ x0, dz, len, wid, h, red = false }) {
    const c = len / 2 - 0.35;
    const fp = [[-c, 0], [c, 0], [len / 2 + 0.35, -wid / 2], [c, -wid], [-c, -wid]];
    const node = prismFold(fp, {
      h, roof: 'flat', paper: H.paper, seed: seed(), thickness: 0.09, edgeWidth: 0.07,
      paints: { wall: red ? paintHullRed : paintHullCargo, roof: deckPaint(red ? C.cream : C.rust) },
      print: { ...H.cardOpts(x0, zc(x0)), pxPerUnit: 30, effects: 0 },
    });
    const [cx, cz2] = node.userData.centroid;
    const cabinHalf = red ? 1.6 : 1.0, cabinDepth = red ? 1.6 : 0.9;
    const sup = prismFold([[-cabinHalf, 0], [cabinHalf, 0], [cabinHalf, -cabinDepth], [-cabinHalf, -cabinDepth]], {
      h: red ? 1.5 : 0.9, roof: 'flat', paper: H.paper, seed: seed(), thickness: 0.08, edgeWidth: 0.07,
      paints: { wall: superPaint, roof: roofPaint },
      print: { ...H.cardOpts(x0, zc(x0)), pxPerUnit: 34, effects: 0 },
    });
    const flat = -Math.PI / 2 + 0.01;
    sup.position.set(-len * (red ? 0.08 : 0.22) - cx, h, (-wid + cabinDepth) / 2 - cz2);
    node.userData.top.add(sup);
    if (red) {
      const funnel = crossCard([[-0.45, 0], [0.45, 0], [0.32, 1.8], [-0.35, 1.8]], {
        ...H.cardOpts(x0, zc(x0)), paint(P) {
          P.gradient(C.red, C.redDark, 0.3); P.felt(0.5);
          P.layer((q) => q.fillRect(-0.5, 1.25, 1, 0.55), C.ink, { lip: 0.4, shadow: 0.3 });
        },
      });
      funnel.position.set(-len * 0.33 - cx, h, -wid / 2 - cz2);
      node.userData.top.add(funnel);
    }
    node.userData.follow(1);
    const handle = H.popup(null, null, { node, x: x0, z: zc(x0) + dz, yaw: Math.PI / 2, height: h + 1.0, level: true, sway: 0.02 });
    return { h: handle, node, x0, dz, len, wid, hh: h };
  }
  const ships = [
    buildShip({ x0: -128, dz: 0, len: 10, wid: 3.2, h: 1.7, red: true }),
    buildShip({ x0: -128, dz: -14, len: 8.5, wid: 2.8, h: 1.5 }),
    buildShip({ x0: -128, dz: -26, len: 8, wid: 2.6, h: 1.4 }),
  ];
  const breaker = ships[0];

  // sailors on decks: two per ship, plus a lookout high on the icebreaker's superstructure
  const crews = [];
  for (const s of ships) {
    crews.push({ s, ox: s.len * 0.1, oz: -s.wid * 0.4, it: folk.add(s.x0, zc(s.x0) - s.wid * 0.4, { y: s.hh * 0.95, yaw: 0.3, kind: 'sailor' }) });
    crews.push({ s, ox: -s.len * 0.15, oz: -s.wid * 0.3, it: folk.add(s.x0, zc(s.x0) - s.wid * 0.3, { y: s.hh * 0.95, yaw: -0.2, kind: 'sailor' }) });
  }
  crews.push({ s: ships[0], ox: 1.5, oz: -1.2, it: folk.add(-126.5, zc(-128) - 1.2, { y: ships[0].hh + 1.4, yaw: 0, kind: 'sailor' }), lookout: true });   // the lookout

  // ---- the crack chain: zigzag cards pre-laid along the channel, opening as the breaker passes
  const CRACK_PTS = [];
  {
    let x = 0;
    CRACK_PTS.push([0, 0]);
    for (let i = 0; i < 6; i++) { x += 0.4; CRACK_PTS.push([x, 0.28 * (i % 2 ? 1 : -0.6) + 0.1]); }
    CRACK_PTS.push([x, -0.15], [x - 0.4, -0.05]);
    for (let i = 5; i >= 0; i--) { x -= 0.4; CRACK_PTS.push([x, 0.28 * (i % 2 ? 1 : -0.6) - 0.12]); }
  }
  const CRACK_MATS = H.printed(CRACK_PTS, paintCrack, { res: 0.9, cross: true });
  const cracks = [];
  for (let i = 0; i < 26; i++) {
    const cx = X0 + 3 + i * 2.4 + (rng() - 0.5) * 1.2;
    const cz = zc(cx) + (rng() - 0.5) * 2.0;
    const card = makeCard(CRACK_PTS, { materials: CRACK_MATS, thickness: 0.07 });
    card.scale.setScalar(1.5 + rng() * 0.7);
    const h = hinge(card, { at: new THREE.Vector3(cx, 0.02, cz), yaw: (rng() - 0.5) * 0.9, open: 0 });
    H.scene.add(h.group);
    cracks.push({ h, x: cx, z: cz, jit: rng() });
  }

  // ---- floes: ice cards along both sides of the channel, tilting as the convoy passes; outer static crowd
  const FLOE_PTS = P2.roughen(P2.shape.mound(rng, { w: 2.6, h: 0.75, lobes: 4 }), rng, { amp: 0.03 });
  const FLOE_MATS = H.printed(FLOE_PTS, paintIceFloe, { res: 0.85, cross: true });
  const floes = [];
  for (let i = 0; i < 34; i++) {
    const fx = X0 + rng() * (X1 - X0);
    const side = i % 2 ? 1 : -1;
    const fz = zc(fx) + side * (3.2 + rng() * 4.5);
    if (fz < Z0 + 1 || fz > Z1 - 1) continue;
    const card = makeCard(FLOE_PTS, { materials: FLOE_MATS, thickness: 0.09 });
    card.scale.setScalar(1.3 + rng() * 1.4);
    const h = hinge(card, { at: new THREE.Vector3(fx, 0.02, fz), yaw: (rng() - 0.5) * 1.2, open: 0 });
    H.scene.add(h.group);
    floes.push({ h, x: fx, z: fz, side, ph: rng() * 6 });
  }
  for (let i = 0; i < 60; i++) {
    const fx = X0 + rng() * (X1 - X0), fz = Z0 + rng() * (Z1 - Z0);
    const dzc = Math.abs(fz - zc(fx));
    if (dzc < 4.2) continue;
    const card = makeCard(FLOE_PTS, { materials: FLOE_MATS, thickness: 0.08 });
    card.scale.setScalar(0.9 + rng() * 1.2);
    const h = hinge(card, { at: new THREE.Vector3(fx, 0.02, fz), yaw: (rng() - 0.5) * 1.4, open: 0 });
    H.scene.add(h.group);
    floes.push({ h, x: fx, z: fz, side: 0, ph: rng() * 6, static: true });
  }

  // ---- icebergs: layered sails along the shelf edges
  for (let i = 0; i < 8; i++) {
    const bx = X0 + 6 + i * 8.5 + (rng() - 0.5) * 5;
    const far = i % 2 === 0;
    const bz = far ? Z0 + 2.5 + rng() * 3 : Z1 - 2.5 - rng() * 3;
    const w = 5 + rng() * 6, hh = 2.2 + rng() * 2.2;
    H.stack(bx, bz, [
      { pts: P2.shape.hill(rng, { w: w * 1.15, h: hh * 1.1, bumps: 3 }), paint: paintBerg, d: -0.9 },
      { pts: P2.shape.hill(rng, { w, h: hh, bumps: 3 }), paint: paintBerg, d: 0.3 },
    ], { yaw: (rng() - 0.5) * 0.4, res: 0.85 });
  }

  // ---- polar bears: mother + cub ambling a big floe edge south of the channel
  const BEAR_PTS = [[-0.7, 0], [-0.72, 0.28], [-0.5, 0.42], [-0.1, 0.46], [0.3, 0.42], [0.52, 0.5], [0.66, 0.44], [0.6, 0.3], [0.66, 0.26], [0.5, 0.22], [0.46, 0], [0.3, 0], [0.28, 0.16], [-0.3, 0.18], [-0.34, 0]];
  const paintBear = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.bear, 0.12), C.bearShade, 0.3); P.felt(0.55);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2); }, P2.mix(C.iceShade, C.lilac, 0.4), { lip: 0.2, shadow: 0.3, rim: 0, alpha: 0.5 });
    P.draw((q) => { q.fillStyle = C.ink; q.beginPath(); q.arc(box.x1 - box.w * 0.08, box.y0 + box.h * 0.42, box.h * 0.05, 0, 7); q.fill(); });
    P.marks('dab', { color: C.bearShade, alpha: 0.3, size: 0.06, density: 0.8 });
    P.innerShade(DK, { alpha: 0.2, blurPx: 5 });
  };
  const BEAR_MATS = H.printed(BEAR_PTS, paintBear, { res: 1, cross: true });
  const BEAR_HOME = { x: -100, z: -50, x1: -86, z1: -48.5 };
  const bears = [];
  for (const [sc, off, lag] of [[2.4, 0, 0], [1.5, -1.6, 0.35]]) {
    const card = makeCard(BEAR_PTS, { materials: BEAR_MATS, thickness: 0.07 });
    card.scale.setScalar(sc);
    const h = hinge(card, { at: new THREE.Vector3(BEAR_HOME.x + off, 0.02, BEAR_HOME.z), yaw: 0.4, open: 0 });
    H.scene.add(h.group);
    bears.push({ h, sc, off, lag });
  }
  H.popup(P2.shape.mound(rng, { w: 9, h: 0.8, lobes: 6 }), paintIceFloe, { x: -93, z: -52, yaw: 0.08, sway: 0, res: 0.8 });

  // ---- seals at the channel edge, bobbing
  const SEAL_PTS = [[-0.4, 0], [-0.42, 0.2], [-0.25, 0.42], [0, 0.5], [0.25, 0.42], [0.42, 0.2], [0.4, 0]];
  const paintSeal = (P) => {
    const { box } = P;
    P.gradient(P2.mix(C.cargo, C.ice, 0.3), C.cargoDark, 0.3); P.felt(0.55);
    P.draw((q) => { q.fillStyle = C.ink; for (const sx of [0.38, 0.62]) { q.beginPath(); q.arc(box.x0 + box.w * sx, box.y0 + box.h * 0.45, box.h * 0.05, 0, 7); q.fill(); } });
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.22); }, C.foam, { lip: 0.3, shadow: 0.2, rim: 0, alpha: 0.7 });
    P.innerShade(DK, { alpha: 0.25, blurPx: 5 });
  };
  const SEAL_MATS = H.printed(SEAL_PTS, paintSeal, { res: 0.95, cross: true });
  const seals = [];
  for (const [sx, sz, ph] of [[-118, -61, 0], [-102, -68, 1.5], [-88, -60, 3], [-76, -66, 4.5]]) {
    const card = makeCard(SEAL_PTS, { materials: SEAL_MATS, thickness: 0.07 });
    card.scale.setScalar(1.2);
    const h = hinge(card, { at: new THREE.Vector3(sx, -0.1, sz), yaw: 0.3, open: 0 });
    H.scene.add(h.group);
    seals.push({ h, x: sx, z: sz, ph });
  }

  // ---- aurora curtains: tall glowing prints far north, swaying like hanging cloth
  const paintAurora = (tone) => (P) => {
    const { box } = P;
    P.gradient(P2.mix(tone, C.ice, 0.25), P2.mix(tone, C.ink, 0.25), 0.15); P.felt(0.4);
    P.layer((q) => { for (let i = 0; i < 9; i++) { const x = box.x0 + box.w * (i / 9); q.fillRect(x, box.y0 - 1, box.w / 18, box.h + 2); } }, P2.shade(tone, 0.3), { lip: 0, shadow: 0, rim: 0, alpha: 0.65 });
    P.layer((q) => { q.beginPath(); q.moveTo(box.x0 - 1, box.y0 - 1); q.lineTo(box.x1 + 1, box.y0 - 1); q.lineTo(box.x1 + 1, box.y0 + box.h * 0.3); for (let i = 10; i >= 0; i--) q.lineTo(box.x0 + box.w * (i / 10), box.y0 + box.h * (0.3 + 0.1 * Math.abs(Math.sin(i * 1.7)))); q.closePath(); q.fill(); }, P2.mix(tone, C.ink, 0.45), { lip: 0, shadow: 0, rim: 0, alpha: 0.8 });
    P.draw((q) => { q.strokeStyle = P2.rgba(P2.shade(tone, 0.4), 0.5); q.lineWidth = 1.2 * P.px; for (let i = 0; i < 6; i++) { const x = box.x0 + box.w * (0.1 + 0.16 * i); q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.1); q.quadraticCurveTo(x + box.w * 0.03, box.y0 + box.h * 0.5, x - box.w * 0.02, box.y1 - box.h * 0.08); q.stroke(); } });
    P.glow((q) => { for (let i = 0; i < 5; i++) { const x = box.x0 + box.w * (0.1 + 0.2 * i); q.fillRect(x, box.y1 - box.h * 0.55, box.w * 0.04, box.h * 0.5); } });
    P.innerShade(P2.mix(C.ink, tone, 0.3), { alpha: 0.2, blurPx: 10 });
  };
  const aurora = [];
  const auroraSpecs = [
    { x: -118, z: Z0 + 3.5, w: 26, h: 7.5, tone: C.aurora1 },
    { x: -88, z: Z0 + 2.5, w: 24, h: 9, tone: C.aurora2 },
    { x: -70, z: Z0 + 4.5, w: 18, h: 6.5, tone: C.aurora3 },
  ];
  for (const A of auroraSpecs) {
    const pts = P2.shape.mound(rng, { w: A.w, h: A.h, lobes: 5, depth: 0.06 });
    const hh = H.popup(pts, paintAurora(A.tone), { x: A.x, z: A.z, yaw: 0.1, sway: 0.5, res: 0.7 });
    H.glowing(hh.group);
    aurora.push({ h: hh, x: A.x });
  }

  // ---- per-frame drive: the convoy ping-pongs the channel, cracks and floes answer its passing
  const LEG = X1 - X0 - 14;   // travel length
  const SPEED = 2.0;
  const PERIOD = (2 * LEG) / SPEED + 6;   // out + back + pauses
  function convoyU(t) {
    const lt = t % PERIOD;
    const legT = LEG / SPEED;
    if (lt < legT) return { u: lt / legT, dir: 1, turn: 0 };
    if (lt < legT + 3) return { u: 1, dir: 1, turn: Math.PI * smooth(0, 1, (lt - legT) / 3) };
    if (lt < legT * 2 + 3) return { u: 1 - (lt - legT - 3) / legT, dir: -1, turn: Math.PI };
    return { u: 0, dir: -1, turn: Math.PI * (1 - smooth(0, 1, (lt - legT * 2 - 3) / 3)) };
  }

  function update(dt, t) {
    const { u, dir, turn } = convoyU(t);
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      // followers keep station astern of the breaker in whichever direction the convoy steams
      const sx = X0 + 7 + u * LEG - dir * i * 11;
      s.h.group.position.x = sx;
      s.h.group.position.z = Math.max(Z0 + 1.5, Math.min(Z1 - 1.5, zc(sx) + i * 0.7));
      s.h.group.rotation.y = turn;
      if (i === 0) s.node.rotation.z = Math.sin(sx * 0.7) * 0.02;
    }
    // crew ride their ships (offsets mirrored when the convoy steams back west)
    for (const cr of crews) {
      cr.it.x = cr.s.h.group.position.x + dir * cr.ox;
      cr.it.z = cr.s.h.group.position.z + cr.oz;
    }
    const bowX = ships[0].h.group.position.x + (dir === 1 ? 5 : -5);

    // cracks open as the breaker closes within 14 units, then settle half-open behind
    for (const c of cracks) {
      const dx = (c.x - bowX) * dir;
      const open = smooth(14, 5, dx) * (dx > -26 ? 1 : 0.7);
      const k = Math.min(1, Math.max(0.15, open)) * (0.75 + 0.25 * Math.sin(t * 1.3 + c.jit * 6));
      c.h.pivot.rotation.x = FLAT * (1 - k * 0.85);
    }
    // floes tilt beside the passing hulls, then rock back; static crowd just breathes
    for (const f of floes) {
      if (f.static) {
        const k = 0.55 + 0.2 * Math.sin(t * 0.6 + f.ph);
        f.h.pivot.rotation.x = FLAT * (1 - k);
        continue;
      }
      const dx = Math.abs(f.x - bowX) + 2;
      const near = smooth(9, 2, dx);
      const base = 0.4 + 0.15 * Math.sin(t * 0.7 + f.ph);
      const k = Math.min(1, base + near * 0.8);
      f.h.pivot.rotation.x = FLAT * (1 - k);
    }
    // bears amble the floe edge there and back, cub lagging
    for (const b of bears) {
      const u = ((t * 0.55 - b.lag) % 12) / 12;
      const wu = u < 0.5 ? u * 2 : (1 - u) * 2;
      const x = lerp(BEAR_HOME.x, BEAR_HOME.x1, wu) + b.off;
      const z = lerp(BEAR_HOME.z, BEAR_HOME.z1, wu);
      b.h.group.position.x = x; b.h.group.position.z = z;
      b.h.group.rotation.y = (u < 0.5 ? 0.4 : 0.4 + Math.PI) + Math.sin(t * 3 + b.off) * 0.06;
      b.h.pivot.rotation.x = Math.sin(t * 5 + b.off * 3) * 0.03;
    }
    // seals bob
    for (const sl of seals) {
      const k = 0.6 + 0.4 * Math.sin(t * 0.9 + sl.ph);
      sl.h.pivot.rotation.x = FLAT * (1 - k);
      sl.h.group.position.y = -0.1 + Math.sin(t * 1.1 + sl.ph) * 0.06;
    }
    // aurora sways (the hinge sway runs; add a slow ripple)
    for (const A of aurora) {
      A.h.pivot.rotation.z = Math.sin(t * 0.4 + A.x) * 0.02;
    }
  }

  function reset() {
    for (const s of ships) { s.h.group.position.set(s.x0, 0.02, zc(s.x0) + s.dz); s.h.group.rotation.y = 0; }
    update(0, 0);
  }

  return { update, reset };
}

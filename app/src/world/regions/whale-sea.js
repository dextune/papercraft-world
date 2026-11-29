// zone_whales.js — the calm whale sea SW of the world: mother and calf whales breathing, dorsal fins
// gliding their lanes, breaches arcing out of the water on a continuous loop, spout geysers, drifting
// mist banks, small fishing boats with sailors watching. Idioms copied from chapters/01_whales/whales.js.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge, prismFold } from 'papercraft/lib/paperkit-3d.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const C = {
  sea: '#3d7386', seaDeep: '#2a5468', seaLight: '#6999a8', foam: '#f4eedd', ink: '#2a2b30',
  cloudShade: '#c3c2bc', cloudDeep: '#9aa4a8', mist: '#ece6d4',
  whale: '#465e6e', whaleDark: '#2c3e4c', whaleLight: '#7d9aa8', belly: '#ddd6c2',
  hull: '#6a4a34', hullDark: '#4a3222', cream: '#efe6d2', rust: '#a8643c', sail: '#f0e8d4', sailShade: '#c8b89a',
};
const DK = P2.mix(C.ink, C.seaDeep, 0.35);
const TAU = Math.PI * 2;
const FLAT = -Math.PI / 2 + 0.01;
const rng = P2.rng(5000);
const seed = () => Math.floor(rng() * 0xfffff) + 1;

// ----------------------------------------------------------------------------------------------------------------------
// shared prints
// ----------------------------------------------------------------------------------------------------------------------
function paintMist(P) {
  const { box } = P;
  P.gradient(P2.shade(C.mist, 0.28), P2.mix(C.cloudShade, C.seaLight, 0.5), 0.4); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, P2.mix(C.cloudShade, C.seaLight, 0.62), { lip: 0, shadow: 0, rim: 0 });
  P.marks('dab', { color: P2.mix(C.cloudShade, C.seaLight, 0.4), alpha: 0.15, size: 0.12, density: 0.9 });
  P.innerShade(P2.mix(C.cloudDeep, C.sea, 0.4), { alpha: 0.17, blurPx: 14 });
}
function paintWhale(P) {
  P.gradient(C.whale, C.whaleDark, 0.35); P.felt(0.55);
  P.layer((q) => {
    q.beginPath(); q.moveTo(-0.1, -0.7); q.lineTo(4.38, -0.7); q.lineTo(4.38, 0.66);
    q.quadraticCurveTo(2.5, 0.48, 1.45, 0.45);
    q.quadraticCurveTo(0.4, 0.49, -0.1, 0.65); q.closePath(); q.fill();
  }, P2.mix(C.belly, C.whaleLight, 0.25), { lip: 0.35, shadow: 0.2, rim: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba(C.whaleDark, 0.52); q.lineWidth = 0.029; q.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const y = 0.08 + i * 0.073;
      q.beginPath(); q.moveTo(0.36 + i * 0.02, y);
      q.quadraticCurveTo(0.96, y - 0.12, 1.62 + i * 0.1, y - 0.06); q.stroke();
    }
    q.beginPath(); q.moveTo(1.84, 0.48); q.quadraticCurveTo(2.32, 0.29, 2.97, -0.38); q.stroke();
    q.strokeStyle = P2.rgba(C.whaleLight, 0.72); q.lineWidth = 0.045;
    q.beginPath(); q.moveTo(0.27, 0.88); q.quadraticCurveTo(1.16, 1.46, 2.26, 1.23); q.stroke();
    q.beginPath(); q.moveTo(3.0, 1.13); q.quadraticCurveTo(4.52, 0.91, 4.92, 1.65); q.stroke();
    q.fillStyle = C.whaleDark; q.beginPath(); q.arc(0.57, 0.76, 0.085, 0, TAU); q.fill();
    q.fillStyle = C.belly; q.beginPath(); q.arc(0.54, 0.79, 0.028, 0, TAU); q.fill();
  });
  P.marks('dab', { color: C.whaleLight, alpha: 0.22, size: 0.075, density: 1.1 });
  P.innerShade(DK, { alpha: 0.26, blurPx: 7 });
}
function paintSpout(P) {
  const { box } = P;
  P.gradient(P2.shade(C.foam, 0.16), P2.mix(C.foam, C.seaLight, 0.35), 0.5); P.felt(0.5);
  P.layer((q) => { for (let i = 0; i < 7; i++) { const x = box.x0 + box.w * (0.06 + 0.14 * i); q.fillRect(x, box.y0 - 1, box.w * 0.055, box.h + 2); } }, P2.shade(C.foam, 0.28), { lip: 0, shadow: 0, rim: 0, alpha: 0.75 });
  P.layer((q) => { for (let i = 0; i < 6; i++) { const x = box.x0 + box.w * (0.12 + 0.16 * i); q.beginPath(); q.ellipse(x, box.y0 + box.h * (0.2 + 0.12 * (i % 3)), box.w * 0.09, box.h * 0.05, 0.3, 0, 7); q.fill(); } }, P2.mix(C.foam, C.seaLight, 0.25), { lip: 0, shadow: 0, rim: 0, alpha: 0.6 });
  P.draw((q) => { q.strokeStyle = P2.rgba(C.seaLight, 0.5); q.lineWidth = 1.0 * P.px; q.lineCap = 'round'; for (let i = 0; i < 3; i++) { const x = box.x0 + box.w * (0.25 + 0.25 * i); q.beginPath(); q.moveTo(x, box.y0); q.quadraticCurveTo(x + box.w * 0.1, box.y0 + box.h * 0.5, x - box.w * 0.05, box.y1); q.stroke(); } });
  P.marks('dab', { color: P2.shade(C.foam, 0.2), alpha: 0.3, size: 0.06, density: 1.1 });
  P.innerShade(P2.mix(C.cloudDeep, C.sea, 0.4), { alpha: 0.2, blurPx: 8 });
}
function paintSplash(P) {
  const { box } = P;
  P.gradient(C.foam, P2.mix(C.foam, C.seaLight, 0.4), 0.4); P.felt(0.6);
  P.draw((q) => { q.strokeStyle = P2.rgba(C.seaLight, 0.55); q.lineWidth = 1.3 * P.px; q.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = box.x0 + box.w * (0.12 + 0.19 * i), y = box.y0 + box.h * (0.5 + 0.2 * ((i * 3) % 2)), r = box.h * 0.15; q.beginPath(); q.arc(x, y, r, 0.4, 4.4); q.stroke(); } });
  P.marks('dab', { color: C.seaLight, alpha: 0.22, size: 0.08, density: 1.1 });
  P.innerShade(P2.mix(C.cloudDeep, C.sea, 0.5), { alpha: 0.18, blurPx: 6 });
}
function paintHullBoat(P) {
  const { box } = P;
  P.gradient(C.hull, C.hullDark, 0.12); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.26 + 1); }, P2.mix(C.ink, C.seaDeep, 0.35), { lip: 0.4, shadow: 0.6 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.68, box.w + 2, box.h * 0.1); }, C.cream, { lip: 0.5, shadow: 0.5, rim: 0 });
  P.innerShade(C.ink, { alpha: 0.3, blurPx: 7 });
}
function paintSailSmall(P) {
  const { box } = P;
  P.gradient(P2.shade(C.sail, 0.1), C.sailShade, 0.2); P.felt(0.5);
  P.draw((q) => { q.strokeStyle = P2.rgba(P2.mix(C.ink, C.sailShade, 0.4), 0.5); q.lineWidth = 0.9 * P.px; for (let i = 1; i < 4; i++) { const y = box.y0 + box.h * (i / 4); q.beginPath(); q.moveTo(box.x0, y); q.quadraticCurveTo(box.x0 + box.w * 0.5, y + box.h * 0.05, box.x1, y); q.stroke(); } });
  P.innerShade(DK, { alpha: 0.24, blurPx: 6 });
}

export function buildWhalesZone(H, zone, folk, ctx) {
  const X0 = zone.cx - zone.w / 2 + 7, X1 = zone.cx + zone.w / 2 - 7;   // [-131, -73]
  const Z0 = zone.cz - zone.h / 2 + 7, Z1 = zone.cz + zone.h / 2 - 7;   // [6, 58]

  // ---- the whales: mother + calf + one adult, the folded breach rig of chapter 01
  const WHALE_PTS = [
    [0.0, 0.36], [0.08, 0.8], [0.38, 1.18], [0.9, 1.44], [1.52, 1.52], [2.28, 1.43],
    [2.48, 1.50], [2.59, 1.77], [2.51, 1.95], [2.74, 1.88], [2.96, 1.55],
    [3.32, 1.23], [4.02, 1.07], [4.43, 1.12],
    [4.85, 1.45], [5.1, 1.8],
    [4.72, 1.8], [4.46, 2.14], [4.55, 2.5], [4.96, 2.48],
    [5.27, 2.17],
    [5.62, 2.53], [6.1, 2.45], [5.99, 2.05], [5.55, 1.83],
    [5.28, 1.45], [4.92, 1.17], [4.51, 0.82], [3.62, 0.49],
    [2.65, 0.24], [3.06, -0.39], [2.89, -0.57], [2.47, -0.44], [1.81, 0.05],
    [1.39, -0.01], [0.77, 0.05], [0.27, 0.14],
  ];
  const [whaleFace, whaleEdge] = H.printed(WHALE_PTS, paintWhale, { res: 1.1 });
  const whaleMats = [whaleFace, whaleEdge, whaleFace];
  function makeWhale(bodyScale) {
    const root = new THREE.Group();
    const yawG = new THREE.Group();
    root.add(yawG);
    H.scene.add(root);
    const card = makeCard(WHALE_PTS, { materials: whaleMats, thickness: 0.07 });
    card.scale.setScalar(bodyScale);
    card.position.x = -3 * bodyScale;
    const pivot = new THREE.Group();
    pivot.add(card);
    yawG.add(pivot);
    return { root, yawG, pivot, total: 6.1 * bodyScale };
  }
  const whales = [
    { id: 'calf', scale: 1.4 },
    { id: 'mother', scale: 2.1 },
    { id: 'bull', scale: 1.8 },
  ].map((w) => ({ ...w, rig: makeWhale(w.scale) }));

  // continuous breaches: each whale leaps again and again on its own period
  const BREACHES = [
    { w: 1, per: 13, ph: 2.0, dur: 3.0, x: -100, z: 24, dir: 0.15 },   // the mother
    { w: 0, per: 9, ph: 6.5, dur: 2.2, x: -108, z: 30, dir: 0.25 },   // the calf, close by
    { w: 2, per: 16, ph: 10.0, dur: 2.8, x: -86, z: 16, dir: Math.PI - 0.4 },  // the bull, further out
  ].map((b) => {
    const camAz = 8 * Math.PI / 180;
    const leapDir = -camAz + (b.dir > Math.PI / 2 ? Math.PI : 0);
    const W = whales[b.w].rig;
    W.root.position.set(b.x, 0.02, b.z);
    W.yawG.rotation.y = Math.PI - leapDir;
    return { ...b, leapDir, splashed: { out: false, in: false } };
  });

  // ---- splash rings: circles of flat foam dashes sailing outward
  const SPLASH_MATS = H.printed([[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], paintSplash, { res: 0.9, cross: true });
  const DASH_PTS = [[-0.55, -0.09], [0.4, -0.09], [0.55, 0], [0.4, 0.09], [-0.55, 0.09]];
  const DASH_MATS = H.printed(DASH_PTS, paintSplash, { res: 0.8, cross: true });
  const RING_N = 12;
  function makeRing() {
    const g = new THREE.Group(); g.visible = false; H.scene.add(g);
    const dashes = [];
    for (let i = 0; i < RING_N; i++) {
      const card = makeCard(DASH_PTS, { materials: DASH_MATS, thickness: 0.05 });
      const a = (i / RING_N) * TAU + (i % 3) * 0.14;
      card.rotation.order = 'YXZ';
      card.rotation.x = -Math.PI / 2;
      card.rotation.y = 0;
      card.rotation.z = Math.PI / 2;
      g.add(card);
      dashes.push({ card, a });
    }
    return { g, dashes, t0: -1, x: 0, z: 0, r0: 1, grow: 3, dur: 1.4, dip: 0 };
  }
  const rings = Array.from({ length: 10 }, makeRing);
  function splashRing(x, z, r0, grow, dur, t, dip = 0.05) {
    const R = rings.find((r) => r.t0 < 0) || rings[0];
    Object.assign(R, { t0: t, x, z, r0, grow, dur, dip });
  }

  // splash crest cards popping at exit/entry
  const SPLASH_PTS = P2.roughen(P2.shape.waves(rng, { w: 2.2, h: 0.9, crests: 3 }), rng, { amp: 0.02 });
  function makeSplashCrest() {
    const card = makeCard(SPLASH_PTS, { materials: SPLASH_MATS, thickness: 0.08 });
    const h = hinge(card, { at: new THREE.Vector3(), yaw: 0, open: 0 });
    h.pivot.rotation.x = FLAT;
    h.group.visible = false;
    H.scene.add(h.group);
    return { h, t0: -1, dur: 1.1 };
  }
  const crests = Array.from({ length: 12 }, makeSplashCrest);
  function splashCrest(x, z, yaw, scale, t, dur = 1.1) {
    const c = crests.find((c2) => c2.t0 < 0) || crests[0];
    c.t0 = t; c.dur = dur;
    c.h.group.visible = true;
    c.h.group.position.set(x, 0.02, z);
    c.h.group.rotation.y = yaw;
    c.h.pivot.children[0].scale.setScalar(scale);
  }

  // ---- spout geysers: nested rising strips with a foam puff, looping on staggered clocks
  const STRIP_PTS = [[-0.8, 0], [0.8, 0], [0.85, 1.15], [-0.85, 1.15]];
  const PUFF_PTS = P2.shape.mound(rng, { w: 1.7, h: 1.2, lobes: 5, depth: 0.25 });
  const STRIP_MATS = H.printed(STRIP_PTS, paintSpout, { res: 0.95, cross: true });
  const PUFF_MATS = H.printed(PUFF_PTS, paintSpout, { res: 0.95, cross: true });
  const confetti = ctx.life ? ctx.life.bursts({ capacity: 120, cut: 'confetti', colors: ['#f4eedd', '#dfe9e4', '#bcd4d2', '#f4eedd'], size: [0.14, 0.3], gravity: 2.4, drag: 1.6 }) : null;
  const SPOUT_LANES = [
    { x: -112, z: 18, per: 5.5, ph: 0, hold: 5.5, sc: 2.2 },
    { x: -96, z: 34, per: 6.0, ph: 1.5, hold: 6.0, sc: 2.6 },
    { x: -84, z: 24, per: 5.0, ph: 2.9, hold: 5.0, sc: 2.0 },
    { x: -118, z: 40, per: 6.5, ph: 4.2, hold: 6.5, sc: 2.4 },
  ];
  SPOUT_LANES.push({ x: -102, z: 14, per: 5.8, ph: 0.7, hold: 5.8, sc: 2.3 });
  const SPOUTS = SPOUT_LANES.map((sp) => {
    const strips = [];
    for (let i = 0; i < 3; i++) {
      const card = makeCard(STRIP_PTS, { materials: STRIP_MATS, thickness: 0.07 });
      card.scale.set(sp.sc * 1.7 * (1 - i * 0.12), sp.sc * (2.8 - i * 0.3), 1); card.userData.baseY = sp.sc * (2.8 - i * 0.3); card.userData.baseX = sp.sc * 1.7 * (1 - i * 0.12);
      const h = hinge(card, { at: new THREE.Vector3(sp.x, -0.12 + i * 0.02, sp.z), yaw: (i - 1) * 0.85, open: 0 });
      H.scene.add(h.group);
      strips.push(h);
    }
    const puffCard = makeCard(PUFF_PTS, { materials: PUFF_MATS, thickness: 0.07 });
    puffCard.scale.setScalar(sp.sc);
    const ph2 = hinge(puffCard, { at: new THREE.Vector3(sp.x, 1.55 * sp.sc, sp.z), yaw: 0.1, open: 0 });
    H.scene.add(ph2.group);
    return { ...sp, strips, ph: ph2, puffed: false };
  });

  // ---- surfaced whale backs: big arched broadside silhouettes gliding forever — the whale sea's
  //      constant population, visible at tour distance, diving under and resurfacing on slow clocks
  const BACK_PTS = [
    [-4.4, 0], [-4.35, 0.35], [-4.0, 0.62], [-3.4, 0.85], [-2.6, 1.0], [-1.8, 1.06],
    [-1.2, 1.02], [-0.9, 1.3], [-0.62, 1.45], [-0.34, 1.28], [-0.2, 1.0],   // the dorsal fin
    [0.4, 0.88], [1.2, 0.72], [2.0, 0.52], [2.8, 0.34], [3.5, 0.18], [4.2, 0.06], [4.4, 0],
  ];
  const paintBack = (P) => {
    const { box } = P;
    P.gradient(P2.mix(C.whale, C.whaleLight, 0.25), C.whaleDark, 0.3); P.felt(0.55);
    // cream flash of the belly at the waterline near the head
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y1 - box.h * 0.16, box.w + 2, box.h * 0.16 + 1); }, P2.mix(C.foam, C.seaLight, 0.3), { lip: 0.4, shadow: 0.25, rim: 0, alpha: 0.85 });
    P.draw((q) => {
      q.strokeStyle = P2.rgba(C.whaleLight, 0.6); q.lineWidth = 1.2 * P.px; q.lineCap = 'round';
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.15, box.y0 + box.h * 0.62);
      q.quadraticCurveTo(box.x0 + box.w * 0.4, box.y0 + box.h * 0.8, box.x0 + box.w * 0.7, box.y0 + box.h * 0.55); q.stroke();
    });
    P.marks('dab', { color: C.whaleLight, alpha: 0.2, size: 0.07, density: 1 });
    P.innerShade(DK, { alpha: 0.26, blurPx: 6 });
  };
  const BACK_MATS = H.printed(BACK_PTS, paintBack, { res: 1.0, cross: true });
  // broadside yaw: the silhouette plane faces the southern camera (yaw ~ +-small); the glide carries it
  const BACK_LANES = [
    { cx: -104, cz: 22, r: 15, sp: 0.055, ph: 0, sc: 1.25, dive: 34, dph: 4 },      // the mother's ground
    { cx: -110, cz: 30, r: 10, sp: 0.07, ph: 2.2, sc: 0.7, dive: 26, dph: 12 },     // the calf beside her
    { cx: -90, cz: 38, r: 13, sp: -0.05, ph: 4.0, sc: 1.1, dive: 30, dph: 20 },     // a second adult east
    { cx: -120, cz: 42, r: 12, sp: 0.06, ph: 1.2, sc: 0.95, dive: 38, dph: 28 },    // one far west
  ];
  const backs = BACK_LANES.map((L) => {
    const card = makeCard(BACK_PTS, { materials: BACK_MATS, thickness: 0.09 });
    card.scale.setScalar(L.sc * 1.9);
    const h = hinge(card, { at: new THREE.Vector3(L.cx, -0.2, L.cz), yaw: 0, open: 1, flat: 0 });
    H.scene.add(h.group);
    return { h, ...L };
  });

  // ---- dorsal fins gliding their lanes forever (ping-pong across the sea)
  const FIN_PTS = [[-0.8, 0], [-0.55, 0.3], [-0.1, 0.62], [0.3, 0.5], [0.62, 0.2], [0.8, 0]];
  const paintFin = (P) => {
    const { box } = P;
    P.gradient(P2.mix(C.whaleLight, C.whale, 0.55), P2.mix(C.whale, '#2f4254', 0.5), 0.2); P.felt(0.55);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.25); }, C.foam, { lip: 0.3, shadow: 0.2, rim: 0, alpha: 0.8 });
    P.marks('hatch', { color: '#2a3c4c', alpha: 0.3, size: 0.08, angle: 1.0, width: 1.1, density: 0.8 });
    P.innerShade(DK, { alpha: 0.25, blurPx: 6 });
  };
  const FIN_MATS = H.printed(FIN_PTS, paintFin, { res: 0.95, cross: true });
  const FIN_LANES = [
    { x0: -82, z0: 46, x1: -120, z1: 34, dur: 30, ph: 8, sc: 1.2 },
    { x0: -94, z0: 8, x1: -118, z1: 22, dur: 24, ph: 4, sc: 1.1 },
  ];
  const fins = FIN_LANES.map((f) => {
    const card = makeCard(FIN_PTS, { materials: FIN_MATS, thickness: 0.08 });
    card.scale.setScalar(f.sc * 2.6);
    const h = hinge(card, { at: new THREE.Vector3(f.x0, -0.3, f.z0), yaw: 0, open: 0 });
    H.scene.add(h.group);
    return { h, ...f };
  });

  // ---- waterline foam: a flat foam-edged ellipse card hugging each back/fin where it breaks the surface,
  //      fading as it dives — the "slick" a real whale leaves at the waterline
  const SLINE_PTS = [[-1, 0], [-0.9, 0.1], [-0.55, 0.2], [0, 0.24], [0.55, 0.2], [0.9, 0.1], [1, 0], [0.9, -0.1], [0.55, -0.2], [0, -0.24], [-0.55, -0.2], [-0.9, -0.1]];
  const paintSlick = (P) => {
    const { box } = P;
    P.gradient(P2.rgba ? '#dfe8e4' : '#dfe8e4', '#c8d8d4', 0.3); P.felt(0.4);
    P.layer((q) => { q.beginPath(); q.ellipse(0, 0, box.w * 0.5, box.h * 0.5, 0, 0, Math.PI * 2); q.stroke(); }, P2.rgba(C.foam, 0.9), { lip: 0, shadow: 0, rim: 0, alpha: 0.85 });
    P.marks('dab', { color: P2.rgba(C.foam, 0.8), alpha: 0.4, size: 0.05, density: 1.4 });
  };
  const [slickMat] = H.printed(SLINE_PTS, paintSlick, { res: 0.6 });
  slickMat.transparent = true; slickMat.opacity = 0.55; slickMat.depthWrite = false;
  const mkSlick = (sc) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(SLINE_PTS.map(([x, y]) => new THREE.Vector2(x, y)))), slickMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.05;
    m.scale.setScalar(sc);
    m.castShadow = false; m.receiveShadow = false;
    H.scene.add(m);
    return m;
  };
  for (const bk of backs) bk.slick = mkSlick(3.2 * bk.sc);
  for (const f of fins) f.slick = mkSlick(1.6 * f.sc);

  // ---- mist banks drifting along the edges of the whale sea
  const mists = [];
  for (const [mx, mz, mw, mh, yw] of [
    [-122, 54, 13, 0.8, 0.15], [-84, 52, 11, 0.75, -0.05], [-76, 14, 9, 0.7, -0.3],
  ]) {
    const h = H.popup(P2.shape.mound(rng, { w: mw, h: mh, lobes: 12, depth: 0.45 }), paintMist, { x: mx, z: mz, yaw: yw, sway: 0.12, res: 0.6 });
    mists.push({ h, x: mx, z: mz, ph: rng() * 6 });
  }

  // ---- two small fishing boats with sailor folk watching the whales
  const boats = [];
  const SAIL_PTS = [[-0.02, 0], [1.5, 0.1], [1.35, 1.3], [0.1, 1.7], [-0.06, 1.4]];
  const SAIL_MATS = H.printed(SAIL_PTS, paintSailSmall, { res: 0.9, cross: true });
  for (const [bx, bz, byaw, i] of [[-92, 40, 0.5, 0], [-110, 12, -2.6, 1]]) {
    const len = 7.0, wid = 2.2, hh = 1.0;
    const c = len / 2 - 0.3;
    const fp = [[-c, 0], [c, 0], [len / 2 + 0.25, -wid / 2], [c, -wid], [-c, -wid]];
    const node = prismFold(fp, {
      h: hh, roof: 'flat', paper: H.paper, seed: seed(), thickness: 0.08, edgeWidth: 0.06,
      paints: { wall: paintHullBoat, roof: paintHullBoat },
      print: { ...H.cardOpts(bx, bz), pxPerUnit: 30, effects: 0 },
    });
    node.userData.follow(1);
    const handle = H.popup(null, null, { node, x: bx, z: bz, yaw: byaw, height: hh + 0.5, level: true, sway: 0.03 });
    boats.push({ h: handle, node, x: bx, z: bz, yaw: byaw, ph: i * 2.4 });
    // a small sail riding the deck so the skiffs read as boats at distance
    const sailCard = makeCard(SAIL_PTS, { materials: SAIL_MATS, thickness: 0.07 });
    const sh = hinge(sailCard, { at: new THREE.Vector3(0, 0.02, 0), yaw: Math.PI / 2, open: 1, rest: 0, flat: 0 });
    sh.group.position.set(0.3, hh * 0.8, -wid / 2);
    node.userData.top.add(sh.group);
    // sailors standing the deck, watching the breaches
    const ca = Math.cos(byaw), sa = Math.sin(byaw);
    folk.add(bx + ca * 0.8, bz - sa * 0.8, { y: hh * 0.95, yaw: byaw + 0.4, kind: 'sailor' });
    folk.add(bx - ca * 1.2, bz + sa * 1.2, { y: hh * 0.95, yaw: byaw - 0.3, kind: 'sailor' });
  }
  folk.add(-91, 40.8, { y: 0.75, yaw: 0.2, kind: 'child' });   // a fisher child at the bow of boat 1

  // ---- per-frame drive
  function update(dt, t) {
    // whales breach on their looping clocks
    for (const b of BREACHES) {
      const W = whales[b.w].rig;
      const lt = (t + b.ph) % b.per;
      const u = lt / b.dur;
      const active = u > 0 && u < 1;
      W.root.visible = u > -0.05 && u < 1.1;
      const inWater = active ? smooth(0.02, 0.14, u) * (1 - smooth(0.84, 0.99, u)) : 0;
      const rock = active ? lerp(lerp(-0.62, -0.22, smooth(0.05, 0.5, u)), 0.54, smooth(0.53, 0.96, u)) : 0;
      const presentation = b.dir > Math.PI / 2 ? -0.47 : 0.47;
      W.pivot.rotation.x = presentation * inWater;
      W.pivot.rotation.z = rock * inWater;
      W.root.position.y = 0.02 - W.total * 0.40 * (1 - inWater) + W.total * 0.24 * inWater * Math.sin(Math.PI * Math.min(1, u));
      if (active) {
        const creep = Math.sin(Math.min(1, u) * Math.PI) * W.total * 0.33;
        W.root.position.x = b.x + Math.cos(b.leapDir) * creep;
        W.root.position.z = b.z + Math.sin(b.leapDir) * creep;
        if (!b.splashed.out && u > 0.1) {
          b.splashed.out = true;
          splashCrest(b.x, b.z, b.leapDir + Math.PI / 2, 1.1 * whales[b.w].scale * 0.8, t);
          splashRing(b.x, b.z, 0.8, 3.2 * whales[b.w].scale, 1.5, t);
        }
        if (!b.splashed.in && u > 0.86) {
          b.splashed.in = true;
          const sc = whales[b.w].scale;
          const ex = W.root.position.x + Math.cos(b.leapDir) * W.total * 0.4, ez = W.root.position.z + Math.sin(b.leapDir) * W.total * 0.4;
          splashCrest(ex, ez, b.leapDir + Math.PI / 2, 1.5 * sc * 0.8, t, 1.4);
          splashRing(ex, ez, 1.0, 4.0 * sc, 1.9, t);
          splashRing(ex, ez, 0.6, 2.6 * sc, 1.5, t + 0.22);
          if (confetti) confetti.spawn([ex, 0.5, ez], { count: 24, colors: ['#f4eedd', '#dfe9e4', '#bcd4d2', '#f4eedd'], speed: 3.2 + sc, scale: 1.1 });
        }
      } else if (u > 1.2 || u < 0) {
        b.splashed.out = b.splashed.in = false;
      }
    }

    // popup hinges are stepped nowhere else: open the mist banks (and any popup pieces) every frame
    for (const m of mists) m.h.update(dt);

    // surfaced backs glide their territories, broadside to the lens, diving and resurfacing slowly
    for (const bk of backs) {
      const a = t * bk.sp + bk.ph;
      const x = bk.cx + Math.cos(a) * bk.r, z = bk.cz + Math.sin(a) * bk.r * 0.6;
      bk.h.group.position.x = x; bk.h.group.position.z = z;
      bk.h.group.rotation.y = Math.atan2(-Math.sin(a) * bk.sp, Math.cos(a) * bk.sp * 0.6) + Math.PI / 2 + Math.sin(t * 0.3 + bk.ph) * 0.06;
      // the dive cycle: sink smooth and slow, run shallow, rise again
      const du = ((t + bk.dph) % bk.dive) / bk.dive;
      const depth = du < 0.62 ? 0 : smooth(0.62, 0.72, du) * (1 - smooth(0.88, 0.98, du));
      bk.h.group.position.y = -0.2 - depth * 2.2 + Math.sin(t * 0.5 + bk.ph) * 0.08;
      bk.h.pivot.rotation.x = 0;   // raw hinges never update themselves: the back stands upright always
      bk.h.pivot.rotation.z = Math.sin(t * 0.4 + bk.ph * 2) * 0.02;
      if (bk.slick) {
        bk.slick.position.x = x; bk.slick.position.z = z;
        const kw = 1 - depth;   // the slick fades as the whale sounds
        bk.slick.visible = kw > 0.12;
        bk.slick.scale.setScalar(3.2 * bk.sc * (0.85 + 0.15 * kw + Math.sin(t * 0.7 + bk.ph) * 0.04));
      }
    }
    // fins ping-pong their lanes, mostly submerged
    for (const f of fins) {
      const u = (((t + f.ph) % f.dur) / f.dur);
      const wu = u < 0.5 ? u * 2 : (1 - u) * 2;
      const x = lerp(f.x0, f.x1, wu), z = lerp(f.z0, f.z1, wu);
      f.h.group.position.x = x; f.h.group.position.z = z;
      const dir = u < 0.5 ? 1 : -1;
      f.h.group.rotation.y = Math.atan2((f.x1 - f.x0) * dir, (f.z1 - f.z0) * dir) + Math.sin(t * 0.8 + f.z0) * 0.08;
      f.h.pivot.rotation.x = FLAT * (1 - (0.75 + 0.25 * Math.sin(t * 0.6 + f.ph)));
      if (f.slick) {
        f.slick.position.x = x; f.slick.position.z = z;
        f.slick.scale.setScalar(1.6 * f.sc * (0.9 + Math.sin(t * 0.8 + f.ph) * 0.08));
      }
    }

    // spouts loop: nested strips open in sequence, the puff pops, foam confetti sprays the crest
    for (const s of SPOUTS) {
      const u = ((t + s.ph) % s.per) / s.hold;
      const on = u > 0 && u < 1;
      for (let i = 0; i < 3; i++) {
        const k = on ? smooth(0.0 + i * 0.07, 0.14 + i * 0.07, u) * (1 - smooth(0.72 + i * 0.05, 0.95 + i * 0.05, u)) : 0;
        s.strips[i].pivot.rotation.x = 0;   // always upright: the column GROWS rather than folding
        const st = s.strips[i].pivot.children[0];
        st.visible = k > 0.03;
        st.scale.y = st.userData.baseY * Math.max(0.02, k);
        st.scale.x = st.userData.baseX * Math.min(1, k * 2.5);
      }
      const kp = on ? smooth(0.14, 0.3, u) * (1 - smooth(0.75, 0.97, u)) : 0;
      s.ph.pivot.rotation.x = 0;
      const pp = s.ph.pivot.children[0];
      pp.visible = kp > 0.03; pp.scale.setScalar(s.sc * (0.7 + 2.2 * Math.min(1, Math.max(0, (u - 0.16) / 0.3))) * Math.max(0.02, kp));
      if (on && !s.puffed && u > 0.2) {
        s.puffed = true;
        if (confetti) confetti.spawn([s.x, 1.8 * s.sc, s.z], { count: 22, speed: 2.4, scale: 1.1 });
      }
      if (!on) s.puffed = false;
    }

    // rings expand and settle
    for (const R of rings) {
      if (R.t0 < 0) { R.g.visible = false; continue; }
      const u = (t - R.t0) / R.dur;
      if (u < 0 || u > 1) { R.g.visible = false; if (u > 1) R.t0 = -1; continue; }
      const r = R.r0 + R.grow * (1 - Math.pow(1 - u, 2));
      R.g.visible = true;
      R.g.position.set(R.x, 0.05 - R.dip * u * u, R.z);
      for (const d of R.dashes) d.card.position.set(Math.cos(d.a) * r, 0, Math.sin(d.a) * r);
    }

    // splash crests pop and fold
    for (const c of crests) {
      if (c.t0 < 0) { c.h.group.visible = false; continue; }
      const u = (t - c.t0) / c.dur;
      if (u < 0) continue;
      if (u > 1) { c.h.pivot.rotation.x = FLAT; c.h.group.visible = false; c.t0 = -1; continue; }
      const k = smooth(0, 0.18, u) * (1 - smooth(0.55, 1, u));
      c.h.pivot.rotation.x = FLAT * (1 - k);
    }

    // mist banks breathe and drift slowly
    for (const m of mists) {
      m.h.group.position.x = m.x + Math.sin(t * 0.05 + m.ph) * 2.2;
    }

    // boats rock at anchor
    for (const bt of boats) {
      bt.node.rotation.z = Math.sin(t * 0.8 + bt.ph) * 0.022;
      bt.h.group.position.y = 0.02 + Math.sin(t * 0.6 + bt.ph) * 0.05;
    }
  }

  function reset() {
    for (const R of rings) { R.t0 = -1; R.g.visible = false; }
    for (const c of crests) { c.t0 = -1; c.h.pivot.rotation.x = FLAT; }
    for (const b of BREACHES) b.splashed.out = b.splashed.in = false;
    update(0, 0);
  }

  return { update, reset };
}

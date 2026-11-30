import { legacyIslandReference } from '../../assets/buildings/legacy-home-reservation.js';
import { ISLAND_TYPES, chooseRuralType, islandFootprint } from '../../assets/buildings/rural-home-types.js';
// zone_volcano.js — the volcanic island E: the layered cone with a glowing crater, uv-scrolled lava
// ribbons running down to the sea, ember bursts and a smoke column on a continuous eruption loop,
// a lit-window village at the shore and sailing ships fleeing offshore. Idioms copied from
// chapters/06_volcano/volcano.js.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge, prismFold, crossCard } from 'papercraft/lib/paperkit-3d.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const C = {
  sea: '#2c3e52', seaDeep: '#1e2c3e',
  landDark: '#332822', rock: '#5a4a3c', ash: '#6a5c50', sand: '#8a7460',
  lava: '#e85818', lavaHot: '#ffb830', lavaDeep: '#8c1e08', ember: '#ff7020',
  cream: '#efe6d2', ink: '#221c18', roof: '#7a3a28', wall: '#c8b498', wallDark: '#9a8468',
  sail: '#f0e8d4', sailShade: '#c8b89a', smoke: '#3a3230', smokeLi: '#5a4e48',
  window: '#ffd890',
};
const DK = P2.mix(C.ink, C.lava, 0.15);
const TAU = Math.PI * 2;
const FLAT = -Math.PI / 2 + 0.01;
const rng = P2.rng(6600);
const seed = () => Math.floor(rng() * 0xfffff) + 1;

// island anchors (printed ellipse centre 122,-2 radii 17x19)
const ISL = { x: 120, z: -8 };   // the cone centre
const VILLAGE = { x: 128.5, z: 6.5 };

function paintRock(P) {
  const { box } = P;
  P.gradient(P2.mix(C.rock, C.ash, 0.3), C.landDark, 0.25); P.felt(0.55);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2); }, P2.mix(C.ink, C.landDark, 0.4), { lip: 0.3, shadow: 0.4, rim: 0 });
  P.marks('hatch', { color: P2.mix(C.ash, C.ink, 0.3), alpha: 0.35, size: 0.1, angle: 1.1, width: 1.2, density: 0.9 });
  P.marks('dab', { color: P2.mix(C.ash, C.sand, 0.3), alpha: 0.3, size: 0.08, density: 0.8 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba(C.ember, 0.5); q.lineWidth = 0.9 * P.px;
    for (let i = 0; i < 3; i++) {
      const x = box.x0 + box.w * (0.2 + 0.3 * i); q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.15);
      q.lineTo(x + box.w * 0.06, box.y0 + box.h * 0.5); q.lineTo(x - box.w * 0.03, box.y0 + box.h * 0.85); q.stroke();
    }
  });
  P.innerShade(DK, { alpha: 0.3, blurPx: 7 });
}
function paintLava(P) {
  const { box } = P;
  P.gradient(C.lavaHot, C.lava, 0.2); P.felt(0.4);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, C.lavaDeep, { lip: 0, shadow: 0, rim: 0, alpha: 0.85 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.7, box.w + 2, box.h * 0.3 + 1); }, C.lavaDeep, { lip: 0, shadow: 0, rim: 0, alpha: 0.85 });
  P.draw((q) => {
    q.fillStyle = P2.rgba(C.lavaDeep, 0.7);
    for (let i = 0; i < 7; i++) {
      const x = box.x0 + box.w * (0.06 + 0.14 * i), y = box.y0 + box.h * (0.35 + 0.3 * Math.sin(i * 2.1));
      q.beginPath(); q.ellipse(x, y, box.w * 0.045, box.h * 0.09, 0.3, 0, 7); q.fill();
    }
    q.strokeStyle = P2.rgba(C.lavaHot, 0.9); q.lineWidth = 1.4 * P.px;
    for (let i = 0; i < 5; i++) { const y = box.y0 + box.h * (0.32 + i * 0.09); q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y + box.h * 0.04); q.stroke(); }
  });
  P.glow((q) => { q.fillRect(box.x0, box.y0 + box.h * 0.3, box.w, box.h * 0.4); });
  P.innerShade(C.lavaDeep, { alpha: 0.3, blurPx: 5 });
}
const wallPaint = (P) => {
  const { box } = P;
  P.gradient(P2.mix(C.wall, C.ash, 0.2), C.wallDark, 0.1); P.felt(0.55);
  P.marks('window', { color: C.window, size: 0.12, lit: 0.85, density: 1.15, light: 'rgba(255,210,130,0.85)', region: { x0: box.x0 + 0.1, x1: box.x1 - 0.1, y0: box.y0 + box.h * 0.25, y1: box.y0 + box.h * 0.7 } });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y1 - box.h * 0.1, box.w + 2, box.h * 0.1 + 1); }, P2.mix(C.ink, C.landDark, 0.3), { lip: 0.3, shadow: 0.4, rim: 0 });
  P.innerShade(DK, { alpha: 0.28, blurPx: 6 });
};
const roofHousePaint = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.roof, 0.12), P2.mix(C.roof, C.ink, 0.4), 0.3); P.felt(0.5);
  P.draw((q) => { q.strokeStyle = P2.rgba(C.ink, 0.4); q.lineWidth = 0.8 * P.px; for (let y = box.y0 + box.h * 0.2; y < box.y1; y += box.h * 0.22) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); } });
  P.innerShade(DK, { alpha: 0.3, blurPx: 6 });
};
function paintSail(P) {
  const { box } = P;
  P.gradient(P2.shade(C.sail, 0.1), C.sailShade, 0.2); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2); }, P2.mix(C.ember, C.sailShade, 0.5), { lip: 0.3, shadow: 0.3, rim: 0, alpha: 0.6 });
  P.draw((q) => { q.strokeStyle = P2.rgba(P2.mix(C.ink, C.sailShade, 0.4), 0.5); q.lineWidth = 0.9 * P.px; for (let i = 1; i < 4; i++) { const y = box.y0 + box.h * (i / 4); q.beginPath(); q.moveTo(box.x0, y); q.quadraticCurveTo(box.x0 + box.w * 0.5, y + box.h * 0.05, box.x1, y); q.stroke(); } });
  P.innerShade(DK, { alpha: 0.24, blurPx: 6 });
}
function paintHullEsc(P) {
  const { box } = P;
  P.gradient(P2.mix(C.rock, C.ink, 0.3), P2.mix(C.ink, C.landDark, 0.3), 0.12); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.72, box.w + 2, box.h * 0.1); }, P2.mix(C.ember, C.roof, 0.4), { lip: 0.4, shadow: 0.4, rim: 0 });
  P.draw((q) => { q.strokeStyle = P2.rgba(C.ink, 0.4); q.lineWidth = 1.1 * P.px; for (let x = box.x0 + 0.9; x < box.x1; x += 1.1) { q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.2); q.lineTo(x, box.y0 + box.h * 0.7); q.stroke(); } });
  P.innerShade(DK, { alpha: 0.3, blurPx: 7 });
}
function paintSmoke(P) {
  const { box } = P;
  P.gradient(C.smokeLi, C.smoke, 0.2); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, P2.mix(C.ember, C.smoke, 0.3), { lip: 0, shadow: 0, rim: 0, alpha: 0.75 });
  P.marks('dab', { color: P2.mix(C.smoke, C.ink, 0.4), alpha: 0.4, size: 0.14, density: 1 });
  P.innerShade(P2.mix(C.ink, C.smoke, 0.3), { alpha: 0.35, blurPx: 9 });
}
function paintSteam(P) {
  const { box } = P;
  P.gradient(P2.mix(C.smokeLi, C.cream, 0.5), P2.mix(C.smoke, C.cream, 0.2), 0.2); P.felt(0.45);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.25); }, P2.mix(C.ember, C.cream, 0.4), { lip: 0, shadow: 0, rim: 0, alpha: 0.8 });
  P.marks('dab', { color: P2.mix(C.smokeLi, C.cream, 0.6), alpha: 0.35, size: 0.12, density: 1 });
  P.innerShade(P2.mix(C.smoke, C.ink, 0.3), { alpha: 0.25, blurPx: 8 });
}

export function buildVolcanoZone(H, zone, folk, ctx) {
  // ---- the cone: layered hill silhouettes, tallest at back
  const coneH = 13, coneW = 26;
  for (let i = 0; i < 4; i++) {
    const sc = 1 - i * 0.16;
    H.popup(P2.shape.hill(rng, { w: coneW * sc, h: coneH * sc, bumps: 4 }), paintRock, {
      x: ISL.x, z: ISL.z - i * 1.4, yaw: 0.05 * i, sway: 0, res: 0.85,
    });
  }
  for (let i = 0; i < 6; i++) {   // flank rocks ringing the lower slopes
    const a = (i / 6) * TAU + 0.3;
    const r = 12.5;
    const rx = ISL.x + Math.cos(a) * r, rz = ISL.z + Math.sin(a) * r * 0.8;
    if (rx < zone.cx - zone.w / 2 + 7.5 || rx > zone.cx + zone.w / 2 - 7.5) continue;
    H.popup(P2.shape.hill(rng, { w: 4 + rng() * 4, h: 0.9 + rng() * 1.4, bumps: 3 }), paintRock, {
      x: rx, z: rz, yaw: a + Math.PI / 2, sway: 0, res: 0.8,
    });
  }
  // the crater: a hot breathing card at the peak, glowing
  const CRATER_PTS = P2.shape.mound(rng, { w: 5.0, h: 1.9, lobes: 5 });
  const crater = H.popup(CRATER_PTS, paintLava, { x: ISL.x, z: ISL.z - 6.5, yaw: 0, sway: 0, res: 1.1 });
  H.glowing(crater.group);

  // ---- the lava rivers: uv-scrolling ribbons from the crater down to the sea
  const LAVA_PATHS = [
    // the big south-west run into the sea
    { pts: [[ISL.x, ISL.z - 3.5], [ISL.x - 3, ISL.z + 1], [ISL.x - 5, ISL.z + 5], [ISL.x - 6.5, ISL.z + 10], [ISL.x - 8, ISL.z + 15]], w: 2.2 },
    // the west fork, dying on the flank
    { pts: [[ISL.x - 0.8, ISL.z - 3.5], [ISL.x - 6, ISL.z - 1], [ISL.x - 8.5, ISL.z + 3]], w: 1.3 },
    // the east run toward the village — the threat
    { pts: [[ISL.x + 0.8, ISL.z - 3.5], [ISL.x + 4, ISL.z], [ISL.x + 6, ISL.z + 5], [ISL.x + 6.5, ISL.z + 10]], w: 1.6 },
  ];
  const lavaPrintPts = [[0, -0.5], [10, -0.5], [10, 0.5], [0, 0.5]];
  const [lavaMat] = H.printed(lavaPrintPts, paintLava, { res: 1.1 });
  lavaMat.map.wrapS = THREE.RepeatWrapping;
  lavaMat.map.repeat.set(1, 1);
  lavaMat.map.needsUpdate = true;
  const lavaRivers = [];
  for (const LP of LAVA_PATHS) {
    const path = LP.pts.map(([x, z]) => new THREE.Vector2(x, z));
    const N = 32, pos = [], uv = [], idx = [];
    let arcLen = 0;
    const lens = [0];
    for (let i = 1; i < path.length; i++) { arcLen += path[i].distanceTo(path[i - 1]); lens.push(arcLen); }
    const total = arcLen;
    const sample = (u) => {
      const d = u * total;
      let i = 0; while (i < lens.length - 1 && lens[i + 1] < d) i++;
      const t2 = (d - lens[i]) / Math.max(0.001, lens[i + 1] - lens[i]);
      const p = path[i].clone().lerp(path[i + 1], t2);
      const tan = path[i + 1].clone().sub(path[i]).normalize();
      return { p, tan };
    };
    for (let i = 0; i <= N; i++) {
      const u = i / N, { p, tan } = sample(u);
      const nrm = new THREE.Vector2(-tan.y, tan.x);
      const half = LP.w * (0.5 + 0.5 * u) / 2;
      // the ribbon climbs the cone: higher near the crater, falling to the shore
      const yy = 0.06 + (1 - u) * (1 - u) * 3.2;
      pos.push(p.x + nrm.x * half, yy, p.y + nrm.y * half, p.x - nrm.x * half, yy, p.y - nrm.y * half);
      uv.push(u * total / 6, 0, u * total / 6, 1);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, lavaMat);
    mesh.position.y = 0.02;
    H.scene.add(mesh);
    lavaRivers.push(mesh);
  }

  // ---- steam columns where the lava meets the sea
  const STEAM_PTS = P2.shape.mound(rng, { w: 2.4, h: 4.2, lobes: 5, depth: 0.12 });
  const STEAM_MATS = H.printed(STEAM_PTS, paintSteam, { res: 0.9, cross: true });
  const steams = [];
  for (const S of [
    { x: ISL.x - 8, z: ISL.z + 15.5, sc: 1.2 },
    { x: ISL.x - 9.5, z: ISL.z + 14, sc: 0.9 },
    { x: ISL.x + 6.5, z: ISL.z + 11, sc: 0.8 },
  ]) {
    const card = makeCard(STEAM_PTS, { materials: STEAM_MATS, thickness: 0.08 });
    card.scale.setScalar(S.sc);
    const h = hinge(card, { at: new THREE.Vector3(S.x, 0.02, S.z), yaw: 0.2, open: 0 });
    H.scene.add(h.group);
    steams.push({ h, ...S });
  }

  // ---- black-sand and basalt buffer where the lava dies into the sea: flat crust tongues overlapping
  // the waterline, plus chunked basalt crosses — softens the lava/sea hard cut with cooled-rock litter
  {
    const paintBasalt = (P) => {
      const { box } = P;
      P.gradient('#3a3230', '#241e1c', 0.3); P.felt(0.5);
      P.layer((q) => { q.fillRect(box.x0, box.y0 + box.h * 0.55, box.w, box.h * 0.2); }, '#4a4038', { lip: 0.2, shadow: 0.2, alpha: 0.7 });
      P.marks('dab', { color: '#5a4c40', alpha: 0.3, size: 0.07, density: 1.2 });
      P.innerShade('#141010', { alpha: 0.3, blurPx: 4 });
    };
    // crust tongues: flat irregular blobs lying on the shore, overlapping the sea edge
    const crusts = [];
    for (const [cx2, cz2, cw, ch2, cyaw] of [
      [ISL.x - 8.5, ISL.z + 14.5, 3.2, 1.6, 0.5], [ISL.x - 7, ISL.z + 16, 2.4, 1.2, -0.3],
      [ISL.x - 10.5, ISL.z + 13, 2.0, 1.0, 0.9], [ISL.x + 6.8, ISL.z + 10.2, 2.2, 1.1, 0.2],
      [ISL.x + 5.5, ISL.z + 12, 1.7, 0.9, -0.6],
      // black-sand rim along the island's east and south waterline, overlapping the sea edge
      [ISL.x + 9.5, ISL.z + 7, 3.4, 1.5, 0.9], [ISL.x + 11, ISL.z + 3.5, 3.0, 1.3, 1.2],
      [ISL.x + 12.5, ISL.z - 0.5, 2.8, 1.2, 1.5], [ISL.x + 13, ISL.z - 5, 2.6, 1.1, 1.7],
      [ISL.x + 3, ISL.z + 15, 3.2, 1.4, 0.3], [ISL.x - 1.5, ISL.z + 17, 2.8, 1.2, 0.1],
      [ISL.x - 5, ISL.z + 18, 2.4, 1.1, -0.2], [ISL.x + 7.5, ISL.z + 12.5, 2.6, 1.2, 0.6],
    ]) {
      const pts = P2.shape.radial(P2.rng(seed()), { rx: cw / 2, ry: ch2 / 2, lobes: 6, depth: 0.16, n: 40 });
      const CRUST_MATS = H.printed(pts, paintBasalt, { res: 0.8 });
      const mats = Array.isArray(CRUST_MATS) ? CRUST_MATS[0] : CRUST_MATS;
      const gg = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
      const pos2 = gg.getAttribute('position'), uv2 = gg.getAttribute('uv');
      for (let i = 0; i < pos2.count; i++) uv2.setXY(i, pos2.getX(i), pos2.getY(i));
      gg.rotateX(-Math.PI / 2);
      const m2 = new THREE.Mesh(gg, mats);
      m2.position.set(cx2, 0.045 + crusts.length * 0.004, cz2);
      m2.rotation.y = cyaw;
      m2.castShadow = false; m2.receiveShadow = true;
      H.scene.add(m2);
      crusts.push(m2);
    }
    // basalt chunks: small dark cross cards clustered at the waterline
    const CHUNK_PTS = P2.shape.mound(rng, { w: 0.8, h: 0.55, lobes: 4 });
    const CHUNK_MATS = H.printed(CHUNK_PTS, paintBasalt, { res: 0.9, cross: true });
    const chunkPl = [];
    for (let i = 0; i < 26; i++) {
      const pick = rng();
      let bx, bz;
      if (pick < 0.35) { bx = ISL.x - 11 + rng() * 6; bz = ISL.z + 12 + rng() * 5; }        // lava mouth SW
      else if (pick < 0.7) { bx = ISL.x + 8 + rng() * 6; bz = ISL.z - 6 + rng() * 14; }     // east rim
      else { bx = ISL.x - 6 + rng() * 12; bz = ISL.z + 13 + rng() * 6; }                    // south waterline
      chunkPl.push({ x: bx, z: bz, yaw: rng() * 2, scale: 0.5 + rng() * 0.7, angle: 90 });
    }
    for (const cp of chunkPl) {
      const tpl = crossCard(CHUNK_PTS, { materials: CHUNK_MATS, angle: 90 });
      tpl.position.set(cp.x, 0.02, cp.z);
      tpl.rotation.y = cp.yaw;
      tpl.scale.setScalar(cp.scale);
      tpl.traverse((o) => { o.castShadow = false; });
      H.scene.add(tpl);
    }
  }

  // ---- the smoke column: big dark cards over the cone, forever rising and resetting
  const SMOKE_MATS = H.printed(P2.shape.mound(rng, { w: 7, h: 4, lobes: 6, depth: 0.2 }), paintSmoke, { res: 0.85, cross: true });
  const smokes = [];
  for (let i = 0; i < 6; i++) {
    const pts = P2.shape.mound(rng, { w: 4 + rng() * 3, h: 2.6 + rng() * 2, lobes: 6, depth: 0.2 });
    const card = makeCard(pts, { materials: SMOKE_MATS, thickness: 0.1 });
    const h = hinge(card, { at: new THREE.Vector3(ISL.x + (rng() - 0.5) * 5, 0.02, ISL.z - 3 + (rng() - 0.5) * 3), yaw: (rng() - 0.5) * 0.6, open: 0 });
    H.scene.add(h.group);
    smokes.push({ h, i, rise: 6 + rng() * 5, per: 14 + rng() * 5, ph: i * 2.6, drift: 0.9 + rng() * 0.6 });
  }

  // ---- the village on the east shore: lit-window houses clustered at the water's edge
  const houses = [], homeTypes=[];
  const spots = [[0, 0], [2.6, 1.2], [-2.4, 1.4], [1.2, 2.8], [-1.4, 3.2], [3.4, 3.0], [-3.2, -0.8]];
  spots.forEach(([ox, oz], i) => {
    const hx = VILLAGE.x + ox, hz = VILLAGE.z + oz;
    if (hx > zone.cx + zone.w / 2 - 7.5) return;
    const w = 1.5 + rng() * 0.5, d = 1.2 + rng() * 0.4, hh = 1.1 + rng() * 0.5;
    const type=chooseRuralType(homeTypes,ISLAND_TYPES,hx,hz), r=ISLAND_TYPES[type];
    homeTypes.push({x:hx,z:hz,type});
    const fp = islandFootprint(w*r.w,d*r.d,r.cut);
    const facade=P=>{wallPaint(P);if(r.floors===2){
      const {box}=P;
      P.layer(q=>{for(const x of [.15,.63])q.fillRect(box.x0+box.w*x,box.y0+box.h*.72,box.w*.22,box.h*.14);},C.ink,{lip:.3,shadow:.3});
    }};
    const node = prismFold(fp, {
      h: hh*r.wall, roof: r.roof, roofH: r.roofH??0, paper: H.paper, seed: seed(), thickness: 0.08, edgeWidth: 0.06,
      paints: { wall: facade, roof: roofHousePaint },
      print: { ...H.cardOpts(hx, hz), pxPerUnit: 34, effects: 0 },
    });
    node.userData.follow(1);
    const handle = H.popup(null, null, { node, x: hx, z: hz, yaw: (rng() - 0.5) * 0.5, height: hh + 0.7, level: true, sway: 0 });
    handle.legacyReference=()=>legacyIslandReference(w,d,hh);
    H.glowing(handle.group);
    node.name='legacy-volcano-home:'+type;node.userData.homeAnchor=[hx,hz];
    houses.push({ h: handle, node, x: hx, z: hz });
  });

  // ---- the fleeing sailing ships offshore SW: hull prisms with unfurled sails, drifting out and tacking back
  const SAIL_PTS = [[-0.02, 0], [1.7, 0.1], [1.55, 1.5], [0.1, 1.9], [-0.06, 1.6]];
  const SAIL_MATS = H.printed(SAIL_PTS, paintSail, { res: 0.95, cross: true });
  const ships = [];
  const berths = [
    { x: 113, z: 14.5, yaw: 0.9 }, { x: 117, z: 17, yaw: 0.55 }, { x: 109.5, z: 11, yaw: 1.2 },
  ];
  berths.forEach((B, i) => {
    const len = 4.2 + (i % 2) * 0.6, wid = 1.4, hh = 0.7;
    const c = len / 2 - 0.2;
    const fp = [[-c, 0], [c, 0], [len / 2 + 0.2, -wid / 2], [c, -wid], [-c, -wid]];
    const node = prismFold(fp, {
      h: hh, roof: 'flat', paper: H.paper, seed: seed(), thickness: 0.08, edgeWidth: 0.06,
      paints: { wall: paintHullEsc, roof: paintHullEsc },
      print: { ...H.cardOpts(B.x, B.z), pxPerUnit: 32, effects: 0 },
    });
    node.userData.follow(1);
    const handle = H.popup(null, null, { node, x: B.x, z: B.z, yaw: B.yaw, height: hh + 0.5, level: true, sway: 0.03 });
    const sailCard = makeCard(SAIL_PTS, { materials: SAIL_MATS, thickness: 0.07 });
    const sh = hinge(sailCard, { at: new THREE.Vector3(0, 0.02, 0), yaw: Math.PI / 2, open: 0, rest: 0, flat: 0 });
    sh.group.position.set(0.2, hh * 0.8, -wid / 2);
    node.userData.top.add(sh.group);
    ships.push({ h: handle, node, sail: sh, berth: B, i });
    const cr1 = folk.add(B.x - 0.5, B.z + 0.3, { y: hh * 0.95, yaw: B.yaw + 0.5, kind: 'sailor' });
    const cr2 = folk.add(B.x + 0.7, B.z - 0.4, { y: hh * 0.95, yaw: B.yaw - 0.3, kind: 'sailor' });
    ships[ships.length - 1].crew = [{ it: cr1, ox: -0.5, oz: 0.3 }, { it: cr2, ox: 0.7, oz: -0.4 }];
  });

  // ---- villagers: townsfolk in the lanes and a child at the shore, some walking to the water
  folk.add(VILLAGE.x - 1, VILLAGE.z + 1.5, { yaw: 0.4, kind: 'town', path: { pts: [[VILLAGE.x - 2.5, VILLAGE.z + 0.5], [VILLAGE.x + 2, VILLAGE.z + 2.5], [VILLAGE.x - 1, VILLAGE.z + 4.5]], speed: 0.9 } });
  folk.add(VILLAGE.x + 2, VILLAGE.z - 0.5, { yaw: -0.3, kind: 'town' });
  folk.add(VILLAGE.x - 3, VILLAGE.z + 3, { yaw: 1.2, kind: 'town' });
  folk.add(VILLAGE.x + 0.5, VILLAGE.z + 4.8, { yaw: 2.2, kind: 'child', path: { pts: [[VILLAGE.x + 0.5, VILLAGE.z + 4.8], [VILLAGE.x - 2, VILLAGE.z + 5.5]], speed: 1.3 } });
  folk.add(VILLAGE.x + 3.5, VILLAGE.z + 1, { yaw: -1.8, kind: 'town', path: { pts: [[VILLAGE.x + 3.5, VILLAGE.z + 1], [VILLAGE.x - 3, VILLAGE.z - 1.5]], speed: 0.8 } });

  // ---- ember bursts on a loop
  const embers = ctx.life ? ctx.life.bursts({ capacity: 90, cut: 'flake', colors: ['#ff7020', '#ffb830', '#e85818', '#8c1e08'], size: [0.06, 0.13], gravity: 1.2, drag: 1.1, glow: 1.6 }) : null;
  let lastBurst = -10;

  // ---- per-frame drive
  function update(dt, t) {
    // lava flows downstream forever
    lavaMat.map.offset.x -= dt * 0.9 / 6;

    // the crater breathes
    crater.pivot.rotation.z = Math.sin(t * 1.7) * 0.05;

    // ember/ash bursts out of the crater every few seconds
    if (embers && t - lastBurst > 4.2) {
      lastBurst = t;
      embers.spawn([ISL.x, coneH * 0.9, ISL.z - 4], { count: 22, speed: [2.2, 3.6], upBoost: 1.6, scale: 1.1 });
    }

    // steam columns breathe where lava meets the sea
    for (const s of steams) {
      const k = 0.75 + 0.25 * Math.sin(t * 0.9 + s.x);
      s.h.pivot.rotation.x = FLAT * (1 - k);
      s.h.group.position.y = 0.02 + Math.sin(t * 0.6 + s.z) * 0.15 * k;
    }

    // smoke cards rise out of the crater and loop back down, drifting east
    for (const sm of smokes) {
      const u = ((t + sm.ph) % sm.per) / sm.per;
      sm.h.pivot.rotation.x = FLAT * (1 - smooth(0, 0.2, u) * (1 - smooth(0.75, 1, u)));
      sm.h.group.position.y = 0.02 + u * sm.rise + coneH * 0.45;
      sm.h.group.position.x = ISL.x + (sm.i - 2.5) * 1.1 + u * sm.drift * 6;
    }

    // the fleeing fleet: a slow elastic drift away from the island and back (they never escape the frame)
    for (const s of ships) {
      const u = 0.5 + 0.5 * Math.sin(t * 0.11 + s.i * 2.1);
      const dist = 1.0 + u * 3.2;
      const dirx = Math.sin(s.berth.yaw), dirz = Math.cos(s.berth.yaw);
      s.h.group.position.x = s.berth.x + dirx * dist;
      s.h.group.position.z = s.berth.z + dirz * dist;
      s.h.group.rotation.z = Math.sin(t * 0.9 + s.i) * 0.02;
      for (const cr of s.crew) { cr.it.x = s.h.group.position.x + cr.ox; cr.it.z = s.h.group.position.z + cr.oz; }
    }
  }

  function reset() {
    lavaMat.map.offset.x = 0;
    lastBurst = -10;
    for (const s of ships) s.h.group.position.set(s.berth.x, 0.02, s.berth.z);
    update(0, 0);
  }

  return { update, reset };
}

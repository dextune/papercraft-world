// fill3_tidalflat.js — SEA_SOUTH pack S2 (world/plan3/SEA_SOUTH.md): the turtle-bay north tidal flat
// (x -70~-15, z -2~24). Everything low and flat so the horizon stays open: a dozen glinting tidal pools and
// dark mud patches strung along the shore line, bent-over shell gatherers (printed silhouette cross cards, two
// of them shuffling slowly) with baskets, two stake-way pole rows walking out into the bay water, a small plank
// jetty at (-30,6) with two moored dinghies (half-scale bakeBoat hulls from fill3_fishingfleet's shared factory),
// shorebirds pecking the flats, crabs, driftwood and wrack. The mist/scrap debris of fill2_sea owns
// x -50~-24 z 2~11 — this fill works the band west and east of it and the shallows below it.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeFauna, makeBirds } from './fill_shared.js';
import { batchCards } from './fill_traffic.js';
import { crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeBoatFactory } from './fill3_fishingfleet.js';
import { coastAt } from './map.js';

const PI = Math.PI;
const TAU = PI * 2;

// ---- flat ground-card helper: a silhouette card lying ON the ground, stamped by batchCards ------------------------
function flatGeo(pts) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  g.rotateX(-PI / 2);
  return g;
}
function mergeG(geos) {
  let vCount = 0, iCount = 0;
  for (const g of geos) { vCount += g.getAttribute('position').count; iCount += g.getIndex() ? g.getIndex().count : g.getAttribute('position').count; }
  const pos = new Float32Array(vCount * 3), norm = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), idx = new Uint32Array(iCount);
  const out = new THREE.BufferGeometry();
  let vo = 0, io = 0;
  for (const g of geos) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    pos.set(p.array, vo * 3); norm.set(n.array, vo * 3); uv.set(u.array, vo * 2);
    const ni = ix ? ix.count : p.count;
    for (let i = 0; i < ni; i++) idx[io + i] = (ix ? ix.getX(i) : i) + vo;
    if (g.groups.length) for (const gr of g.groups) out.addGroup(gr.start + io, gr.count, gr.materialIndex);
    else out.addGroup(io, ni, 0);
    vo += p.count; io += ni;
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
function tagGroup(geo, mi) {
  geo.clearGroups();
  const ix = geo.getIndex(), cnt = ix ? ix.count : geo.getAttribute('position').count;
  geo.addGroup(0, cnt, mi);
  return geo;
}

// ---- paints -------------------------------------------------------------------------------------------------------
function paintTidalPool(P) {   // still sky-reflecting water in a mud rim: pale glints on dark teal
  const { box } = P;
  P.gradient('#2c4248', '#1c2e34', 0.3); P.felt(0.3);
  // the sky-glint: a broad pale sheen off-centre, plus two small sparkles
  P.layer((q) => { q.beginPath(); q.ellipse(-box.w * 0.12, box.h * 0.55, box.w * 0.26, box.h * 0.12, -0.12, 0, 7); q.fill(); }, P2.rgba('#bcd4d4', 0.6), { lip: 0, shadow: 0 });
  P.layer((q) => {
    q.fillStyle = P2.rgba('#e8f2ec', 0.75);
    q.beginPath(); q.ellipse(box.w * 0.2, box.h * 0.35, box.w * 0.07, box.h * 0.035, 0.1, 0, 7); q.fill();
    q.beginPath(); q.ellipse(-box.w * 0.28, box.h * 0.3, box.w * 0.05, box.h * 0.025, -0.2, 0, 7); q.fill();
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // the wet mud rim
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5c5244', 0.9); q.lineWidth = 2.4 * P.px;
    q.strokeRect(-box.w / 2 + 2 * P.px, 2 * P.px, box.w - 4 * P.px, box.h - 4 * P.px);
  });
}
function paintMudPatch(P) {   // dark wet mud with rake ripples and a shell speck or two
  const { box } = P;
  P.gradient('#5a4e3e', '#463c30', 0.35); P.felt(0.45);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3a3228', 0.55); q.lineWidth = 0.9 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const y = box.h * (0.2 + i * 0.2);
      q.beginPath(); q.moveTo(-box.w / 2, y);
      q.quadraticCurveTo(0, y + box.h * 0.12 * (i % 2 ? -1 : 1), box.w / 2, y + box.h * 0.04);
      q.stroke();
    }
    q.fillStyle = P2.rgba('#e8ddc8', 0.8);
    q.beginPath(); q.ellipse(box.w * 0.22, box.h * 0.6, box.w * 0.04, box.h * 0.05, 0.4, 0, 7); q.fill();
    q.beginPath(); q.ellipse(-box.w * 0.3, box.h * 0.4, box.w * 0.03, box.h * 0.04, -0.3, 0, 7); q.fill();
  });
  P.marks('dab', { color: '#2e2820', alpha: 0.25, size: 0.05, density: 0.8 });
}
function paintGatherer(P) {   // the bent-over shell gatherer: hunched silhouette, headscarf, arms reaching down
  const { box } = P;
  P.gradient('#7a5a6e', '#54404c', 0.4); P.felt(0.5);
  // the skirt pooling toward the feet
  P.layer((q) => { q.fillRect(-box.w * 0.34, -box.h * 0.02, box.w * 0.3, box.h * 0.34); }, '#3e3244', { lip: 0.3, shadow: 0.2 });
  // headscarf and face, bowed low at the front
  P.layer((q) => { q.beginPath(); q.arc(box.w * 0.4, box.h * 0.52, box.w * 0.1, 0, 7); q.fill(); }, '#d8b894', { lip: 0.3, shadow: 0.1 });
  P.layer((q) => { q.beginPath(); q.arc(box.w * 0.38, box.h * 0.54, box.w * 0.11, PI * 0.85, PI * 2.05); q.fill(); }, '#8a4432', { lip: 0.2, shadow: 0.1 });
  // the pale apron flash on the bent back
  P.layer((q) => { q.fillRect(-box.w * 0.05, box.h * 0.52, box.w * 0.28, box.h * 0.08); }, P2.rgba('#e8dcc2', 0.85), { lip: 0.2, shadow: 0.1 });
  // arms reaching down to the mud
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#d8b894', 0.9); q.lineWidth = 2.2 * P.px; q.lineCap = 'round';
    q.beginPath(); q.moveTo(box.w * 0.28, box.h * 0.44); q.lineTo(box.w * 0.4, box.h * 0.06); q.stroke();
  });
  P.marks('rivet', { color: '#3a2e38', alpha: 0.25, size: 0.02, density: 1 });
}
function paintBasket(P) {   // a small woven basket: ochre weave, dark rim
  const { box } = P;
  P.gradient('#a8874e', '#7a5f36', 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#54401e', 0.6); q.lineWidth = 0.8 * P.px;
    for (let i = 1; i < 4; i++) { const y = box.h * (i / 4); q.beginPath(); q.moveTo(-box.w / 2, y); q.lineTo(box.w / 2, y); q.stroke(); }
    for (let i = 1; i < 5; i++) { const x = -box.w / 2 + (box.w * i) / 5; q.beginPath(); q.moveTo(x, 0); q.lineTo(x + box.w * 0.04, box.h); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(-box.w / 2 - 1, box.h * 0.78, box.w + 2, box.h * 0.2 + 1); }, '#54401e', { lip: 0.3, shadow: 0.2, rim: 0 });
}
function paintStakePole(P) {   // weathered stake: greyed wood, barnacle band at the waterline
  const { box } = P;
  P.gradient('#7a6a52', '#55483a', 0.3); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3e3428', 0.6); q.lineWidth = 0.7 * P.px;
    q.beginPath(); q.moveTo(-box.w * 0.2, box.h * 0.1); q.lineTo(-box.w * 0.15, box.h * 0.9); q.stroke();
    q.beginPath(); q.moveTo(box.w * 0.25, box.h * 0.2); q.lineTo(box.w * 0.2, box.h * 0.85); q.stroke();
  });
  P.layer((q) => { q.fillRect(-box.w / 2 - 1, box.h * 0.06, box.w + 2, box.h * 0.16); }, P2.rgba('#d8d4c0', 0.65), { lip: 0.2, shadow: 0.1, rim: 0 });
  P.innerShade('#241e14', { alpha: 0.25, blurPx: 4 });
}
function paintJettyPlanks(P) {   // the jetty deck: weathered planks end-on, pale nail dots
  const { box } = P;
  P.gradient('#8a7452', '#64523a', 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3e3222', 0.65); q.lineWidth = 1.0 * P.px;
    for (let x = box.x0 + box.w / 7; x < box.x1; x += box.w / 7) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
    q.fillStyle = P2.rgba('#d8ccb0', 0.5);
    for (let x = box.x0 + box.w / 14; x < box.x1; x += box.w / 7) for (const fy of [0.25, 0.75]) { q.beginPath(); q.arc(x, box.y0 + box.h * fy, 0.9 * P.px, 0, 7); q.fill(); }
  });
  P.marks('dab', { color: '#3e3222', alpha: 0.2, size: 0.05, density: 0.8 });
  P.innerShade('#241c10', { alpha: 0.25, blurPx: 5 });
}
function paintDriftwood(P) {
  const { box } = P;
  P.gradient('#9a8a76', '#6e6050', 0.4); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5a4c3e', 0.7); q.lineWidth = 0.9 * P.px;
    for (let i = 1; i < 4; i++) { const y = box.h * (i / 4); q.beginPath(); q.moveTo(-box.w / 2, y); q.lineTo(box.w / 2, y + box.h * 0.05); q.stroke(); }
    q.lineWidth = 1.6 * P.px;
    q.beginPath(); q.moveTo(box.w * 0.1, box.h * 0.7); q.lineTo(box.w * 0.22, box.h * 0.98); q.stroke();
  });
}
function paintWrack(P) {   // a strandline of seaweed: dark wrack with bladders
  const { box } = P;
  P.gradient('#4a5e38', '#33452a', 0.3); P.felt(0.45);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#2a3a20', 0.8); q.lineWidth = 1.4 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const y = box.h * (0.25 + i * 0.25);
      q.beginPath(); q.moveTo(-box.w / 2, y);
      q.quadraticCurveTo(0, y + box.h * 0.2 * (i % 2 ? -1 : 1), box.w / 2, y + box.h * 0.06);
      q.stroke();
    }
    q.fillStyle = P2.rgba('#5a7245', 0.9);
    for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(-box.w * 0.4 + i * box.w * 0.16, box.h * (0.3 + (i % 3) * 0.2), box.h * 0.07, 0, 7); q.fill(); }
  });
}

// =====================================================================================================================
export function buildTidalflatZone(H, rect, folk, ctx) {
  const scene = H.scene;
  const rng = P2.rng(6620);
  let pieces = 0;
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();

  // the flat band hugs the coastline; helper so every piece sits just off the printed surf
  const shore = (x, dz) => coastAt(x) + dz;

  // ============================================================
  // 1) tidal pools + mud patches — flat cards strung along the shore, glinting
  // ============================================================
  const POOL_PTS = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * TAU, k = 1 + Math.sin(a * 3) * 0.18;
    POOL_PTS.push([Math.cos(a) * 1.5 * k, Math.sin(a) * 0.95 * k]);
  }
  const POOL_MATS = H.printed(POOL_PTS, paintTidalPool, { res: 0.7, cross: false });
  const poolMat = Array.isArray(POOL_MATS) ? POOL_MATS[0] : POOL_MATS;
  // pool spots: west of the debris field, the shallow band below it, and the east jaw — z just off coastAt
  const POOL_AT = [
    [-67, 2.5, 0.4, 1], [-63, 4, -0.3, 0.85], [-59, 2.8, 0.9, 1.1], [-55, 3, 0.1, 0.9], [-52.5, 2.5, -0.6, 0.8],
    [-44, 3, 0.5, 1.05], [-38, 2.8, -0.2, 0.9], [-33, 2.7, 0.7, 1], [-28, 2.8, -0.4, 0.85],
    [-23, 2.1, 0.3, 0.9], [-19, 2.2, -0.5, 1], [-16.5, 2.1, 0.6, 0.85],
  ];
  const poolPl = [];
  for (const [x, dz, yaw, scale] of POOL_AT) {
    poolPl.push({ x, z: shore(x, dz), y: 0.05, yaw, scale });
    pieces++;
  }
  batchCards(H, flatGeo(POOL_PTS), POOL_MATS, poolPl);

  const MUD_PTS = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * TAU, k = 1 + Math.sin(a * 2 + 1) * 0.22 + Math.sin(a * 5) * 0.08;
    MUD_PTS.push([Math.cos(a) * 1.9 * k, Math.sin(a) * 1.1 * k]);
  }
  const MUD_MATS = H.printed(MUD_PTS, paintMudPatch, { res: 0.65, cross: false });
  const MUD_AT = [
    [-68.5, 1.2, 0.9, 1.1], [-65, 5.5, 0.2, 0.9], [-61, 1.5, -0.7, 1.2], [-56.5, 5, 0.5, 0.85], [-53, 1, -0.2, 1],
    [-46, 1.5, 0.8, 1.15], [-41, 4.5, -0.4, 0.9], [-36, 1.2, 0.3, 1], [-31, 4.2, 0.6, 0.9], [-26.5, 1.4, -0.5, 1.05],
    [-22, 4.4, 0.4, 0.9], [-18, 1.3, -0.8, 1.1], [-15.5, 4.6, 0.2, 0.85],
  ];
  const mudPl = [];
  for (const [x, dz, yaw, scale] of MUD_AT) {
    mudPl.push({ x, z: shore(x, dz), y: 0.04, yaw, scale });
    pieces++;
  }
  batchCards(H, flatGeo(MUD_PTS), MUD_MATS, mudPl);

  // ============================================================
  // 2) the shell gatherers — bent-over silhouette cross cards, instanced; two shuffle slowly along the flat
  // ============================================================
  // the bent figure outline: feet at the back-left, back horizontal, head bowed low at the front, arms dangling
  const GATH_PTS = [
    [-0.3, 0], [-0.27, 0.4], [-0.14, 0.52], [0.12, 0.6], [0.32, 0.58], [0.44, 0.5], [0.46, 0.38], [0.38, 0.32],
    [0.42, 0.24], [0.4, 0.06], [0.33, 0.05], [0.32, 0.22], [0.28, 0.3], [0.05, 0.36], [-0.04, 0.3], [-0.03, 0],
  ];
  const GATH_MATS = H.printed(GATH_PTS, paintGatherer, { res: 1, cross: true });
  const gathMat = Array.isArray(GATH_MATS) ? GATH_MATS[0] : GATH_MATS;
  gathMat.side = THREE.DoubleSide;
  const gathCross = (() => {
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(GATH_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    const g2 = g1.clone(); g2.rotateY(PI / 2);
    for (const g of [g1, g2]) {
      const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
    }
    return mergeG([tagGroup(g1, 0), tagGroup(g2, 0)]);
  })();
  const GATHERERS = [
    { x: -64.5, dz: 3.2, yaw: 2.2, walk: { pts: [[-64.5, null], [-62, null]], speed: 0.22, t: 0, dir: 1 }, ph: rng() * 7 },
    { x: -57, dz: 2.4, yaw: 1.1, walk: null, ph: rng() * 7 },
    { x: -35, dz: 3.4, yaw: -0.6, walk: { pts: [[-35, null], [-32.5, null]], speed: 0.2, t: 0, dir: 1 }, ph: rng() * 7 },
    { x: -22.5, dz: 2.2, yaw: 0.4, walk: null, ph: rng() * 7 },
  ];
  // walkers tread along the shore line: pin the path z to the coast at both ends
  for (const g of GATHERERS) {
    g.z = shore(g.x, g.dz);
    if (g.walk) for (const wp of g.walk.pts) wp[1] = shore(wp[0], g.dz + 0.3);
    pieces++;
  }
  const gathMesh = new THREE.InstancedMesh(gathCross, gathMat, GATHERERS.length);
  gathMesh.frustumCulled = false; gathMesh.castShadow = false;
  scene.add(gathMesh);
  // baskets beside each gatherer: small cross cards, one merged batch
  const BASKET_PTS = [[-0.2, 0], [0.2, 0], [0.16, 0.26], [-0.16, 0.26]];
  const BASKET_MATS = H.printed(BASKET_PTS, paintBasket, { res: 0.9, cross: true });
  const basketPl = GATHERERS.map((g) => {
    pieces++;
    return { x: g.x + Math.cos(g.yaw) * 0.7, z: g.z - Math.sin(g.yaw) * 0.7, y: 0.02, yaw: g.yaw + 0.5, scale: 0.9 + rng() * 0.2 };
  });
  batchCards(H, crossCard(BASKET_PTS, { materials: BASKET_MATS, angle: 90 }), BASKET_MATS, basketPl);

  // ============================================================
  // 3) the stake-ways — two rows of poles walking out into the bay water, one instanced draw
  // ============================================================
  const POLE_PTS = [[-0.09, 0], [0.09, 0], [0.09, 1.3], [-0.09, 1.3]];
  const POLE_MATS = H.printed(POLE_PTS, paintStakePole, { res: 0.85, cross: true });
  const poleMat = Array.isArray(POLE_MATS) ? POLE_MATS[0] : POLE_MATS;
  poleMat.side = THREE.DoubleSide;
  const poleCross = (() => {
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(POLE_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    const g2 = g1.clone(); g2.rotateY(PI / 2);
    for (const g of [g1, g2]) {
      const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
    }
    return mergeG([tagGroup(g1, 0), tagGroup(g2, 0)]);
  })();
  // pole positions: pairs across a wandering line running seaward (into deeper z)
  const poleItems = [];
  function stakeLine(x0, z0, x1, z1, nPairs) {
    for (let i = 0; i < nPairs; i++) {
      const u = i / (nPairs - 1);
      const cx = x0 + (x1 - x0) * u, cz = z0 + (z1 - z0) * u;
      const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
      const nx = -dz / L, nz = dx / L;
      for (const side of [-1, 1]) {
        poleItems.push({
          x: cx + nx * side * 0.85 + (rng() - 0.5) * 0.15, z: cz + nz * side * 0.85 + (rng() - 0.5) * 0.15,
          yaw: rng() * 0.6 - 0.3, tilt: (rng() - 0.5) * 0.1, h: 1.2 + rng() * 0.45 - u * 0.15, ph: rng() * 7,
        });
        pieces++;
      }
    }
  }
  // west line: off the west flat into the bay mouth; east line: off the east jaw — both end in open water
  stakeLine(-66, shore(-66, 1.5), -64.5, shore(-64.5, 9.5), 7);
  stakeLine(-21, shore(-21, 1.5), -19.5, shore(-19.5, 9), 6);
  // plus the jetty posts share this draw: taller poles under the walkway and platform corners
  const JETTY_POSTS = [];
  function jettyPost(x, z, h) { JETTY_POSTS.push({ x, z, yaw: rng() * 0.4, tilt: (rng() - 0.5) * 0.05, h, ph: rng() * 7, jetty: true }); pieces++; }
  for (const [jx, jz] of [[-29.2, 1.2], [-30.4, 1.2], [-29.4, 3.6], [-30.6, 3.6], [-29.6, 5.6], [-30.8, 5.6], [-28.6, 7.6], [-31.8, 7.6], [-28.6, 5.6], [-31.8, 5.6]]) {
    jettyPost(jx, jz, 0.62);
  }
  const allPoles = [...poleItems, ...JETTY_POSTS];
  const poleMesh = new THREE.InstancedMesh(poleCross, poleMat, allPoles.length);
  poleMesh.frustumCulled = false; poleMesh.castShadow = false;
  scene.add(poleMesh);
  for (let i = 0; i < allPoles.length; i++) {
    const p = allPoles[i];
    _p.set(p.x, p.jetty ? -0.05 : 0, p.z);
    _e.set(p.tilt, p.yaw, p.tilt * 0.7, 'YXZ');
    _q.setFromEuler(_e);
    _s.set(1, p.h / 1.3, 1);
    _m.compose(_p, _q, _s);
    poleMesh.setMatrixAt(i, _m);
  }
  poleMesh.instanceMatrix.needsUpdate = true;

  // ============================================================
  // 4) the jetty at (-30,6): a plank walkway off the shore into the shallows + a small platform, dinghies moored
  // ============================================================
  {
    // walkway + platform as one merged batch of flat plank cards at post height
    const PLANK_MATS = H.printed([[-1, -1], [1, -1], [1, 1], [-1, 1]], paintJettyPlanks, { res: 0.8, cross: false });
    const walkPl = [
      { x: -29.8, z: 2.4, y: 0.34, yaw: 0.18 + PI / 2, scale: 1 },   // the walkway strip out from the shore
      { x: -30.2, z: 4.6, y: 0.34, yaw: 0.18 + PI / 2, scale: 1 },
      { x: -30.2, z: 6.7, y: 0.34, yaw: PI / 2, scale: 1.35 },       // the end platform, a touch broader
    ];
    pieces += 3;
    const plankGeo = (() => {
      const g = new THREE.PlaneGeometry(2.1, 1.5);
      const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
      g.rotateX(-PI / 2);
      return g;
    })();
    batchCards(H, plankGeo, PLANK_MATS, walkPl);
  }
  // the moored dinghies: half-scale bakeBoat hulls off the platform, swinging gently on their lines
  const BF = makeBoatFactory(H, ctx);
  const dinghyCls = BF.bakeBoat({
    len: 2.7, wid: 0.95, hullH: 0.34,
    crew: [],
    masts: [{ x: -0.2, h: 0.34, sailScale: 0.3, furled: true, yaw: 0.4, sparLen: 0.95, lean: 0.3 }],
  });
  const dinghyPool = BF.makeBoatPool(dinghyCls, 2);
  pieces += 2;
  const DINGHIES = [
    { x: -32.6, z: 7.2, yaw: 1.9, ph: rng() * 7 },
    { x: -32.2, z: 4.6, yaw: 2.5, ph: rng() * 7 },
  ];

  // ============================================================
  // 5) shorebirds + crabs — pecking the flats, plus a pair flying low
  // ============================================================
  const fauna = makeFauna(H);
  fauna.add('seabird', -62, shore(-62, 3.5), { n: 5, radius: 5, speed: 0.14, y: 0.02, seed: 81, grazeRatio: 0.7 });
  fauna.add('seabird', -31, shore(-31, 3), { n: 4, radius: 4.5, speed: 0.12, y: 0.02, seed: 82, grazeRatio: 0.7 });
  fauna.add('seabird', -20, shore(-20, 3.5), { n: 3, radius: 3.5, speed: 0.13, y: 0.02, seed: 83, grazeRatio: 0.6 });
  fauna.add('crab', -47, shore(-47, 2.5), { n: 2, radius: 3.5, speed: 1.3, y: 0.04, seed: 84, grazeRatio: 0 });
  fauna.add('crab', -26, shore(-26, 1.6), { n: 1, radius: 3, speed: 1.4, y: 0.04, seed: 85, grazeRatio: 0 });
  fauna.add('crab', -21.5, shore(-21.5, 4.5), { n: 1, radius: 3, speed: 1.5, y: 0.04, seed: 86, grazeRatio: 0 });
  fauna.finish();
  pieces += 16;
  const birds = makeBirds(H);
  birds.flock({ kind: 'seabird', n: 2, center: [-38, 6], radius: 14, alt: [1.6, 3.2], speed: 4, seed: 87, formation: 'cloud' });
  birds.flock({ kind: 'seabird', n: 1, center: [-58, 2], radius: 10, alt: [1.8, 3], speed: 4, seed: 88, formation: 'cloud' });
  birds.finish();
  pieces += 3;

  // ============================================================
  // 6) driftwood + wrack strandlines
  // ============================================================
  const WOOD_PTS = [[-1.3, 0.06], [-0.9, 0.2], [0.2, 0.18], [1.3, 0.28], [1.35, 0.1], [0.8, -0.02], [-0.4, -0.05], [-1.25, -0.04]];
  const WOOD_MATS = H.printed(WOOD_PTS, paintDriftwood, { res: 0.65, cross: false });
  const woodPl = [];
  for (const [x, dz, yaw] of [[-66, 1, 0.5], [-54, 1.4, -0.8], [-42, 1, 0.2], [-27, 1.2, 0.9], [-17.5, 1.5, -0.4]]) {
    woodPl.push({ x, z: shore(x, dz), y: 0.07, yaw, scale: 0.8 + rng() * 0.4 });
    pieces++;
  }
  batchCards(H, flatGeo(WOOD_PTS), WOOD_MATS, woodPl);

  const WEED_PTS = [];
  for (let i = 0; i <= 8; i++) { const x = -1.8 + (i / 8) * 3.6; WEED_PTS.push([x, 0.05 + Math.sin(i * 1.4) * 0.06]); }
  for (let i = 8; i >= 0; i--) { const x = -1.8 + (i / 8) * 3.6; WEED_PTS.push([x, -0.05 + Math.sin(i * 1.4) * 0.06 - 0.12]); }
  const WEED_MATS = H.printed(WEED_PTS, paintWrack, { res: 0.6, cross: false });
  const weedPl = [];
  for (const [x, dz, yaw] of [[-63, 0.6, 0.15], [-49, 0.8, -0.1], [-34, 0.7, 0.12], [-25, 0.9, -0.3], [-18.5, 1, 0.2]]) {
    weedPl.push({ x, z: shore(x, dz), y: 0.05, yaw, scale: 0.9 + rng() * 0.4 });
    pieces++;
  }
  batchCards(H, flatGeo(WEED_PTS), WEED_MATS, weedPl);

  // ============================================================
  // the ambient update
  // ============================================================
  function update(dt, t) {
    // gatherers: the two walkers shuffle their short lines; everyone rocks a slow stoop-and-search
    for (let i = 0; i < GATHERERS.length; i++) {
      const g = GATHERERS[i];
      let gx = g.x, gz = g.z, yaw = g.yaw;
      if (g.walk) {
        const [a, b] = g.walk.pts;
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        g.walk.t += (g.walk.speed * dt * g.walk.dir) / L;
        if (g.walk.t > 1) { g.walk.t = 1; g.walk.dir = -1; }
        if (g.walk.t < 0) { g.walk.t = 0; g.walk.dir = 1; }
        gx = a[0] + (b[0] - a[0]) * g.walk.t;
        gz = a[1] + (b[1] - a[1]) * g.walk.t;
        yaw = Math.atan2((b[0] - a[0]) * g.walk.dir, (b[1] - a[1]) * g.walk.dir) - PI / 2;
      }
      // the stoop: a slow forward nod of the whole silhouette, hands to the mud
      const stoop = 0.06 + Math.sin(t * 0.55 + g.ph) * 0.05;
      const stepBob = g.walk ? Math.abs(Math.sin(t * 5 + g.ph)) * 0.012 : 0;
      _p.set(gx, 0.02 + stepBob, gz);
      _e.set(stoop, yaw, 0, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(1.3, 1.3, 1.3);
      _m.compose(_p, _q, _s);
      gathMesh.setMatrixAt(i, _m);
    }
    gathMesh.instanceMatrix.needsUpdate = true;

    // dinghies: swinging at their moorings, bow to the jetty
    DINGHIES.forEach((d, i) => {
      dinghyPool.write(i, {
        x: d.x + Math.sin(t * 0.09 + d.ph) * 0.25, y: 0.08 + Math.sin(t * 1.3 + d.ph) * 0.02, z: d.z + Math.cos(t * 0.07 + d.ph) * 0.2,
        yaw: d.yaw + Math.sin(t * 0.11 + d.ph) * 0.22,
        roll: Math.sin(t * 1.5 + d.ph) * 0.05, pitch: Math.sin(t * 1.1 + d.ph * 2) * 0.03,
      });
    });
    dinghyPool.commit();

    // pool glints breathe with the light
    if (poolMat.emissive) {
      poolMat.emissive.set('#9fc4c8');
      poolMat.emissiveIntensity = 0.05 + 0.04 * (0.5 + 0.5 * Math.sin(t * 0.5));
    }

    fauna.update(dt, t);
    birds.update(dt, t);
  }

  return {
    update,
    reset() {},
    stats: { pieces },
  };
}

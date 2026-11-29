// fill2_sea.js — SEA pack of the world-fill2 plan (world/plan2/SEA.md): the open water stops reading empty.
// S1 trade lanes: two tall ships ping-ponging the south sea loop on staggered phases, a cog shuttling the inlet
// mouth, a sailing ship crossing the whale sea — hulls baked into ONE mesh per class (walls + deck + crew +
// castles merged with material groups), triangle sails flapping, foam cards cycling in one shared InstancedMesh.
// S2 porpoising dolphins in the whale sea (custom instanced silhouette: parabola jumps, pitch, submerge cycles,
// splash foam at entry/exit) + a gull cloud. S3 eight anchored fishing boats in three clusters with buoy lines
// and gulls. S4 inlet lantern buoys (glow panes + lamps), the ferry with its ferryman, ducks in the north
// shallows. S5 turtle-bay aftermath: drifting sail scraps and planks, thin mist at the bay mouth, more gulls.
// S7 hauled-out seals on the west shore.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeFauna, makeBirds, flap } from './fill_shared.js';
import { follower } from './fill_traffic.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { coastAt } from './map.js';

const PI = Math.PI;
const TAU = PI * 2;

// ----------------------------------------------------------------------------------------------------------------------
// geometry merging: indexed merge preserving material groups (front/back/side of every printed card)
// ----------------------------------------------------------------------------------------------------------------------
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
// collect every mesh of a construction into a list of baked geometries (local space of `root`)
function bakedParts(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    parts.push(o.geometry.clone().applyMatrix4(m));
  });
  return parts;
}
function shapeUVs(geo) {
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
}

// ----------------------------------------------------------------------------------------------------------------------
// prints (idioms lifted from zone_port.js — same hull/deck/sail print family)
// ----------------------------------------------------------------------------------------------------------------------
function paintHullShip(P) {   // deep-sea trader hull: dark walnut, cream sheer stripe, gunport dashes
  const { box } = P;
  P.gradient('#4e3a2c', '#2e2018', 0.1); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.34 + 1); }, '#1e2c34', { lip: 0.3, shadow: 0.5, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.74, box.w + 2, box.h * 0.13); }, '#d8c8a8', { lip: 0.5, shadow: 0.5, rim: 0 });
  P.draw((q) => {
    q.fillStyle = '#14100c';
    for (let x = box.x0 + box.w * 0.12; x < box.x1 - box.w * 0.06; x += box.w * 0.13) q.fillRect(x, box.y0 + box.h * 0.48, box.w * 0.05, box.h * 0.1);
  });
  P.marks('dab', { color: '#1a1410', alpha: 0.3, size: 0.06, density: 0.7 });
  P.innerShade('#14100c', { alpha: 0.3, blurPx: 6 });
}
function paintHullSmack(P) {   // small fisher / cog hull: ochre-brown
  const { box } = P;
  P.gradient('#6e4e30', '#46301e', 0.1); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.36 + 1); }, '#22333c', { lip: 0.3, shadow: 0.5, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.76, box.w + 2, box.h * 0.12); }, '#c8b8a0', { lip: 0.5, shadow: 0.5, rim: 0 });
  P.innerShade('#181008', { alpha: 0.3, blurPx: 6 });
}
function paintDeckBoat(P) {
  const { box, pts } = P;
  P.gradient('#8a6b44', '#5f4a30', 0.25); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3e2f1e', 0.6); q.lineWidth = 1.0 * P.px;
    for (let x = box.x0 + 0.4; x < box.x1; x += 0.4) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
    q.lineWidth = 0.6 * P.px; q.strokeStyle = P2.rgba('#e8dcc2', 0.65);
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
  });
  P.marks('dab', { color: '#3e2f1e', alpha: 0.2, size: 0.05, density: 0.7 });
  P.innerShade('#2a1f14', { alpha: 0.22, blurPx: 6 });
}
function paintSail(P) {   // cream canvas, seam lines, a tan patch
  const { box } = P;
  P.gradient('#f2e8d0', '#d8c8a8', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#b09a72', 0.6); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + box.h / 5; y < box.y1 - 0.05; y += box.h / 5) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.16); }, '#c8a878', { lip: 0.2, shadow: 0.3, rim: 0, alpha: 0.7 });
  P.innerShade('#8a744e', { alpha: 0.24, blurPx: 6 });
}
function paintCrew(P) {   // one tiny sailor silhouette, the folk.js print idiom simplified
  const { box } = P;
  P.gradient('#3c4a6e', '#2c3852', 0.3); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.28, box.y0 + box.h * 0.55, box.w * 0.44, box.h * 0.45); }, '#33302c', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => { q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.2, box.w * 0.16, 0, 7); q.fill(); }, '#e8c8a0', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.34, box.w * 0.56, box.h * 0.1); }, '#c8a04a', { lip: 0.3, shadow: 0.2 });
}
function paintFoam(P) {   // a soft foam blot: white-edged ellipse on nothing (alpha cut)
  P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
  P.layer((q) => { q.beginPath(); q.ellipse(0, 0, 0.46, 0.3, 0, 0, 7); q.fill(); }, P2.rgba('#f6f0e0', 0.85), { lip: 0.3, shadow: 0.05 });
  P.layer((q) => { q.beginPath(); q.ellipse(-0.1, 0.05, 0.24, 0.15, 0.3, 0, 7); q.fill(); }, P2.rgba('#ffffff', 0.7), { lip: 0.2, shadow: 0 });
}
function paintDolphin(P) {   // painted for the silhouette cut: blue-grey back, pale belly line, dorsal shading
  const { box } = P, u = box.w;
  P.gradient('#5a7a8a', '#3e5a68', 0.3); P.felt(0.5);
  P.layer((q) => { q.beginPath(); q.ellipse(u * 0.1, box.h * 0.72, u * 0.34, box.h * 0.12, 0.05, 0, 7); q.fill(); }, '#c8d4d4', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.arc(u * 0.4, box.h * 0.4, u * 0.02, 0, 7); q.fill(); }, '#14202a', { lip: 0.2, shadow: 0 });
  P.marks('dab', { color: '#8aa4ae', alpha: 0.25, size: 0.03, density: 1 });
}
function paintBuoy(P) {   // small striped float: white body, orange band
  const { box } = P;
  P.gradient('#f0e8d4', '#d8cbb0', 0.3); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.38, box.w + 2, box.h * 0.24); }, '#d8842c', { lip: 0.4, shadow: 0.3, rim: 0 });
  P.innerShade('#5a4a34', { alpha: 0.2, blurPx: 4 });
}
function paintLanternBuoy(P) {   // harbour lantern buoy: dark post, warm glowing cage cap, striped float base
  const { box } = P;
  P.gradient('#3a3630', '#221e18', 0.2); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.78, box.w + 2, box.h * 0.22 + 1); }, '#d8842c', { lip: 0.4, shadow: 0.3, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.1, box.w * 0.4, box.h * 0.22); }, '#5a5348', { lip: 0.4, shadow: 0.3 });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.34, box.y0 + box.h * 0.13, box.w * 0.32, box.h * 0.16); });
  P.innerShade('#14100c', { alpha: 0.3, blurPx: 5 });
}
function paintScrap(P) {   // a drifting torn sail scrap: cream canvas, one seam, a charred edge
  const { box } = P;
  P.gradient('#e8dcc0', '#c8b894', 0.3); P.felt(0.5);
  P.draw((q) => { q.strokeStyle = P2.rgba('#a89060', 0.5); q.lineWidth = 1.0 * P.px; q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.5); q.lineTo(box.x1, box.y0 + box.h * 0.55); q.stroke(); });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.8, box.w + 2, box.h * 0.2 + 1); }, P2.rgba('#2e2a24', 0.7), { lip: 0, shadow: 0, rim: 0 });
}
function paintPlank(P) {   // broken plank: greyed wood, split end
  const { box } = P;
  P.gradient('#6e5a40', '#4c3c2a', 0.2); P.felt(0.5);
  P.draw((q) => { q.strokeStyle = P2.rgba('#2e2418', 0.5); q.lineWidth = 0.7 * P.px; q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.5); q.lineTo(box.x1, box.y0 + box.h * 0.45); q.stroke(); });
}
function paintMistCard(P) {   // the whales-zone mist idiom: pale band fading into the sea light
  const { box } = P;
  P.gradient(P2.rgba('#ece6d4', 0.32), P2.rgba('#9aa4a8', 0.2), 0.4); P.felt(0.4);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.34); }, P2.rgba('#c3c2bc', 0.16), { lip: 0, shadow: 0, rim: 0 });
}

// ----------------------------------------------------------------------------------------------------------------------
// ship construction: footprint prism baked to a single multi-material mesh + separate flap sails
// ----------------------------------------------------------------------------------------------------------------------
function hullFootprint(len, wid) {
  const c = len / 2 - len * 0.09;
  return [[-c, wid / 2], [c, wid / 2], [len / 2 + len * 0.08, 0], [c, -wid / 2], [-c, -wid / 2]];
}
// a small printed wall card for hull baking: returns the makeCard mesh with geometry groups normalised
let CREW_MATS = null;
function crewMats(H) {
  if (!CREW_MATS) CREW_MATS = H.printed([[-0.17, 0], [0.17, 0], [0.17, 0.62], [-0.17, 0.62]], paintCrew, { res: 1, cross: true });
  return CREW_MATS;
}
function makeBareCard(pts, materials) {
  return makeCard(pts, { materials, thickness: 0.07, edgeWidth: 0.05 });
}
// deck geometry is materialIndex 0 only — keep the shared array consistent by giving the deck its own group id
function tagGroup(geo, mi) {
  geo.clearGroups();
  geo.addGroup(0, geo.getIndex() ? geo.getIndex().count : geo.getAttribute('position').count, mi);
  return geo;
}

export function buildSeaZone(H, rect, folk, ctx) {
  const scene = H.scene;
  const rng = P2.rng(9100);
  let pieces = 0;

  // ---- shared prints ----------------------------------------------------------------------------------------------
  const HULL_SHIP = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintHullShip, { res: 0.8 });
  const HULL_SMACK = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintHullSmack, { res: 0.8 });
  const DECK = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintDeckBoat, { res: 0.8 });
  const SAIL = H.printed([[0, 0], [1.7, 0.35], [0.3, 3.4]], paintSail, { res: 1, cross: true });
  const FOAM = H.printed([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], paintFoam, { res: 1, cross: false });
  const foamMat = Array.isArray(FOAM) ? FOAM[0] : FOAM;
  foamMat.side = THREE.DoubleSide; foamMat.transparent = true; foamMat.depthWrite = false;

  // ============================================================
  // S1 — the trade lanes
  // ============================================================
  // --- the practical builder: everything baked per part-type so materials stay correct --------------------------
  function bakeShipMesh(H, { len, wid, hullH, hullPrint, deckPrint, castles = [], crew = [] }) {
    const fp = hullFootprint(len, wid);
    let cx = 0, cz = 0; for (const [x, z] of fp) { cx += x / fp.length; cz += z / fp.length; }
    const hullParts = [], deckParts = [], crewParts = [];
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
    const n = fp.length;
    for (let i = 0; i < n; i++) {
      const [ax, az] = fp[i], [bx, bz] = fp[(i + 1) % n];
      const L = Math.hypot(bx - ax, bz - az);
      const wall = makeBareCard([[-L / 2, 0], [L / 2, 0], [L / 2, hullH], [-L / 2, hullH]], hullPrint);
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      let yaw = Math.atan2(dz, dx);
      const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz;
      const zx = Math.sin(yaw), zz = Math.cos(yaw);
      if (zx * mx + zz * mz < 0) yaw += PI;
      E.set(0, yaw, 0); Q.setFromEuler(E); V.set((ax + bx) / 2, 0, (az + bz) / 2);
      M.compose(V, Q, S1);
      hullParts.push(wall.geometry.clone().applyMatrix4(M));
    }
    // stern transom close-off is covered by the pentagon's back edge (wall 4→0) — already looped above.
    // deck
    const deckPts = fp.map(([x, z]) => [x, -z]);
    const dg = new THREE.ShapeGeometry(new THREE.Shape(deckPts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    shapeUVs(dg);
    dg.rotateX(-PI / 2);
    dg.translate(0, hullH, 0);
    tagGroup(dg, 0);
    deckParts.push(dg);
    // crew
    for (const cr of crew) {
      const cm = makeBareCard([[-0.17, 0], [0.17, 0], [0.17, 0.62], [-0.17, 0.62]], crewMats(H));
      E.set(0, cr.yaw || 0, 0); Q.setFromEuler(E); V.set(cr.x, hullH + 0.02, cr.z || 0);
      M.compose(V, Q, S1);
      crewParts.push(cm.geometry.clone().applyMatrix4(M));
    }
    return {
      hullGeo: mergeG(hullParts), deckGeo: deckParts.length ? mergeG(deckParts) : null,
      crewGeo: crewParts.length ? mergeG(crewParts) : null, cx, cz,
    };
  }

  // mast spars: one shared thin dark card for every ship mast
  const SPAR_GEO = new THREE.PlaneGeometry(0.1, 3.6);
  SPAR_GEO.translate(0, 1.8, 0);
  shapeUVs(SPAR_GEO);
  const sparMat = new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 1, side: THREE.DoubleSide });

  // one moving ship: a group holding baked hull/deck/crew meshes + flap sails, driven along a follower path
  const ships = [];
  function makeMovingShip({ baked, sailMats, masts, sailPts, sailScale = 1, path, speed, u0, pause = 0.8, scale = 1, y = 0.15, foam = true }) {
    const g = new THREE.Group();
    const rocker = new THREE.Group();
    g.add(rocker);
    const hullMesh = new THREE.Mesh(baked.hullGeo, baked.hullMats);
    hullMesh.castShadow = true; hullMesh.receiveShadow = true;
    rocker.add(hullMesh);
    if (baked.deckGeo) {
      const dm = new THREE.Mesh(baked.deckGeo, baked.deckMat);
      dm.receiveShadow = true; dm.castShadow = false;
      rocker.add(dm);
    }
    if (baked.crewGeo) {
      const cm = new THREE.Mesh(baked.crewGeo, baked.crewMats);
      cm.castShadow = false;
      rocker.add(cm);
    }
    const sails = [];
    for (const [mx, mh] of masts) {
      const spar = new THREE.Mesh(SPAR_GEO, sparMat);
      spar.position.set(mx + 0.05, mh, 0.03);
      spar.scale.setScalar(sailScale);
      spar.castShadow = false;
      rocker.add(spar);
      const sp = sailPts.map(([x, y2]) => [x * sailScale, y2 * sailScale * (mh / masts[0][1])]);
      const sg = new THREE.ShapeGeometry(new THREE.Shape(sp.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
      shapeUVs(sg);
      const smesh = new THREE.Mesh(sg, sailMats);
      smesh.castShadow = true;
      smesh.position.set(mx, baked.hullH0 ?? 0, 0);
      smesh.position.y = 0;
      sails.push({ mesh: smesh, mx, mh, ph: rng() * 7 });
      rocker.add(smesh);
    }
    g.scale.setScalar(scale);
    scene.add(g);
    const fw = follower(path, { speed, pause, u0 });
    const ship = { g, rocker, fw, sails, foamAcc: rng(), foamOn: foam, yawS: 0 };
    ships.push(ship);
    pieces++;
    return ship;
  }

  // foam system: ONE InstancedMesh for every trail card and splash in the pack
  const FOAM_N = 120;
  const foamGeo = new THREE.PlaneGeometry(1, 1);
  shapeUVs(foamGeo);
  foamGeo.rotateX(-PI / 2);
  const foamMesh = new THREE.InstancedMesh(foamGeo, foamMat, FOAM_N);
  foamMesh.frustumCulled = false; foamMesh.castShadow = false;
  scene.add(foamMesh);
  const foamSlots = [];
  for (let i = 0; i < FOAM_N; i++) foamSlots.push({ live: false, x: 0, y: 0, z: 0, age: 0, life: 1, s0: 1, grow: 1 });
  let foamNext = 0;
  function spawnFoam(x, z, { y = 0.08, life = 2.2, s0 = 0.7, grow = 1.6 } = {}) {
    const s = foamSlots[foamNext]; foamNext = (foamNext + 1) % FOAM_N;
    s.live = true; s.x = x; s.z = z; s.y = y; s.age = 0; s.life = life; s.s0 = s0; s.grow = grow;
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function updateFoam(dt) {
    for (let i = 0; i < FOAM_N; i++) {
      const s = foamSlots[i];
      if (!s.live) { _s.set(0, 0, 0); _p.set(0, -10, 0); }
      else {
        s.age += dt;
        if (s.age >= s.life) { s.live = false; _s.set(0, 0, 0); _p.set(0, -10, 0); }
        else {
          const u = s.age / s.life;
          const sc = s.s0 * (0.4 + u * s.grow) * (1 - u * u * 0.55);
          _s.set(sc, 1, sc * 0.8);
          _p.set(s.x, s.y + 0.01, s.z);
        }
      }
      _e.set(0, i * 1.3, 0); _q.setFromEuler(_e);
      _m.compose(_p, _q, _s);
      foamMesh.setMatrixAt(i, _m);
    }
    foamMesh.instanceMatrix.needsUpdate = true;
  }

  // ---- bake the two ship classes -----------------------------------------------------------------------------------
  const traderBaked = (() => {
    const len = 10, wid = 2.4, hullH = 1.15;
    const b = bakeShipMesh(H, {
      len, wid, hullH, hullPrint: HULL_SHIP, deckPrint: DECK,
      crew: [{ x: -len * 0.12, z: 0.3, yaw: 0.4 }, { x: len * 0.16, z: -0.2, yaw: 2.6 }],
    });
    b.hullMats = HULL_SHIP; b.deckMat = Array.isArray(DECK) ? DECK[0] : DECK; b.crewMats = crewMats(H); b.hullH = hullH;
    return b;
  })();
  const cogBaked = (() => {
    const len = 6.2, wid = 1.7, hullH = 0.8;
    const b = bakeShipMesh(H, {
      len, wid, hullH, hullPrint: HULL_SMACK, deckPrint: DECK,
      crew: [{ x: -len * 0.15, z: 0.2, yaw: 0.9 }],
    });
    b.hullMats = HULL_SMACK; b.deckMat = Array.isArray(DECK) ? DECK[0] : DECK; b.crewMats = crewMats(H); b.hullH = hullH;
    return b;
  })();
  const sailMatArr = Array.isArray(SAIL) ? SAIL : [SAIL];
  const sailMat = sailMatArr[0]; sailMat.side = THREE.DoubleSide;
  const TRADER_MASTS = [[-1.7, 1.15], [1.7, 1.15]];   // [x, deckY] — sails rise from the deck height
  const SAIL_PTS = [[0, 0], [1.7, 0.35], [0.3, 3.4]];

  // 1) the south long loop: a galleon + a sailing ship, staggered phases, ping-pong 120-150 s
  const SOUTH_PATH = [[-30, 58], [20, 62], [70, 58], [120, 50], [132, 38]];
  makeMovingShip({
    baked: traderBaked, sailMats: sailMat, masts: TRADER_MASTS, sailPts: SAIL_PTS,
    path: SOUTH_PATH, speed: 1.3, u0: 0.05, y: 0.15,
  });
  makeMovingShip({
    baked: traderBaked, sailMats: sailMat, masts: TRADER_MASTS, sailPts: SAIL_PTS, sailScale: 0.82, scale: 0.92,
    path: SOUTH_PATH, speed: 1.3, u0: 0.55, y: 0.15,
  });
  // 2) the inlet-sea shuttle: a small cog (26,20) ↔ (40,44), staying OUTSIDE the canal cut
  makeMovingShip({
    baked: cogBaked, sailMats: sailMat, masts: [[0, 0.8]], sailPts: SAIL_PTS, sailScale: 0.58,
    path: [[26, 20], [40, 44]], speed: 0.62, u0: 0.3, y: 0.13,
  });
  // 3) the whale-sea crossing: (-130,40) ↔ (-60,30)
  makeMovingShip({
    baked: traderBaked, sailMats: sailMat, masts: TRADER_MASTS, sailPts: SAIL_PTS, sailScale: 0.82, scale: 0.9,
    path: [[-130, 40], [-60, 30]], speed: 0.6, u0: 0.15, y: 0.15,
  });

  // fix sail meshes to stand on deck: patch positions now that hullH is known (masts entries carry deckY)
  for (const sh of ships) {
    for (const sl of sh.sails) sl.mesh.position.set(sl.mx, sl.mh, 0);
  }

  // ============================================================
  // S3 — the fishing fleets (built before S2 so gull clusters can sit over them)
  // ============================================================
  const fisherBaked = (() => {
    const len = 4.4, wid = 1.3, hullH = 0.55;
    const b = bakeShipMesh(H, {
      len, wid, hullH, hullPrint: HULL_SMACK, deckPrint: DECK,
      crew: [{ x: 0.4, z: 0, yaw: 0.5 }],
    });
    b.hullMats = HULL_SMACK; b.deckMat = Array.isArray(DECK) ? DECK[0] : DECK; b.crewMats = crewMats(H); b.hullH = hullH;
    return b;
  })();
  const FISHING = [
    // three off the whaling village (x -115..-95, z 12-28) — clear of the anchored lane ship at (-98,11)
    { x: -112, z: 15, yaw: 0.8 }, { x: -106, z: 20, yaw: 2.4 }, { x: -100, z: 24, yaw: -1.4 },
    // two in the turtle bay mouth
    { x: -26, z: 11, yaw: 1.1 }, { x: -18, z: 12.5, yaw: -2.2 },
    // two off the inlet mouth
    { x: 23, z: 19, yaw: 0.4 }, { x: 31, z: 22, yaw: 2.9 },
  ];
  // per-boat variety so the fleet does not read as one stamp: hull tint, size, rig (furled / raised / none),
  // some with a drying net draped over the stern, some rowboats with the mast unshipped
  const fishingBoats = [];
  const netMat = new THREE.MeshStandardMaterial({ color: '#7a6a4e', roughness: 1, side: THREE.DoubleSide });
  for (let fi = 0; fi < FISHING.length; fi++) {
    const f = FISHING[fi];
    const kind = fi % 3;                      // 0 furled sail, 1 raised sail + net, 2 open rowboat
    const sc = 0.86 + ((fi * 37) % 10) * 0.035;   // 0.86..1.17
    const g = new THREE.Group();
    const rocker = new THREE.Group();
    g.add(rocker);
    const hullMesh = new THREE.Mesh(fisherBaked.hullGeo, fisherBaked.hullMats);
    hullMesh.castShadow = true;
    rocker.add(hullMesh);
    const dm = new THREE.Mesh(fisherBaked.deckGeo, fisherBaked.deckMat);
    dm.castShadow = false; dm.receiveShadow = true;
    rocker.add(dm);
    if (kind !== 2) {   // rowboats carry no crew silhouette standing
      const cm = new THREE.Mesh(fisherBaked.crewGeo, fisherBaked.crewMats);
      cm.castShadow = false;
      rocker.add(cm);
    }
    // hull tint variation (the print is parchment-dark; tint steers it oak / walnut / weathered)
    const tint = new THREE.Color().setHSL(0.07 + fi * 0.008, 0.3, 0.82 + (fi % 2) * 0.1);
    hullMesh.material = (Array.isArray(hullMesh.material) ? hullMesh.material : [hullMesh.material]).map((mm) => {
      const c = mm.clone(); c.color = mm.color.clone().multiply(tint); return c;
    });
    if (kind === 0) {
      // a small furled sail on one short mast, cocked at a boat-specific angle
      const sp = SAIL_PTS.map(([x, y2]) => [x * 0.42, y2 * 0.42]);
      const sg = new THREE.ShapeGeometry(new THREE.Shape(sp.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
      shapeUVs(sg);
      const smesh = new THREE.Mesh(sg, sailMat);
      smesh.castShadow = false;
      smesh.position.set(-0.4, 0.55, 0);
      smesh.rotation.y = 0.3 + fi * 0.22;
      rocker.add(smesh);
    } else if (kind === 1) {
      // sail half-raised on a taller mast + a drying net draped over the stern gunwale
      const sp = SAIL_PTS.map(([x, y2]) => [x * 0.7, y2 * 0.62]);
      const sg = new THREE.ShapeGeometry(new THREE.Shape(sp.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
      shapeUVs(sg);
      const smesh = new THREE.Mesh(sg, sailMat);
      smesh.castShadow = false;
      smesh.position.set(-0.6, 0.45, 0);
      smesh.rotation.y = 1.1 + fi * 0.3;
      smesh.rotation.z = 0.12;
      rocker.add(smesh);
      const netGeo = new THREE.PlaneGeometry(1.1, 0.8, 1, 1);
      shapeUVs(netGeo);
      const net = new THREE.Mesh(netGeo, netMat);
      net.position.set(1.2, 0.75, 0.15);
      net.rotation.set(0.4, 0.5, 1.35);
      net.castShadow = false;
      rocker.add(net);
    } else {
      // open rowboat: mast unshipped and laid along the thwarts, one oar out
      const mastGeo = new THREE.PlaneGeometry(0.09, 2.6);
      shapeUVs(mastGeo);
      const mast = new THREE.Mesh(mastGeo, new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 1, side: THREE.DoubleSide }));
      mast.position.set(0.2, 0.62, 0.1);
      mast.rotation.set(Math.PI / 2 - 0.12, 0, Math.PI / 2 + 0.1);
      mast.castShadow = false;
      rocker.add(mast);
      const oarGeo = new THREE.PlaneGeometry(0.07, 1.7);
      shapeUVs(oarGeo);
      const oar = new THREE.Mesh(oarGeo, mast.material);
      oar.position.set(-0.6, 0.5, -0.55);
      oar.rotation.set(1.2, 0.2, 0.9);
      oar.castShadow = false;
      rocker.add(oar);
    }
    g.position.set(f.x, 0.1, f.z);
    g.rotation.y = f.yaw;
    g.scale.setScalar(sc);
    scene.add(g);
    fishingBoats.push({ g, rocker, ph: rng() * 9 });
    pieces++;
  }

  // buoy lines near the fishing clusters: ONE InstancedMesh of a little printed cross float, bobbing
  const BUOY_PTS = [[-0.14, 0], [0.14, 0], [0.14, 0.34], [-0.14, 0.34]];
  const buoyPrint = H.printed(BUOY_PTS, paintBuoy, { res: 1, cross: true });
  const buoyMat = Array.isArray(buoyPrint) ? buoyPrint[0] : buoyPrint;
  buoyMat.side = THREE.DoubleSide;
  const buoyLines = [
    { x: -109, z: 17, dx: 1.6, dz: 0.7, n: 7 },
    { x: -101, z: 26, dx: 1.2, dz: 0.5, n: 6 },
    { x: -25, z: 13.5, dx: 1.5, dz: 0.2, n: 7 },
    { x: 25, z: 22, dx: 1.3, dz: 0.5, n: 6 },
  ];
  const buoyItems = [];
  for (const bl of buoyLines) for (let i = 0; i < bl.n; i++) {
    buoyItems.push({ x: bl.x + bl.dx * i, z: bl.z + bl.dz * i + (rng() - 0.5) * 0.5, ph: rng() * 7 });
  }
  const buoyCross = (() => {
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(BUOY_PTS.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
    const g2 = g1.clone(); g2.rotateY(PI / 2);
    for (const g of [g1, g2]) shapeUVs(g);
    const a = tagGroup(g1, 0), b = tagGroup(g2, 0);
    return mergeG([a, b]);
  })();
  const buoyMesh = new THREE.InstancedMesh(buoyCross, buoyMat, buoyItems.length);
  buoyMesh.frustumCulled = false; buoyMesh.castShadow = false;
  scene.add(buoyMesh);
  pieces += buoyItems.length;

  // ============================================================
  // S2 — dolphins porpoising in the whale sea + the gull clouds (birds)
  // ============================================================
  const birds = makeBirds(H);
  birds.flock({ kind: 'seabird', n: 9, center: [-90, 32], radius: 26, alt: [4, 8], speed: 7, seed: 11, formation: 'cloud' });
  birds.flock({ kind: 'seabird', n: 3, center: [-106, 20], radius: 10, alt: [3.5, 6], speed: 6, seed: 12, formation: 'cloud' });
  birds.flock({ kind: 'seabird', n: 2, center: [-22, 12], radius: 8, alt: [3.5, 6], speed: 6, seed: 13, formation: 'cloud' });
  birds.flock({ kind: 'seabird', n: 3, center: [27, 21], radius: 8, alt: [3.5, 6], speed: 6, seed: 14, formation: 'cloud' });
  birds.flock({ kind: 'seabird', n: 4, center: [-30, 12], radius: 12, alt: [4, 7], speed: 6, seed: 15, formation: 'cloud' });
  birds.finish();

  // dolphins: custom instanced silhouette (the fauna cut-shape), driven by our own porpoising sim
  const DOLPHIN_SHAPE = (() => {
    const p = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, x = -0.8 + u * 1.6, y = 0.28 + Math.sin(u * PI) * 0.3 + (u > 0.35 && u < 0.55 ? 0.16 : 0); p.push([x, y]); }
    for (let i = 12; i >= 0; i--) { const u = i / 12, x = -0.8 + u * 1.6, y = 0.24 - Math.sin(u * PI) * 0.12; p.push([x, y]); }
    return p;
  })();
  const dolphinPrint = H.printed([[-0.8, 0], [0.8, 0], [0.8, 0.7], [-0.8, 0.7]], paintDolphin, { res: 1, cross: false });
  const dolphinMat = Array.isArray(dolphinPrint) ? dolphinPrint[0] : dolphinPrint;
  dolphinMat.side = THREE.DoubleSide;
  const DOLPHIN_N = 6;
  const dolphinGeo = (() => {
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(DOLPHIN_SHAPE.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
    shapeUVs(g1);
    return tagGroup(g1, 0);
  })();
  const dolphinMesh = new THREE.InstancedMesh(dolphinGeo, dolphinMat, DOLPHIN_N);
  dolphinMesh.frustumCulled = false; dolphinMesh.castShadow = false;
  scene.add(dolphinMesh);
  const dolphins = [];
  for (let i = 0; i < DOLPHIN_N; i++) {
    dolphins.push({
      cx: -95 + (rng() - 0.5) * 30, cz: 32 + (rng() - 0.5) * 18,
      a: rng() * TAU, av: 0.35 + rng() * 0.2, r: 7 + rng() * 5,
      period: 4.2 + rng() * 2.4, off: rng() * 20, airFrac: 0.42, splashedIn: false, splashedOut: false,
    });
  }
  pieces += DOLPHIN_N;
  function updateDolphins(dt, t) {
    for (let i = 0; i < DOLPHIN_N; i++) {
      const d = dolphins[i];
      d.a += d.av * dt;
      const x = d.cx + Math.cos(d.a) * d.r, z = d.cz + Math.sin(d.a) * d.r * 0.7;
      const heading = Math.atan2(Math.cos(d.a) * 0.7, -Math.sin(d.a));   // tangent of the ellipse swim
      const u = ((t + d.off) % d.period) / d.period;
      let y = -1.4, pitch = 0, vis = 1;
      if (u < d.airFrac) {
        const w = u / d.airFrac;   // 0..1 through the airborne arc
        y = -1.4 + Math.sin(w * PI) * 2.6 + w * 1.2;
        y = Math.sin(w * PI) * 1.9 - 0.5;   // peak ~1.4 above the water, ends slightly under
        pitch = Math.cos(w * PI) * 1.15;    // nose up leaving, nose down re-entering
        if (!d.splashedOut && w > 0.02) { spawnFoam(x, z, { life: 1.4, s0: 0.9, grow: 2.2 }); d.splashedOut = true; d.splashedIn = false; }
        if (!d.splashedIn && w > 0.94) { spawnFoam(x, z, { life: 1.4, s0: 0.9, grow: 2.2 }); d.splashedIn = true; }
      } else {
        // submerged: glide deep and reset the splash flags for the next cycle
        const w = (u - d.airFrac) / (1 - d.airFrac);
        y = -0.6 - Math.sin(w * PI) * 1.2 - 0.8;
        d.splashedOut = false;
        vis = w < 0.15 || w > 0.85 ? 0.6 : 0;   // a dark hint near the surface, hidden in the deep
        if (w < 0.12) { y = -0.5; pitch = -0.4; }
      }
      const scale = i === -1 ? 0 : 1.05;
      _p.set(x, y, z);
      _e.set(0, Math.atan2(Math.cos(d.a) * 0.7, -Math.sin(d.a)) , pitch, 'YXZ');
      // yaw the silhouette so its +x nose follows the swim direction: +x art, yaw = atan2(dx_dir, dz_dir) - PI/2
      const dxw = -Math.sin(d.a), dzw = Math.cos(d.a) * 0.7;
      const yaw = Math.atan2(dxw, dzw) - PI / 2;
      _e.set(0, yaw, pitch, 'YXZ');
      _q.setFromEuler(_e);
      const sc = vis === 0 ? 0.0001 : 1.05;
      _s.set(sc, sc, sc);
      _m.compose(_p, _q, _s);
      dolphinMesh.setMatrixAt(i, _m);
    }
    dolphinMesh.instanceMatrix.needsUpdate = true;
  }

  // ============================================================
  // S4 — the inlet: lantern buoys, the ferry, ducks
  // ============================================================
  // lantern buoys along the harbour water channel (inside the printed inlet poly, never in the canal cut)
  const LANTERNS = [[35.8, 13.8], [40, 15.5], [44, 16.2], [49, 15.8]];
  const LB_PTS = [[-0.22, 0], [0.22, 0], [0.22, 1.05], [-0.22, 1.05]];
  const lbPrint = H.printed(LB_PTS, paintLanternBuoy, { res: 1, cross: true });
  const lanternGroup = new THREE.Group();
  const lanterns = [];
  for (const [lx, lz] of LANTERNS) {
    const card = makeBareCard(LB_PTS, lbPrint);
    card.castShadow = false;
    const holder = new THREE.Group();
    holder.add(card);
    const c2 = makeBareCard(LB_PTS, lbPrint);
    c2.rotation.y = PI / 2; c2.castShadow = false;
    holder.add(c2);
    holder.position.set(lx, 0.06, lz);
    lanternGroup.add(holder);
    lanterns.push({ holder, ph: rng() * 7 });
    H.lamp(lx, 1.1, lz, 0.5, 7);
    pieces++;
  }
  scene.add(lanternGroup);
  H.glowing(lanternGroup);

  // the ferry: a flat punt with a standing ferryman, poling (33,6)↔(44,10) through the east basin, ~45 s round trip
  const ferryBaked = (() => {
    const len = 3.4, wid = 1.15, hullH = 0.34;
    const b = bakeShipMesh(H, {
      len, wid, hullH, hullPrint: HULL_SMACK, deckPrint: DECK,
      crew: [{ x: -0.9, z: 0, yaw: 0.4 }],
    });
    b.hullMats = HULL_SMACK; b.deckMat = Array.isArray(DECK) ? DECK[0] : DECK; b.crewMats = crewMats(H); b.hullH = hullH;
    return b;
  })();
  const ferry = makeMovingShip({
    baked: ferryBaked, sailMats: sailMat, masts: [], sailPts: SAIL_PTS,
    path: [[35.5, 13.2], [43.5, 15.8], [51, 15]], speed: 0.42, u0: 0.2, y: 0.08, foam: true,
  });

  // ducks in the inlet north shallows + the hauled-out seals: one fauna batch
  const fauna = makeFauna(H);
  fauna.add('duck', 52, 13.5, { n: 3, radius: 3.5, speed: 0.25, y: 0.06, seed: 21, grazeRatio: 0 });
  fauna.add('seal', -100, 19, { n: 3, radius: 4, speed: 0.1, y: 0.12, seed: 22, grazeRatio: 1 });
  fauna.finish();
  pieces += 6;

  // ============================================================
  // S5 — turtle bay aftermath: drifting scraps, planks, mist at the bay mouth
  // ============================================================
  // two drifting sail scraps + three broken planks: one instanced batch each, ultra-slow drift and rock
  const SCRAP_PTS = [[-0.9, -0.5], [0.9, -0.4], [0.7, 0.5], [-0.7, 0.45]];
  const scrapPrint = H.printed(SCRAP_PTS, paintScrap, { res: 1, cross: true });
  const scrapMat = Array.isArray(scrapPrint) ? scrapPrint[0] : scrapPrint;
  scrapMat.side = THREE.DoubleSide;
  const scrapGeo = new THREE.ShapeGeometry(new THREE.Shape(SCRAP_PTS.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
  shapeUVs(scrapGeo);
  scrapGeo.rotateX(-PI / 2);
  const scraps = [
    { x: -42, z: 8, a: rng() * TAU, r: 3.5, av: 0.018 },
    { x: -28, z: 2, a: rng() * TAU, r: 2.8, av: -0.014 },
  ];
  const scrapMesh = new THREE.InstancedMesh(scrapGeo, scrapMat, scraps.length);
  scrapMesh.frustumCulled = false; scrapMesh.castShadow = false;
  scene.add(scrapMesh);
  const PLANK_PTS = [[-0.85, -0.14], [0.85, -0.12], [0.8, 0.14], [-0.8, 0.12]];
  const plankPrint = H.printed(PLANK_PTS, paintPlank, { res: 1, cross: true });
  const plankMat = Array.isArray(plankPrint) ? plankPrint[0] : plankPrint;
  plankMat.side = THREE.DoubleSide;
  const plankGeo = new THREE.ShapeGeometry(new THREE.Shape(PLANK_PTS.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
  shapeUVs(plankGeo);
  plankGeo.rotateX(-PI / 2);
  const planks = [
    { x: -36, z: 5, a: rng() * TAU, r: 4.2, av: 0.012 },
    { x: -48, z: 10, a: rng() * TAU, r: 2.5, av: -0.016 },
    { x: -24, z: 7, a: rng() * TAU, r: 3.2, av: 0.015 },
  ];
  const plankMesh = new THREE.InstancedMesh(plankGeo, plankMat, planks.length);
  plankMesh.frustumCulled = false; plankMesh.castShadow = false;
  scene.add(plankMesh);
  pieces += scraps.length + planks.length;
  function updateDrift(list, mesh, dt, rockAmp) {
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      d.a += d.av * dt;
      const x = d.x + Math.cos(d.a) * d.r, z = d.z + Math.sin(d.a) * d.r * 0.7;
      _p.set(x, 0.07 + Math.sin(d.a * 3 + i) * 0.015, z);
      _e.set(Math.sin(d.a * 2.1) * rockAmp, d.a * 0.6 + i * 2.2, Math.cos(d.a * 1.7) * rockAmp, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(1, 1, 1);
      _m.compose(_p, _q, _s);
      mesh.setMatrixAt(i, _m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // thin mist cards at the bay's north entrance, drifting very slowly
  const MIST_PTS = [[-7, 0], [7, 0], [7, 1.1], [-7, 1.1]];
  const mistPrint = H.printed(MIST_PTS, paintMistCard, { res: 0.6, cross: true });
  const mistMat = Array.isArray(mistPrint) ? mistPrint[0] : mistPrint;
  mistMat.side = THREE.DoubleSide; mistMat.transparent = true; mistMat.depthWrite = false;
  const mists = [];
  const MIST_AT = [[-40, 0.3, 11, 0.4], [-30, 0.5, 9, -0.3], [-46, 0.4, 8, 0.9]];
  for (const [mx, my, mz, myaw] of MIST_AT) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.1), mistMat);
    shapeUVs(m.geometry);
    m.position.set(mx, my, mz);
    m.rotation.y = myaw;
    m.castShadow = false;
    scene.add(m);
    mists.push({ m, x0: mx, ph: rng() * 7 });
    pieces++;
  }

  // ============================================================
  // the ambient update
  // ============================================================
  function update(dt, t) {
    // S1 + ferry: follow lanes, bob and roll, flap sails, lay foam
    for (const sh of ships) {
      sh.fw.advance(dt);
      const pose = sh.fw.pose();
      sh.g.position.x = pose.x;
      sh.g.position.z = pose.z;
      sh.g.position.y = 0.1 + Math.sin(t * 1.7 + pose.x * 0.3) * 0.035;
      // ease the yaw toward the path heading (the follower flips at the ends)
      sh.yawS = sh.yawS + (pose.yaw - sh.yawS) * Math.min(1, dt * 2.5);
      if (Math.abs(pose.yaw - sh.yawS) > PI) sh.yawS = pose.yaw;   // end-of-line flip: snap, the pause hides it
      sh.g.rotation.y = sh.yawS;
      sh.rocker.rotation.z = Math.sin(t * 1.3 + pose.x * 0.2) * 0.025;
      sh.rocker.rotation.x = Math.sin(t * 0.9 + pose.z * 0.25) * 0.02;
      for (const sl of sh.sails) {
        sl.mesh.rotation.y = Math.sin(t * 1.8 + sl.ph) * 0.09;
        sl.mesh.rotation.x = Math.sin(t * 1.1 + sl.ph * 2) * 0.04;
      }
      // foam trail: a card astern every beat while under way
      if (sh.foamOn && pose.moving) {
        sh.foamAcc += dt;
        if (sh.foamAcc > 0.85) {
          sh.foamAcc = 0;
          const back = 2.6 * sh.g.scale.x;
          spawnFoam(pose.x - Math.cos(sh.yawS) * back, pose.z + Math.sin(sh.yawS) * back, { life: 2.6, s0: 0.55, grow: 1.8 });
        }
      }
    }
    updateFoam(dt);
    // S2 dolphins
    updateDolphins(dt, t);
    // S3 fishing boats: gentle rock at anchor
    for (const fb of fishingBoats) {
      fb.rocker.rotation.z = Math.sin(t * 1.4 + fb.ph) * 0.045;
      fb.rocker.rotation.x = Math.sin(t * 1.0 + fb.ph * 1.7) * 0.03;
      fb.g.position.y = 0.1 + Math.sin(t * 1.2 + fb.ph * 2.3) * 0.025;
    }
    // buoy lines bob
    for (let i = 0; i < buoyItems.length; i++) {
      const b = buoyItems[i];
      _p.set(b.x, 0.05 + Math.sin(t * 1.8 + b.ph) * 0.045, b.z);
      _e.set(Math.sin(t * 1.5 + b.ph) * 0.12, i * 0.7, Math.cos(t * 1.2 + b.ph * 2) * 0.1, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(1, 1, 1);
      _m.compose(_p, _q, _s);
      buoyMesh.setMatrixAt(i, _m);
    }
    buoyMesh.instanceMatrix.needsUpdate = true;
    // lantern buoys sway
    for (const lb of lanterns) {
      lb.holder.rotation.x = Math.sin(t * 1.3 + lb.ph) * 0.05;
      lb.holder.rotation.z = Math.cos(t * 1.1 + lb.ph * 1.4) * 0.06;
      lb.holder.position.y = 0.06 + Math.sin(t * 1.6 + lb.ph * 2) * 0.03;
    }
    // fauna (ducks, seals) and birds
    fauna.update(dt, t);
    birds.update(dt, t);
    // S5 drift
    updateDrift(scraps, scrapMesh, dt, 0.05);
    updateDrift(planks, plankMesh, dt, 0.07);
    for (const mi of mists) {
      mi.m.position.x = mi.x0 + Math.sin(t * 0.05 + mi.ph) * 2.2;
      mi.m.position.y = 0.4 + Math.sin(t * 0.11 + mi.ph * 2) * 0.06;
    }
  }

  return {
    update,
    reset() {},
    stats: { pieces },
  };
}

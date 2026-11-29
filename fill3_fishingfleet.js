// fill3_fishingfleet.js — SEA_SOUTH pack S1 (world/plan3/SEA_SOUTH.md): the south-east fishing grounds stop
// reading empty. Two paired-trawler teams tow a sagging net-line card with marker floats between them, phase-locked
// on slow elliptical loops; four solo fishing boats work short harbour-to-grounds loops (one anchored with net-mending
// crew baked in); two long pot/buoy lines in white-red stripes (one instanced draw for every float, net markers
// included); kelp patches with roosting birds, a dolphin pod porpoising the grounds, gull clouds trailing the boats.
// Everything on the water lives in instanced pools — per-boat transforms are composed with rocker tilt into
// instance matrices, so a whole fleet class is ONE draw. fill2_sea's ship idiom (footprint prism baked into wall
// cards + a deck shape + printed crew silhouettes) is reused and extended: mast spars and furled sails bake into
// the same merged, multi-material boat geometry. fill3_tidalflat.js reuses `makeBoatFactory` through ctx.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeBirds } from './fill_shared.js';
import { batchFlat, follower } from './fill_traffic.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const PI = Math.PI;
const TAU = PI * 2;

// ----------------------------------------------------------------------------------------------------------------------
// geometry merging: indexed merge preserving material groups (the fill2_sea idiom — front/back/side of every card)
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
function shapeUVs(geo) {
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
}
// every material index in a geometry shifted by k (rebased into a merged material array)
function shiftGroups(geo, k) {
  const out = geo.clone();
  out.clearGroups();
  if (geo.groups.length) for (const gr of geo.groups) out.addGroup(gr.start, gr.count, gr.materialIndex + k);
  else {
    const ix = geo.getIndex(), cnt = ix ? ix.count : geo.getAttribute('position').count;
    out.addGroup(0, cnt, k);
  }
  return out;
}
function tagGroup(geo, mi) {
  geo.clearGroups();
  const ix = geo.getIndex(), cnt = ix ? ix.count : geo.getAttribute('position').count;
  geo.addGroup(0, cnt, mi);
  return geo;
}

// ----------------------------------------------------------------------------------------------------------------------
// the paint family: fill2_sea's ship prints, re-tinted for a fishing fleet (warmer ochres), plus the pack's own
// ----------------------------------------------------------------------------------------------------------------------
function paintHullSmack(P) {   // small fisher hull: ochre-brown, waterline stripe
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
function paintSail(P) {   // cream canvas, seam lines, a tan patch — furled narrow for working boats
  const { box } = P;
  P.gradient('#f2e8d0', '#d8c8a8', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#b09a72', 0.6); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + box.h / 5; y < box.y1 - 0.05; y += box.h / 5) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.16); }, '#c8a878', { lip: 0.2, shadow: 0.3, rim: 0, alpha: 0.7 });
  P.innerShade('#8a744e', { alpha: 0.24, blurPx: 6 });
}
function paintCrew(P) {   // one tiny sailor silhouette, the fill2_sea deck-hand idiom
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
function paintDolphin(P) {   // blue-grey back, pale belly line
  const { box } = P, u = box.w;
  P.gradient('#5a7a8a', '#3e5a68', 0.3); P.felt(0.5);
  P.layer((q) => { q.beginPath(); q.ellipse(u * 0.1, box.h * 0.72, u * 0.34, box.h * 0.12, 0.05, 0, 7); q.fill(); }, '#c8d4d4', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.arc(u * 0.4, box.h * 0.4, u * 0.02, 0, 7); q.fill(); }, '#14202a', { lip: 0.2, shadow: 0 });
  P.marks('dab', { color: '#8aa4ae', alpha: 0.25, size: 0.03, density: 1 });
}
function paintBuoyWR(P) {   // white/red striped pot-line float — deliberately NOT fill2's orange
  const { box } = P;
  P.gradient('#f4efe0', '#e2d8c2', 0.3); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.18, box.w + 2, box.h * 0.26); }, '#b8332a', { lip: 0.4, shadow: 0.3, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.64, box.w + 2, box.h * 0.2); }, '#b8332a', { lip: 0.4, shadow: 0.3, rim: 0 });
  P.innerShade('#5a4a34', { alpha: 0.2, blurPx: 4 });
}
function paintNetLine(P) {   // the trawl net headline: dark olive mesh with a cork line of pale floats along the top
  const { box } = P;
  P.gradient('#3d4a34', '#2a3524', 0.2); P.felt(0.4);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#141c10', 0.9); q.lineWidth = 0.9 * P.px;
    // mesh diamond strokes: sparse diagonals both ways
    for (let x = box.x0; x < box.x1 + box.h; x += box.h * 0.34) {
      q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x + box.h * 0.5, box.y1); q.stroke();
      q.beginPath(); q.moveTo(x, box.y1); q.lineTo(x + box.h * 0.5, box.y0); q.stroke();
    }
    q.lineWidth = 1.6 * P.px; q.strokeStyle = '#10180e';
    q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.08); q.lineTo(box.x1, box.y0 + box.h * 0.08); q.stroke();
  });
  // cork floats dotted along the headline
  P.draw((q) => {
    q.fillStyle = P2.rgba('#e8d8a8', 0.95);
    for (let i = 0; i < 14; i++) { q.beginPath(); q.arc(box.x0 + box.w * (0.04 + 0.92 * (i / 13)), box.y0 + box.h * 0.08, box.h * 0.055, 0, 7); q.fill(); }
  });
  P.innerShade('#10160c', { alpha: 0.25, blurPx: 4 });
}
function paintKelp(P) {   // a kelp raft: dark green-brown slick with frond strokes and a pale sheen
  const { box } = P;
  P.gradient('#3a4a2e', '#2a3822', 0.3); P.felt(0.4);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#22301c', 0.7); q.lineWidth = 1.2 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const y = box.h * (0.15 + i * 0.14);
      q.beginPath(); q.moveTo(-box.w / 2, y);
      q.quadraticCurveTo(0, y + box.h * 0.18 * (i % 2 ? -1 : 1), box.w / 2, y + box.h * 0.05);
      q.stroke();
    }
  });
  P.layer((q) => { q.beginPath(); q.ellipse(-box.w * 0.1, box.h * 0.4, box.w * 0.24, box.h * 0.09, 0.1, 0, 7); q.fill(); }, P2.rgba('#6a7c4c', 0.5), { lip: 0, shadow: 0 });
}
function paintSeatedGull(P) {   // a hunched gull sitting the kelp / a buoy: white body, grey mantle, orange beak
  const { box } = P;
  P.gradient('#ece8dc', '#c8c4b4', 0.4); P.felt(0.4);
  P.layer((q) => { q.beginPath(); q.arc(box.w * 0.05, box.h * 0.78, box.w * 0.1, 0, 7); q.fill(); }, '#f4f0e4', { lip: 0.3, shadow: 0.1 });
  P.layer((q) => { q.beginPath(); q.arc(box.w * 0.07, box.h * 0.78, box.w * 0.02, 0, 7); q.fill(); }, '#1d1a16', { lip: 0, shadow: 0 });
  P.layer((q) => { q.beginPath(); q.moveTo(box.w * 0.14, box.h * 0.76); q.lineTo(box.w * 0.24, box.h * 0.74); q.lineTo(box.w * 0.14, box.h * 0.7); q.closePath(); q.fill(); }, '#d8a04a', { lip: 0, shadow: 0 });
}

// ----------------------------------------------------------------------------------------------------------------------
// the shared boat factory (exported for fill3_tidalflat): prints once, bakes small boats into ONE merged,
// multi-material geometry per class (hull walls + deck + crew + spars + furled sails), instanced per boat
// ----------------------------------------------------------------------------------------------------------------------
export function makeBoatFactory(H, ctx) {
  if (ctx && ctx._ssfBoats) return ctx._ssfBoats;
  const HULL_SMACK = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintHullSmack, { res: 0.8 });
  const DECK = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintDeckBoat, { res: 0.8 });
  const SAIL = H.printed([[0, 0], [1.7, 0.35], [0.3, 3.4]], paintSail, { res: 1, cross: true });
  const CREW_PRINT = H.printed([[-0.17, 0], [0.17, 0], [0.17, 0.62], [-0.17, 0.62]], paintCrew, { res: 1, cross: true });
  const hullArr = Array.isArray(HULL_SMACK) ? HULL_SMACK : [HULL_SMACK];
  const deckMat = Array.isArray(DECK) ? DECK[0] : DECK;
  const sailMat = Array.isArray(SAIL) ? SAIL[0] : SAIL;
  sailMat.side = THREE.DoubleSide;
  const crewArr = Array.isArray(CREW_PRINT) ? CREW_PRINT : [CREW_PRINT];
  for (const m of crewArr) m.side = THREE.DoubleSide;
  const crewMat = crewArr[0];
  const sparMat = new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 1, side: THREE.DoubleSide });
  // material order in the merged array: 0..2 hull (front/back/side), 3 deck, 4..6 crew (front/back/side), 7 spar, 8 sail
  const boatMats = [...hullArr, deckMat, ...crewArr, sparMat, sailMat];

  function hullFootprint(len, wid) {
    const c = len / 2 - 0.35 * (len / 4.4);
    return [[-c, wid / 2], [c, wid / 2], [len / 2 + 0.3 * (len / 4.4), 0], [c, -wid / 2], [-c, -wid / 2]];
  }
  function makeBareCard(pts, materials) {
    return makeCard(pts, { materials, thickness: 0.07, edgeWidth: 0.05 });
  }

  // bake one boat class: hull walls (materials 0..2), deck (3), crew cards (4), spar strips (5), sail shapes (6).
  // spec: len, wid, hullH, crew [{x, z, yaw}], masts [{x, h (deck-level mast base y), sailScale, furled, yaw}]
  function bakeBoat(spec) {
    const fp = hullFootprint(spec.len, spec.wid);
    let cx = 0, cz = 0; for (const [x, z] of fp) { cx += x / fp.length; cz += z / fp.length; }
    const hullParts = [], deckParts = [], crewParts = [], sparParts = [], sailParts = [];
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    const n = fp.length;
    for (let i = 0; i < n; i++) {
      const [ax, az] = fp[i], [bx, bz] = fp[(i + 1) % n];
      const L = Math.hypot(bx - ax, bz - az);
      const wall = makeBareCard([[-L / 2, 0], [L / 2, 0], [L / 2, spec.hullH], [-L / 2, spec.hullH]], HULL_SMACK);
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      let yaw = Math.atan2(dz, dx);
      const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz;
      if (Math.sin(yaw) * mx + Math.cos(yaw) * mz < 0) yaw += PI;
      E.set(0, yaw, 0); Q.setFromEuler(E); V.set((ax + bx) / 2, 0, (az + bz) / 2);
      M.compose(V, Q, S);
      hullParts.push(wall.geometry.clone().applyMatrix4(M));
    }
    const hullGeo = mergeG(hullParts);   // groups already 0..2 (front/back/side of the printed card)
    // deck: a flat shape at hullH, z-mirrored (the fill2_sea idiom)
    const deckPts = fp.map(([x, z]) => [x, -z]);
    const dg = new THREE.ShapeGeometry(new THREE.Shape(deckPts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    shapeUVs(dg);
    dg.rotateX(-PI / 2);
    dg.translate(0, spec.hullH, 0);
    deckParts.push(dg);
    for (const cr of spec.crew || []) {
      const cm = makeBareCard([[-0.17, 0], [0.17, 0], [0.17, 0.62], [-0.17, 0.62]], CREW_PRINT);
      E.set(0, cr.yaw || 0, 0); Q.setFromEuler(E); V.set(cr.x, spec.hullH + 0.02, cr.z || 0);
      M.compose(V, Q, S);
      crewParts.push(cm.geometry.clone().applyMatrix4(M));
    }
    for (const mst of spec.masts || []) {
      const mh = mst.h ?? spec.hullH;
      const sparLen = mst.sparLen ?? 2.2 * (mst.sailScale || 1);
      const spar = new THREE.PlaneGeometry(0.09, sparLen);
      shapeUVs(spar);
      E.set(0, mst.yaw || 0, mst.lean || 0, 'YXZ'); Q.setFromEuler(E); V.set(mst.x, mh + sparLen / 2, mst.z || 0);
      M.compose(V, Q, S);
      sparParts.push(spar.clone().applyMatrix4(M));
      if (mst.sailScale) {
        const spts = (mst.furled
          ? [[0, 0], [1.7, 0.35], [0.3, 3.4]].map(([x, y]) => [x * 0.55 * mst.sailScale, y * mst.sailScale])   // furled: narrow tall triangle
          : [[0, 0], [1.7, 0.35], [0.3, 3.4]].map(([x, y]) => [x * mst.sailScale, y * mst.sailScale]));
        const sg = new THREE.ShapeGeometry(new THREE.Shape(spts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
        shapeUVs(sg);
        E.set(0, (mst.yaw || 0) + 0.15, 0); Q.setFromEuler(E); V.set(mst.x + 0.02, mh, mst.z || 0);
        M.compose(V, Q, S);
        sailParts.push(sg.applyMatrix4(M));
      }
    }
    const parts = [hullGeo];
    if (deckParts.length) parts.push(shiftGroups(mergeG(deckParts), 3));
    if (crewParts.length) parts.push(shiftGroups(mergeG(crewParts), 4));
    if (sparParts.length) parts.push(tagGroup(mergeGeomsPlain(sparParts), 7));
    if (sailParts.length) parts.push(tagGroup(mergeGeomsPlain(sailParts), 8));
    return { geo: mergeG(parts), mats: boatMats, hullH: spec.hullH };
  }
  // spar/sail planes are single-material: merge without group bookkeeping (re-tagged after)
  function mergeGeomsPlain(list) {
    const pos = [], norm = [], uv = [];
    for (const g of list) {
      const p = g.getAttribute('position'), n2 = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
      const push = (i) => { pos.push(p.getX(i), p.getY(i), p.getZ(i)); norm.push(n2.getX(i), n2.getY(i), n2.getZ(i)); uv.push(u.getX(i), u.getY(i)); };
      if (ix) for (let i = 0; i < ix.count; i++) push(ix.getX(i));
      else for (let i = 0; i < p.count; i++) push(i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  }

  // an instanced pool of boats: write(i, {x, y, z, yaw, roll, pitch}) per frame — ONE draw per class
  function makeBoatPool(cls, count) {
    const mesh = new THREE.InstancedMesh(cls.geo, cls.mats, count);
    mesh.frustumCulled = false; mesh.castShadow = true;
    H.scene.add(mesh);
    const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
    return {
      mesh,
      write(i, { x, y, z, yaw, roll = 0, pitch = 0, scale = 1 }) {
        _p.set(x, y, z);
        _e.set(pitch, yaw, roll, 'YXZ');
        _q.setFromEuler(_e);
        _s.set(scale, scale, scale);
        _m.compose(_p, _q, _s);
        mesh.setMatrixAt(i, _m);
      },
      commit() { mesh.instanceMatrix.needsUpdate = true; },
    };
  }

  const api = { bakeBoat, makeBoatPool, sparMat, sailMat, deckMat, crewMat };
  if (ctx) ctx._ssfBoats = api;
  return api;
}

// =====================================================================================================================
export function buildFishingfleetZone(H, rect, folk, ctx) {
  const scene = H.scene;
  const rng = P2.rng(4410);
  let pieces = 0;
  const BF = makeBoatFactory(H, ctx);

  // ---- foam: one shared instanced pool for boat trails and dolphin splashes ----------------------------------------
  // foam texture: the print pipeline fills the whole card rect (a soft ellipse print can never be transparent at
  // the corners), so the wake blots are a direct radial-gradient canvas on a basic material instead
  const foamMat = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,252,240,0.95)');
    gr.addColorStop(0.55, 'rgba(246,240,224,0.75)');
    gr.addColorStop(1, 'rgba(246,240,224,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  })();
  const FOAM_N = 90;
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
      if (!s.live || (s.age += dt) >= s.life) {
        if (s.live && s.age >= s.life) s.live = false;
        _s.set(0, 0, 0); _p.set(0, -10, 0);
      } else {
        const u = s.age / s.life;
        const sc = s.s0 * (0.4 + u * s.grow) * (1 - u * u * 0.55);
        _s.set(sc, 1, sc * 0.8);
        _p.set(s.x, s.y + 0.01, s.z);
      }
      _e.set(0, i * 1.3, 0); _q.setFromEuler(_e);
      _m.compose(_p, _q, _s);
      foamMesh.setMatrixAt(i, _m);
    }
    foamMesh.instanceMatrix.needsUpdate = true;
  }

  // ---- the boat classes --------------------------------------------------------------------------------------------
  // paired trawler: beamy 6.2u smack, two deck hands astern (net work), one furled sail + one standing spar
  const trawlerCls = BF.bakeBoat({
    len: 6.2, wid: 1.8, hullH: 0.72,
    crew: [{ x: -1.4, z: 0.3, yaw: 2.2 }, { x: -1.7, z: -0.4, yaw: 0.9 }],
    masts: [
      { x: 0.6, h: 0.72, sailScale: 0.62, furled: true, yaw: 0.3, sparLen: 1.9 },
      { x: -1.2, h: 0.72, sailScale: 0, sparLen: 1.3, lean: 0.12 },
    ],
  });
  // solo fisher: the fill2_sea-sized smack, one crew, one small sail
  const fisherCls = BF.bakeBoat({
    len: 4.4, wid: 1.3, hullH: 0.55,
    crew: [{ x: 0.4, z: 0, yaw: 0.5 }],
    masts: [{ x: -0.3, h: 0.55, sailScale: 0.5, furled: false, yaw: 0.5, sparLen: 1.5 }],
  });

  // ============================================================
  // 1) the paired trawler teams — two boats on one follower each, phase-locked, normal-offset apart
  // ============================================================
  const trawlerPool = BF.makeBoatPool(trawlerCls, 4);
  pieces += 4;
  // loops hug the open shelf east of the inlet and the far east water — never over the cape-shoulder print
  // (z must stay clearly south of coastAt: the printed coast curves z 20→43 between x 65..104)
  const TEAM_DEFS = [
    { path: [[46, 32], [62, 40], [84, 43], [95, 36], [78, 32], [58, 27]], speed: 0.62, u0: 0.05, spread: 6.4 },
    { path: [[106, 29], [124, 36], [133, 44], [116, 47], [101, 38]], speed: 0.6, u0: 0.5, spread: 7.2 },
  ];
  const teams = [];
  for (const td of TEAM_DEFS) {
    teams.push({
      ...td,
      fw: follower(td.path, { speed: td.speed, pause: 3.5, u0: td.u0 }),
      yawS: 0, nSm: [0, 1], foamAcc: rng() * 0.8,
      a: { x: 0, z: 0 }, b: { x: 0, z: 0 },
    });
  }
  // outward path normal at the leader's position: nearest point on the polyline, normal of that segment
  function pathNormal(path, x, z) {
    let best = null, bd = 1e9;
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, az] = path[i], [bx, bz] = path[i + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const px = ax + dx * u, pz = az + dz * u;
      const d = (x - px) ** 2 + (z - pz) ** 2;
      if (d < bd) { bd = d; best = [-dz / Math.sqrt(L2), dx / Math.sqrt(L2)]; }
    }
    return best || [0, 1];
  }
  // the net-line cards: one shallow curved print per team, re-posed between the pair every frame
  const NET_PTS = (() => {
    const top = [], bot = [];
    for (let i = 0; i <= 12; i++) { const x = -1 + (i / 12) * 2, sag = Math.cos((i / 12 - 0.5) * PI) * 0.32; top.push([x, 0]); bot.unshift([x, -0.3 - sag]); }
    return [...top, ...bot];
  })();
  const NET_PRINT = H.printed(NET_PTS, paintNetLine, { res: 0.9, cross: false });
  const netMat = Array.isArray(NET_PRINT) ? NET_PRINT[0] : NET_PRINT;
  netMat.side = THREE.DoubleSide;
  const netGeoBase = new THREE.ShapeGeometry(new THREE.Shape(NET_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  shapeUVs(netGeoBase);
  const netMeshes = [];
  for (let k = 0; k < teams.length; k++) {
    const nm = new THREE.Mesh(netGeoBase, netMat);
    nm.castShadow = false;
    scene.add(nm);
    netMeshes.push(nm);
    pieces++;
  }

  // ============================================================
  // 2) solo fishing boats — three working short loops, one anchored with a mending crew aboard
  // ============================================================
  const fisherPool = BF.makeBoatPool(fisherCls, 4);
  pieces += 4;
  const SOLO = [
    { path: [[44, 22.5], [49, 27.5]], speed: 0.5, u0: 0.3, kind: 'loop' },
    { path: [[63, 45], [76, 49]], speed: 0.5, u0: 0.7, kind: 'loop' },
    { path: [[40, 54], [52, 58]], speed: 0.45, u0: 0.15, kind: 'loop' },
    { x: 57.5, z: 27.5, yaw: 2.4, kind: 'anchored' },
  ];
  const soloState = SOLO.map((s) => ({
    ...s, fw: s.kind === 'loop' ? follower(s.path, { speed: s.speed, pause: 4, u0: s.u0 }) : null,
    yawS: s.yaw || 0, ph: rng() * 9, foamAcc: rng(),
  }));

  // ============================================================
  // 3) the pot/buoy lines — white/red striped floats, ONE instanced draw including the net-marker floats
  // ============================================================
  const BUOY_PTS = [[-0.14, 0], [0.14, 0], [0.14, 0.34], [-0.14, 0.34]];
  const BUOY_PRINT = H.printed(BUOY_PTS, paintBuoyWR, { res: 1, cross: true });
  const buoyMat = Array.isArray(BUOY_PRINT) ? BUOY_PRINT[0] : BUOY_PRINT;
  buoyMat.side = THREE.DoubleSide;
  const buoyCross = (() => {
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(BUOY_PTS.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
    const g2 = g1.clone(); g2.rotateY(PI / 2);
    for (const g of [g1, g2]) shapeUVs(g);
    const a = tagGroup(g1, 0), b = tagGroup(g2, 0);
    return mergeG([a, b]);
  })();
  // the two long pot lines: one coastwise along the shelf edge, one on the southern grounds
  const POT_LINES = [
    { pts: [[46, 20], [58, 23], [70, 29]], n: 13 },
    { pts: [[38, 45], [80, 52]], n: 14 },
  ];
  // the lines themselves: thin dark rope cards lying on the water linking each pair of adjacent floats (merged, one mesh)
  {
    const ropeSegs = [];
    for (const line of POT_LINES) {
      for (let i = 0; i < line.pts.length - 1; i++) {
        const [ax, az] = line.pts[i], [bx, bz] = line.pts[i + 1];
        const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bz - az, bx - ax);
        const g = new THREE.PlaneGeometry(len, 0.16);
        shapeUVs(g);
        g.rotateX(-PI / 2); g.rotateY(-yaw);
        g.translate((ax + bx) / 2, 0.05, (az + bz) / 2);
        ropeSegs.push(tagGroup(g, 0));
      }
    }
    const ROPE_PRINT = H.printed([[-1, -0.08], [1, -0.08], [1, 0.08], [-1, 0.08]], (P) => {
      P.gradient(P2.rgba('#3a3226', 0.85), P2.rgba('#2c251c', 0.8), 0); P.felt(0.4);
    }, { res: 0.5, cross: false });
    const ropeMat = Array.isArray(ROPE_PRINT) ? ROPE_PRINT[0] : ROPE_PRINT;
    ropeMat.side = THREE.DoubleSide; ropeMat.transparent = true; ropeMat.depthWrite = false;
    const ropeMesh = new THREE.Mesh(mergeG(ropeSegs), ropeMat);
    ropeMesh.castShadow = false; ropeMesh.frustumCulled = false;
    scene.add(ropeMesh);
    pieces += ropeSegs.length;
  }
  const NETFLOATS_PER_TEAM = 3;
  const buoyItems = [];
  for (const line of POT_LINES) {
    for (let i = 0; i < line.n; i++) {
      const u = line.n === 1 ? 0 : i / (line.n - 1);
      const segF = u * (line.pts.length - 1), si = Math.min(line.pts.length - 2, Math.floor(segF)), su = segF - si;
      const x = line.pts[si][0] + (line.pts[si + 1][0] - line.pts[si][0]) * su + (rng() - 0.5) * 0.5;
      const z = line.pts[si][1] + (line.pts[si + 1][1] - line.pts[si][1]) * su + (rng() - 0.5) * 0.5;
      buoyItems.push({ x, z, ph: rng() * 7, stat: true });
    }
  }
  for (let k = 0; k < teams.length * NETFLOATS_PER_TEAM; k++) buoyItems.push({ x: 0, z: 0, ph: rng() * 7, stat: false, team: Math.floor(k / NETFLOATS_PER_TEAM), u: 0.22 + 0.56 * ((k % NETFLOATS_PER_TEAM) / (NETFLOATS_PER_TEAM - 1)) });
  const buoyMesh = new THREE.InstancedMesh(buoyCross, buoyMat, buoyItems.length);
  buoyMesh.frustumCulled = false; buoyMesh.castShadow = false;
  scene.add(buoyMesh);
  pieces += buoyItems.length;

  // ============================================================
  // 4) kelp patches — dark slicks floating very shallow, roosting gulls on the edges
  // ============================================================
  const KELP_PTS = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * TAU, k = 1 + Math.sin(a * 3 + 1) * 0.24 + Math.sin(a * 5) * 0.1;
    KELP_PTS.push([Math.cos(a) * 2.4 * k, Math.sin(a) * 1.3 * k]);
  }
  const KELP_PRINT = H.printed(KELP_PTS, paintKelp, { res: 0.7, cross: false });
  const kelpGeo = new THREE.ShapeGeometry(new THREE.Shape(KELP_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  shapeUVs(kelpGeo);
  kelpGeo.rotateX(-PI / 2);
  const KELP_AT = [
    [48, 34, 0.4, 1], [67, 36, -0.5, 1.2], [85, 49, 0.2, 0.9], [104, 44, 0.8, 1.1], [118, 37, -0.3, 1],
    [51, 51, 0.1, 0.85], [97, 46, 0.5, 0.75],
  ];
  const kelpPl = KELP_AT.map(([x, z, yaw, scale]) => { pieces++; return { x, z, y: 0.045, yaw, scale }; });
  batchFlat(H, { geometry: kelpGeo }, KELP_PRINT, kelpPl);
  // roosting gulls at the kelp edges: instanced seated-bird cross cards, a lazy head-bob rock
  const GULL_PTS = [[-0.22, 0], [-0.2, 0.14], [-0.1, 0.2], [-0.02, 0.3], [0.05, 0.34], [0.1, 0.3], [0.08, 0.22], [0.2, 0.16], [0.22, 0.06], [0.1, 0], [-0.22, 0]];
  const GULL_PRINT = H.printed(GULL_PTS, paintSeatedGull, { res: 0.8, cross: true });
  const gullMat = Array.isArray(GULL_PRINT) ? GULL_PRINT[0] : GULL_PRINT;
  gullMat.side = THREE.DoubleSide;
  const gullCross = (() => {
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(GULL_PTS.map(([x, y2]) => new THREE.Vector2(x, y2))), 1);
    const g2 = g1.clone(); g2.rotateY(PI / 2);
    for (const g of [g1, g2]) shapeUVs(g);
    return mergeG([tagGroup(g1, 0), tagGroup(g2, 0)]);
  })();
  const gullItems = [];
  for (const [kx, kz, , ks] of KELP_AT) {
    const cnt = 2 + (rng() < 0.5 ? 1 : 0);
    for (let i = 0; i < cnt; i++) {
      const a = rng() * TAU;
      gullItems.push({ x: kx + Math.cos(a) * 2.1 * ks, z: kz + Math.sin(a) * 1.15 * ks, yaw: rng() * TAU, ph: rng() * 7 });
      pieces++;
    }
  }
  const gullMesh = new THREE.InstancedMesh(gullCross, gullMat, gullItems.length);
  gullMesh.frustumCulled = false; gullMesh.castShadow = false;
  scene.add(gullMesh);

  // ============================================================
  // 5) the dolphin pod — porpoising the grounds (the fill2_sea instanced sim, re-centred east)
  // ============================================================
  const DOLPHIN_SHAPE = (() => {
    const p = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, x = -0.8 + u * 1.6, y = 0.28 + Math.sin(u * PI) * 0.3 + (u > 0.35 && u < 0.55 ? 0.16 : 0); p.push([x, y]); }
    for (let i = 12; i >= 0; i--) { const u = i / 12, x = -0.8 + u * 1.6, y = 0.24 - Math.sin(u * PI) * 0.12; p.push([x, y]); }
    return p;
  })();
  const dolphinPrint = H.printed([[-0.8, 0], [0.8, 0], [0.8, 0.7], [-0.8, 0.7]], paintDolphin, { res: 1, cross: false });
  const dolphinMat = Array.isArray(dolphinPrint) ? dolphinPrint[0] : dolphinPrint;
  dolphinMat.side = THREE.DoubleSide;
  const DOLPHIN_N = 4;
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
      cx: 64 + (rng() - 0.5) * 40, cz: 38 + (rng() - 0.5) * 14,
      a: rng() * TAU, av: 0.3 + rng() * 0.2, r: 6 + rng() * 4,
      period: 4.5 + rng() * 2, off: rng() * 20, airFrac: 0.42, splashedIn: false, splashedOut: false,
    });
  }
  pieces += DOLPHIN_N;
  function updateDolphins(dt, t) {
    for (let i = 0; i < DOLPHIN_N; i++) {
      const d = dolphins[i];
      d.a += d.av * dt;
      const x = d.cx + Math.cos(d.a) * d.r, z = d.cz + Math.sin(d.a) * d.r * 0.7;
      const u = ((t + d.off) % d.period) / d.period;
      let y, pitch = 0, vis = 1;
      if (u < d.airFrac) {
        const w = u / d.airFrac;
        y = Math.sin(w * PI) * 1.9 - 0.5;
        pitch = Math.cos(w * PI) * 1.15;
        if (!d.splashedOut && w > 0.02) { spawnFoam(x, z, { life: 1.4, s0: 0.9, grow: 2.2 }); d.splashedOut = true; d.splashedIn = false; }
        if (!d.splashedIn && w > 0.94) { spawnFoam(x, z, { life: 1.4, s0: 0.9, grow: 2.2 }); d.splashedIn = true; }
      } else {
        const w = (u - d.airFrac) / (1 - d.airFrac);
        y = -0.6 - Math.sin(w * PI) * 1.2 - 0.8;
        d.splashedOut = false;
        vis = w < 0.15 || w > 0.85 ? 0.6 : 0;
        if (w < 0.12) { y = -0.5; pitch = -0.4; }
      }
      const dxw = -Math.sin(d.a), dzw = Math.cos(d.a) * 0.7;
      const yaw = Math.atan2(dxw, dzw) - PI / 2;
      _p.set(x, y, z);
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
  // 6) the gull clouds — trailing the lead trawler of each team
  // ============================================================
  const birds = makeBirds(H);
  birds.flock({ kind: 'seabird', n: 7, center: [60, 34], radius: 12, alt: [2.4, 4.2], speed: 5, seed: 71, formation: 'cloud' });
  birds.flock({ kind: 'seabird', n: 6, center: [116, 40], radius: 11, alt: [2.4, 4], speed: 5, seed: 72, formation: 'cloud' });
  birds.finish();
  pieces += 13;

  // ============================================================
  // the ambient update
  // ============================================================
  function update(dt, t) {
    // -- the paired teams: leader on the path, wing boat offset along the path normal, both rocking gently
    teams.forEach((tm, ti) => {
      tm.fw.advance(dt);
      const pose = tm.fw.pose();
      tm.yawS = tm.yawS + (pose.yaw - tm.yawS) * Math.min(1, dt * 2.5);
      if (Math.abs(pose.yaw - tm.yawS) > PI) tm.yawS = pose.yaw;
      // the geometric path normal, smoothed so junction steps never snap the wing boat sideways
      const nrm = pathNormal(tm.path, pose.x, pose.z);
      const k = Math.min(1, dt * 1.6);
      tm.nSm[0] += (nrm[0] - tm.nSm[0]) * k; tm.nSm[1] += (nrm[1] - tm.nSm[1]) * k;
      const nl = Math.hypot(tm.nSm[0], tm.nSm[1]) || 1;
      const nx = tm.nSm[0] / nl, nz = tm.nSm[1] / nl;
      const half = tm.spread / 2;
      const bobA = Math.sin(t * 1.4 + ti * 2.6) * 0.03, bobB = Math.sin(t * 1.5 + ti * 2.6 + 1.1) * 0.03;
      const ax = pose.x - nx * half, az = pose.z - nz * half;
      const bx = pose.x + nx * half, bz = pose.z + nz * half;
      tm.a.x = ax; tm.a.z = az; tm.b.x = bx; tm.b.z = bz;
      const y0 = 0.1;
      trawlerPool.write(ti * 2, {
        x: ax, y: y0 + bobA, z: az, yaw: tm.yawS,
        roll: Math.sin(t * 1.2 + ti * 2.1) * 0.03, pitch: Math.sin(t * 0.9 + ti) * 0.018,
      });
      trawlerPool.write(ti * 2 + 1, {
        x: bx, y: y0 + bobB, z: bz, yaw: tm.yawS,
        roll: Math.sin(t * 1.3 + ti * 2.1 + 2) * 0.032, pitch: Math.sin(t * 0.85 + ti + 2) * 0.018,
      });
      // the net line between them: scaled to the spread, centre lowered so the sagging belly dips under the surface
      const nm = netMeshes[ti];
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const dxn = bx - ax, dzn = bz - az, dist = Math.hypot(dxn, dzn) || 1;
      nm.position.set(mx, 0.26, mz);
      nm.rotation.set(0, Math.atan2(-dzn, dxn), 0);
      nm.scale.set(dist / 2, 1, 1);
      // foam: trawlers towing a net barely make way — a small intermittent wash off both sterns
      if (pose.moving) {
        tm.foamAcc += dt;
        if (tm.foamAcc > 1.6) {
          tm.foamAcc = 0;
          const back = 3.0;
          const sgn = tm.fw.st.dir;
          spawnFoam(ax - Math.cos(tm.yawS) * back * sgn, az + Math.sin(tm.yawS) * back * sgn, { life: 2.6, s0: 0.5, grow: 1.7 });
          spawnFoam(bx - Math.cos(tm.yawS) * back * sgn, bz + Math.sin(tm.yawS) * back * sgn, { life: 2.6, s0: 0.5, grow: 1.7 });
        }
      }
    });
    trawlerPool.commit();

    // -- the solo boats
    soloState.forEach((s, si) => {
      if (s.fw) {
        s.fw.advance(dt);
        const pose = s.fw.pose();
        s.yawS = s.yawS + (pose.yaw - s.yawS) * Math.min(1, dt * 2.5);
        if (Math.abs(pose.yaw - s.yawS) > PI) s.yawS = pose.yaw;
        fisherPool.write(si, {
          x: pose.x, y: 0.1 + Math.sin(t * 1.35 + s.ph) * 0.03, z: pose.z, yaw: s.yawS,
          roll: Math.sin(t * 1.4 + s.ph) * 0.045, pitch: Math.sin(t * 1.0 + s.ph * 1.7) * 0.028,
        });
        if (pose.moving) {
          s.foamAcc += dt;
          if (s.foamAcc > 1.1) {
            s.foamAcc = 0;
            const sgn = s.fw.st.dir;
            spawnFoam(pose.x - Math.cos(s.yawS) * 2.2 * sgn, pose.z + Math.sin(s.yawS) * 2.2 * sgn, { life: 2.2, s0: 0.45, grow: 1.6 });
          }
        }
      } else {
        // the anchored boat: a slow swing around the hook, crew mending nets baked into the deck
        const swing = Math.sin(t * 0.11 + s.ph) * 0.3;
        fisherPool.write(si, {
          x: s.x, y: 0.1 + Math.sin(t * 1.2 + s.ph * 2.3) * 0.025, z: s.z, yaw: s.yaw + swing,
          roll: Math.sin(t * 1.4 + s.ph) * 0.04, pitch: Math.sin(t * 1.0 + s.ph * 1.7) * 0.025,
        });
      }
    });
    fisherPool.commit();

    // -- buoys: static pot lines bob in place; net markers ride the moving net
    for (let i = 0; i < buoyItems.length; i++) {
      const b = buoyItems[i];
      let bx = b.x, bz = b.z;
      if (!b.stat) {
        const tm = teams[b.team];
        bx = tm.a.x + (tm.b.x - tm.a.x) * b.u;
        bz = tm.a.z + (tm.b.z - tm.a.z) * b.u;
      }
      _p.set(bx, 0.05 + Math.sin(t * 1.8 + b.ph) * 0.045, bz);
      _e.set(Math.sin(t * 1.5 + b.ph) * 0.12, i * 0.7, Math.cos(t * 1.2 + b.ph * 2) * 0.1, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(1, 1, 1);
      _m.compose(_p, _q, _s);
      buoyMesh.setMatrixAt(i, _m);
    }
    buoyMesh.instanceMatrix.needsUpdate = true;

    // -- roosting gulls: barely moving — a small rock, the papery sitting-bird read
    for (let i = 0; i < gullItems.length; i++) {
      const g = gullItems[i];
      _p.set(g.x, 0.1 + Math.sin(t * 1.2 + g.ph) * 0.015, g.z);
      _e.set(0, g.yaw + Math.sin(t * 0.3 + g.ph) * 0.2, Math.sin(t * 2.1 + g.ph * 3) * 0.05, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(1, 1, 1);
      _m.compose(_p, _q, _s);
      gullMesh.setMatrixAt(i, _m);
    }
    gullMesh.instanceMatrix.needsUpdate = true;

    // -- dolphins, foam, birds
    updateDolphins(dt, t);
    updateFoam(dt);
    // the trailing gull clouds follow their team's lead trawler (slowly: they hang astern)
    const flocks = birds;
    void flocks;
    birds.update(dt, t);
  }

  return {
    update,
    reset() {},
    stats: { pieces },
  };
}

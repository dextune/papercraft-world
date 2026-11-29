// fill_whaling.js — WEST pack C: the NW cliff coast whaling village at (-118,2). Six small dark-roofed houses
// with lit windows facing the sea, a whale-bone arch over the village entrance, two try-pot stations with fire
// glow and smoke, net drying racks, oil barrels (instanced), a one-mesh wooden jetty reaching past the surf,
// the stone lookout tower at (-90,-2) with a flapping flag, and whalers walking jetty-to-village. Repeated
// statics are instanced or merged into single draw calls per the draw-call budget. Self-contained per ZONES.md.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { smokePlume, flap } from './fill_shared.js';
import { coastAt } from './map.js';

const PI = Math.PI;

// ---- shared-print construction mechanics (boxShared verbatim from village.js) -----------------------------------------
const MATS = new Map();
function cardM(pts, key, opts) {
  const hit = MATS.get(key);
  if (hit) return makeCard(pts, { ...opts, materials: hit });
  const m = makeCard(pts, opts);
  MATS.set(key, m.material);
  return m;
}
function boxShared(opts) {
  const { w = 4, d = 3, wallH = 3, roofH = 1.8, overhang = 0.2, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, rimLight, print = {}, cacheKey = 'b' } = opts;
  const g = new THREE.Group();
  const base = { paper, thickness, edgeWidth, back: 'kraft', ...(rimLight ? { rimLight } : {}), pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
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
    right.rotation.y = PI - (PI / 2) * k1;
    left.rotation.y = -PI + (PI / 2) * k1;
    roofF.rotation.x = -(PI / 2 - phi) * k2;
    roofB.rotation.x = -2 * phi * k2;
    ridge.rotation.x = -roofF.rotation.x;
  };
  g.userData.follow(1);
  return g;
}

// ---- geometry merging: repeated statics share ONE draw call per material ----------------------------------------------
function mergeGeoms(list) {
  const items = [];
  for (const g of list) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    const groups = g.groups.length ? g.groups : [{ start: 0, count: ix ? ix.count : p.count, materialIndex: 0 }];
    const part = { pos: [], norm: [], uv: [], groups: [] };
    for (let i = 0; i < p.count; i++) {
        part.pos.push(p.getX(i), p.getY(i), p.getZ(i));
        part.norm.push(n ? n.getX(i) : 0, n ? n.getY(i) : 0, n ? n.getZ(i) : 1);
        // extruded card geometries carry no uv attribute: the print maps shape coordinates, so positions ARE the uvs
        part.uv.push(u ? u.getX(i) : p.getX(i), u ? u.getY(i) : p.getY(i));
      }
    for (const grp of groups) {
      if (ix) for (let i = grp.start; i < grp.start + grp.count; i++) part.groups.push([grp.materialIndex, ix.getX(i)]);
      else for (let i = grp.start; i < grp.start + grp.count; i++) part.groups.push([grp.materialIndex, i]);
    }
    items.push(part);
  }
  const pos = [], norm = [], uv = [], idx = [];
  let vOff = 0;
  const geo = new THREE.BufferGeometry();
  const order = [];
  for (const part of items) for (const [mi] of part.groups) if (!order.includes(mi)) order.push(mi);
  for (const mi of order) {
    const start = idx.length;
    for (const part of items) {
      if (!part._written) {
        for (const v of part.pos) pos.push(v);
        for (const v of part.norm) norm.push(v);
        for (const v of part.uv) uv.push(v);
        part._vOff = vOff; vOff += part.pos.length / 3; part._written = true;
      }
      for (const [g2, vi] of part.groups) if (g2 === mi) idx.push(vi + part._vOff);
    }
    if (idx.length > start) geo.addGroup(start, idx.length - start, mi);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}
function instancedCross(pts, mats, count, scene) {
  const one = makeCard(pts, { materials: mats });
  const g1 = one.geometry.clone();
  const g2 = one.geometry.clone(); g2.rotateY(PI / 2);
  const mesh = new THREE.InstancedMesh(mergeGeoms([g1, g2]), one.material, count);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}
const _m4 = new THREE.Matrix4(), _v3 = new THREE.Vector3(), _qt = new THREE.Quaternion(), _sc = new THREE.Vector3(), _eu = new THREE.Euler();
function stampInst(mesh, i, x, z, yaw, sc = 1) {
  _v3.set(x, 0, z); _eu.set(0, yaw, 0); _qt.setFromEuler(_eu); _sc.setScalar(sc);
  _m4.compose(_v3, _qt, _sc); mesh.setMatrixAt(i, _m4);
}

// ---- paints ----------------------------------------------------------------------------------------------------------
const wwHouse = (litShare) => (P) => {   // the whaling cottage front: weather-dark clapboard, one warm-lit window
  const { box } = P;
  P.gradient('#6e6252', '#4e4438', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#38302a', alpha: 0.3, size: 0.07, width: 1.0, density: 0.9 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#2e2620', 0.4); q.lineWidth = 0.8 * P.px;
    for (let y = box.y0 + box.h * 0.2; y < box.y1; y += box.h * 0.2) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 + box.h * 0.05, box.w * 0.2, box.h * 0.55); }, '#2a2018', { lip: 0.4, shadow: 0.5 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.1, box.y0 + box.h * 0.32, box.w * 0.2, box.h * 0.3); }, '#26323e', { lip: 0.3, shadow: 0.4 });
  if (litShare >= 0.5) {
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.32, box.w * 0.2, box.h * 0.3); }, '#ffd9a0', { lip: 0.3, shadow: 0.4 });
    P.glow((q) => { q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.32, box.w * 0.2, box.h * 0.3); });
  } else {
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.32, box.w * 0.2, box.h * 0.3); }, '#26323e', { lip: 0.3, shadow: 0.4 });
  }
  P.innerShade('#1c1610', { alpha: 0.26, blurPx: 5 });
};
function paintWwGable(P) {
  const { box } = P;
  P.gradient('#5e5448', '#423a30', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#2e2620', alpha: 0.3, size: 0.07, width: 1.0, density: 0.8 });
  P.innerShade('#1c1610', { alpha: 0.26, blurPx: 5 });
}
function paintDarkRoof(P) {   // the tar-dark shingle roof
  const { box } = P;
  P.gradient('#3e3a34', '#262420', 0.25); P.felt(0.55);
  P.marks('hatch', { color: '#16130f', alpha: 0.45, size: 0.09, angle: 0.5, width: 1.1, density: 1.1 });
  P.innerShade('#12100c', { alpha: 0.26, blurPx: 5 });
}
function paintNet(P) {   // the drying net: a thin lattice on a pale wash
  const { box } = P;
  P.gradient(P2.rgba('#c8bd9e', 0.7), P2.rgba('#a89c80', 0.7), 0.2); P.felt(0.4);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#4e4638', 0.85); q.lineWidth = 0.9 * P.px;
    for (let x = box.x0; x <= box.x1; x += box.w / 7) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
    for (let y = box.y0; y <= box.y1; y += box.h / 4) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  P.innerShade('#38302a', { alpha: 0.2, blurPx: 4 });
}
function paintBarrel(P) {   // a whale-oil barrel: warm staves, dark iron hoops
  const { box } = P;
  P.gradient('#7a5c3a', '#543e26', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3e2e1c', 0.6); q.lineWidth = 0.9 * P.px;
    for (let x = box.x0 + box.w / 5; x < box.x1; x += box.w / 5) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
    q.strokeStyle = P2.rgba('#26241e', 0.9); q.lineWidth = 1.6 * P.px;
    for (const y of [box.y0 + box.h * 0.18, box.y0 + box.h * 0.82]) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  P.innerShade('#241a0c', { alpha: 0.26, blurPx: 4 });
}
function paintPot(P) {   // the try-pot: black iron belly over a glowing fire bed
  const { box } = P;
  P.gradient('#2c2a26', '#17151a', 0.2); P.felt(0.5);
  P.layer((q) => { q.beginPath(); q.ellipse(0, box.h * 0.62, box.w * 0.42, box.h * 0.3, 0, 0, 7); q.fill(); }, '#141216', { lip: 0.3, shadow: 0.4 });
  P.layer((q) => { q.beginPath(); q.ellipse(0, box.h * 0.14, box.w * 0.3, box.h * 0.12, 0, 0, 7); q.fill(); }, '#c85a20', { lip: 0.2, shadow: 0.2 });
  P.glow((q) => { q.beginPath(); q.ellipse(0, box.h * 0.14, box.w * 0.3, box.h * 0.12, 0, 0, 7); q.fill(); });
  P.marks('dab', { color: '#e89040', alpha: 0.35, size: 0.04, density: 0.7, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.3 } });
  P.innerShade('#000000', { alpha: 0.3, blurPx: 4 });
}
function paintStone(P) {   // rough cliff granite for the lookout tower and the shore stones
  const { box } = P;
  P.gradient('#8d887a', '#66625a', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#4e4a42', alpha: 0.35, size: 0.08, width: 1.0, density: 0.9 });
  P.marks('dab', { color: '#a8a394', alpha: 0.2, size: 0.06, density: 0.5 });
  P.innerShade('#2e2c26', { alpha: 0.28, blurPx: 5 });
}
function paintFlag(P) {
  const { box } = P;
  P.gradient('#b04434', '#7c2e22', 0.2); P.felt(0.4);
  P.layer((q) => { q.beginPath(); q.arc(box.w * 0.3, box.h * 0.5, box.h * 0.22, 0, 7); q.fill(); }, '#e8dcc2', { lip: 0.3, shadow: 0.2 });
}

// =====================================================================================================================
export function buildWhalingZone(H, rect, folk, ctx) {
  const rng = P2.rng(7733);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const scene = H.scene;
  let pieces = 0;

  const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
  function blocked(x, z) {
    if (z > coastAt(x) - 1.5) return true;                        // the sea and the surf line
    if (inEllipse(x, z, -98, -62, 46, 30)) return true;           // the ice shelf
    if (inEllipse(x, z, -8, -68, 46, 26)) return true;            // the train valley
    if (inEllipse(x, z, 102, -60, 42, 29)) return true;           // the desert
    if (inEllipse(x, z, 54, -8, 34, 27)) return true;             // the port stone blob
    if (x > 41 && x < 49.5 && z > -31 && z < 9) return true;      // the canal cut
    if (inEllipse(x, z, 122, -2, 19, 21)) return true;            // the volcano cape
    if (z > 28) return true;                                      // the beach print
    return false;
  }

  // ---- 1: the village at (-118,2) — six small houses angled toward the sea ----------------------------------------------
  const cotClasses = [
    { ck: 'wwA', w: 3.2, d: 2.5, wallH: 1.8, roofH: 1.15, lit: 0.7 },
    { ck: 'wwB', w: 2.8, d: 2.2, wallH: 1.6, roofH: 1.0, lit: 0.3 },
  ];
  const houseSpots = [
    [-126, 1.2, 0.15], [-121.5, -1.8, -0.2], [-117.5, 1.0, 0.1], [-113.5, -0.5, -0.35], [-123.5, 4.2, 0.3], [-109.5, 2.2, 0.2],
  ];
  houseSpots.forEach(([hx, hz, hyaw], i) => {
    if (blocked(hx, hz)) return;
    const cc = cotClasses[i % 2];
    const node = boxShared({
      w: cc.w, d: cc.d, wallH: cc.wallH, roofH: cc.roofH, paper: H.paper, seed: seed(),
      paints: { front: wwHouse(cc.lit), gable: paintWwGable, roof: paintDarkRoof },
      print: { ...H.cardOpts(hx, hz), pxPerUnit: 24 }, cacheKey: cc.ck,
    });
    H.popup(null, null, { node, x: hx, z: hz, yaw: hyaw + (i % 3 === 0 ? PI : 0), height: cc.wallH + cc.roofH, level: true });
    H.glowing(node);
    pieces++;
  });

  // ---- the whale-bone arch: two curved jawbones leaning together over the village entrance --------------------------------
  {
    const boneM = new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: 0.9, side: THREE.DoubleSide });
    const jawGeo = new THREE.PlaneGeometry(0.45, 4.4, 1, 8);
    {
      const pos = jawGeo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) + 2.2;
        const u = Math.min(1, Math.max(0, y / 4.4));   // clamp: float error at the bottom row would make Math.pow(negative, 1.7) NaN
        pos.setX(i, pos.getX(i) * (1 - u * 0.7) + Math.pow(u, 1.7) * 1.15);
      }
      jawGeo.computeVertexNormals();
    }
    const arch = new THREE.Group();
    const jawGeoms = [];
    for (const s of [-1, 1]) {
      const jaw = new THREE.Mesh(jawGeo, boneM);
      jaw.position.set(s * 1.5, 2.2, 0);
      jaw.scale.x = s;
      jaw.rotation.z = s * 0.1;
      arch.add(jaw);
    }
    H.popup(null, null, { node: arch, x: -118.5, z: 2.6, yaw: 0.3, height: 4.6, level: true });
    pieces += 2;
  }

  // ---- two try-pot stations: black pots over glowing fires, smoke rising ----------------------------------------------------
  const POT_PTS = [[-0.9, 0], [0.9, 0], [0.9, 1.5], [-0.9, 1.5]];
  const POT_MATS = H.printed(POT_PTS, paintPot, { res: 0.8, cross: true });
  const smokes = [];
  const potSpots = [];
  for (const [px, pz, pyaw] of [[-113, 3.4, 0.2], [-115.8, 4.4, -0.4]]) {
    if (blocked(px, pz)) continue;
    potSpots.push([px, pz, pyaw]);
    smokes.push(smokePlume(H, px, 1.7, pz, { scale: 0.55, count: 2, period: 4.0, tint: '#c8c2b2' }));
    pieces++;
  }
  {
    const mesh = instancedCross(POT_PTS, POT_MATS, potSpots.length, scene);
    potSpots.forEach(([px, pz, pyaw], i) => stampInst(mesh, i, px, pz, pyaw));
    mesh.instanceMatrix.needsUpdate = true;
    // the fire bed glows at dusk: all instances share the one material, so one userData hook lights them together
    const m0 = Array.isArray(POT_MATS) ? POT_MATS[0] : POT_MATS;
    mesh.userData.setGlow = (v) => { if (m0.emissiveMap) m0.emissiveIntensity = v * 2.2; };
    H.glowing(mesh);
  }

  // ---- net drying racks: two post pairs with the lattice net strung between ---------------------------------------------------
  const NET_PTS = P2.shape.rect(2.6, 1.4);
  const NET_MATS = H.printed(NET_PTS, paintNet, { res: 0.7 });
  const postM = new THREE.MeshStandardMaterial({ color: '#54422c', roughness: 1, side: THREE.DoubleSide });
  {
    const rackDefs = [[-119.5, 5.2, 0.5], [-111.5, 4.8, -0.3]].filter(([nx, nz]) => !blocked(nx, nz));
    // the four posts merge into one mesh; each net is its own popup card
    const postParts = [];
    for (const [nx, nz, nyaw] of rackDefs) {
      for (const s of [-1, 1]) {
        const g = new THREE.PlaneGeometry(0.14, 1.9);
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(nx + Math.cos(nyaw) * s * 1.3, 0.95, nz - Math.sin(nyaw) * s * 1.3),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, nyaw, 0)),
          new THREE.Vector3(1, 1, 1));
        g.applyMatrix4(m);
        postParts.push(g);
      }
    }
    if (postParts.length) {
      const posts = new THREE.Mesh(mergeGeoms(postParts), postM);
      scene.add(posts);
    }
    for (const [nx, nz, nyaw] of rackDefs) {
      const net = makeCard(NET_PTS, { materials: NET_MATS });
      H.popup(null, null, { node: net, x: nx, z: nz, yaw: nyaw, height: 1.4, base: 0.4, level: true });
      pieces++;
    }
  }

  // ---- oil barrels scattered near the try-works: one instanced draw -----------------------------------------------------------
  const BARREL_PTS = [[-0.4, 0], [0.4, 0], [0.34, 0.95], [-0.34, 0.95]];
  const BARREL_MATS = H.printed(BARREL_PTS, paintBarrel, { res: 0.7, cross: true });
  const barrelSpots = [];
  for (const [bx, bz] of [[-112.2, 2.6], [-114.2, 5.6], [-116.8, 3.2], [-118.4, 4.6], [-111.2, 3.8]]) {
    if (blocked(bx, bz)) continue;
    barrelSpots.push([bx, bz, rng() * 2]);
    pieces++;
  }
  {
    const mesh = instancedCross(BARREL_PTS, BARREL_MATS, barrelSpots.length, scene);
    barrelSpots.forEach(([bx, bz, byaw], i) => stampInst(mesh, i, bx, bz, byaw));
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- 2: the wooden jetty reaching past the surf — the sea-ward end may cross the coastline (a pier) -------------------------
  {
    const plankM = new THREE.MeshStandardMaterial({ color: '#6a5138', roughness: 1 });
    // every plank and pile baked into ONE merged mesh: the jetty is a single draw call
    const parts = [];
    const bake = (geo, x, y, z, rx = 0) => {
      const g = geo.clone();
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)),
        new THREE.Vector3(1, 1, 1));
      g.applyMatrix4(m);
      parts.push(g);
    };
    const plankGeo = new THREE.PlaneGeometry(1.5, 0.9);
    const pileGeo = new THREE.PlaneGeometry(0.16, 1.1);
    const N = 9;
    for (let i = 0; i < N; i++) {
      bake(plankGeo, 0, 0.55, i * 0.95, -PI / 2);
      if (i % 2 === 0) for (const s of [-1, 1]) bake(pileGeo, s * 0.7, 0.28, i * 0.95);
    }
    const jetty = new THREE.Mesh(mergeGeoms(parts), plankM);
    jetty.position.set(-116, 0.05, 5.2);
    jetty.rotation.y = 0.25;
    scene.add(jetty);
    pieces++;
  }

  // ---- 3: the lookout tower at (-90,-2): a stone shaft with a platform and the flapping flag ----------------------------------
  const updaters = [];
  {
    const shaft = boxShared({
      w: 2.0, d: 1.8, wallH: 4.2, roofH: 0.9, paper: H.paper, seed: seed(),
      paints: { front: paintStone, gable: paintStone, roof: paintStone },
      print: { ...H.cardOpts(-90, -2), pxPerUnit: 26 }, cacheKey: 'wwtow',
    });
    const tower = new THREE.Group();
    tower.add(shaft);
    // the top platform and flag pole
    const capM = new THREE.MeshStandardMaterial({ color: '#5a564c', roughness: 1 });
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), capM);
    cap.rotation.x = -PI / 2; cap.position.y = 5.15;
    tower.add(cap);
    const pole = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 2.0), new THREE.MeshStandardMaterial({ color: '#3e3226', roughness: 1 }));
    pole.position.y = 6.1;
    tower.add(pole);
    const FLAG_PTS = [[0, 0], [1.0, 0.12], [1.0, 0.62], [0, 0.5]];
    const FLAG_MATS = H.printed(FLAG_PTS, paintFlag, { res: 0.8 });
    const flagPivot = new THREE.Group();
    flagPivot.position.set(0.05, 6.45, 0);
    const flag = makeCard(FLAG_PTS, { materials: FLAG_MATS });
    flagPivot.add(flag);
    tower.add(flagPivot);
    updaters.push(flap(flagPivot, { amp: 0.35, speed: 3.2, phase: 0.7 }));
    H.popup(null, null, { node: tower, x: -90, z: -2, yaw: 0.4, height: 5.6, level: true });
    pieces++;
    folk.add(-90.8, -1.2, { kind: 'whaler', yaw: 2.8 });
  }

  // ---- 5: shore stones on the cliff fringe: one instanced draw ----------------------------------------------------------------
  {
    const STONE_PTS2 = P2.shape.mound(P2.rng(55), { w: 1.1, h: 0.6, lobes: 4 });
    const STONE_MATS2 = H.printed(STONE_PTS2, paintStone, { res: 0.6, cross: true });
    const stoneSpots = [];
    let n = 0, guard = 0;
    while (n < 9 && guard++ < 400) {
      const x = -135 + rng() * 52, z = coastAt(x) - 2.2 - rng() * 2.5;
      if (x > -83) break;
      if (blocked(x, z) || z < -6) continue;
      stoneSpots.push([x, z, rng() * 2, 0.8 + rng() * 0.9]);
      n++; pieces++;
    }
    const mesh = instancedCross(STONE_PTS2, STONE_MATS2, stoneSpots.length, scene);
    stoneSpots.forEach(([sx, sz, syaw, ssc], i) => stampInst(mesh, i, sx, sz, syaw, ssc));
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- 4: whalers walking jetty-to-village and standing at the try-works -----------------------------------------------------
  folk.add(0, 0, { kind: 'whaler', path: { pts: [[-116, 5.6], [-117.5, 2.5], [-120, 3.5], [-122, 2]], speed: 1.0, pause: 1.4 } });
  folk.add(0, 0, { kind: 'whaler', path: { pts: [[-122, 2], [-118, 4.2], [-114, 3.6], [-112.8, 3.4]], speed: 0.9, pause: 1.8 } });
  folk.add(0, 0, { kind: 'whaler', path: { pts: [[-115.5, 4.6], [-116.3, 7.5], [-116.5, 10.5]], speed: 0.8, pause: 2.2 } });
  folk.add(-113.8, 4.0, { kind: 'whaler', yaw: -0.8 });
  folk.add(-118.6, 0.8, { kind: 'whaler', yaw: 1.9 });

  function update(dt, t) {
    for (const s of smokes) s.update(dt, t);
    for (const u of updaters) u(dt, t);
  }

  return {
    update,
    reset() {},
    stats: { pieces },
  };
}

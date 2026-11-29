// fill_ruins.js — WEST pack L: the ruined abbey at (-56,-31) on the cold plain beside the whaling road. Broken
// arched walls (stone prints with real arch holes), a collapsed colonnade of fallen and standing pillars, the
// tower silhouette, a herb garden grid inside the cloister garth, mossy stones, two monks walking the cloister
// and garden, crows perched on the tower, and three stone cairns marking ROADS_EXT[0]. Repeated statics are
// instanced or merged into single draw calls per the draw-call budget. Self-contained per ZONES.md.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna } from './fill_shared.js';
import { ROADS_EXT, coastAt } from './map.js';

const PI = Math.PI;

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

// ---- paints -----------------------------------------------------------------------------------------------------------
function paintRuinStone(P) {   // old abbey stone: pale ashlar gone green with moss at the base
  const { box } = P;
  P.gradient('#a8a292', '#7c7668', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#5e584c', alpha: 0.4, size: 0.08, width: 1.1, density: 1.0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3 + 1); }, P2.rgba('#5d7248', 0.5), { lip: 0.2, shadow: 0.2, rim: 0 });
  P.marks('dab', { color: '#4e6242', alpha: 0.35, size: 0.06, density: 0.7, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.55 } });
  P.marks('dab', { color: '#c8c2ae', alpha: 0.18, size: 0.05, density: 0.5, region: { x0: box.x0, x1: box.x1, y0: box.y0 + box.h * 0.5, y1: box.y1 } });
  P.innerShade('#38342c', { alpha: 0.3, blurPx: 5 });
}
function paintPillar(P) {   // a drum-built column: horizontal joints, moss at the foot
  const { box } = P;
  P.gradient('#a49e8e', '#787264', 0.15); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#565044', 0.6); q.lineWidth = 1.1 * P.px;
    for (let i = 1; i < 5; i++) {
      const y = box.y0 + box.h * (i / 5);
      q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke();
    }
  });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.25 + 1); }, P2.rgba('#5d7248', 0.45), { lip: 0.2, shadow: 0.2, rim: 0 });
  P.innerShade('#38342c', { alpha: 0.28, blurPx: 5 });
}
function paintGardenGrid(P) {   // the herb garden: dark tilled beds in a grid, rows of small green shoots
  const { box } = P;
  P.gradient('#4e3c28', '#3a2c1c', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = '#8a7a5e';
    q.fillRect(box.x0 + box.w * 0.44, box.y0, box.w * 0.12, box.h);
    q.fillRect(box.x0, box.y0 + box.h * 0.44, box.w, box.h * 0.12);
    q.strokeStyle = P2.rgba('#6b9a52', 0.9); q.lineWidth = 1.8 * P.px; q.lineCap = 'round';
    for (const bx of [0.1, 0.58]) for (const by of [0.08, 0.56]) {
      for (let r = 0; r < 3; r++) {
        const y = box.y0 + box.h * (by + 0.09 * r) + box.h * 0.02;
        q.beginPath(); q.moveTo(box.x0 + box.w * bx, y); q.lineTo(box.x0 + box.w * (bx + 0.3), y); q.stroke();
      }
    }
    q.fillStyle = '#7cb45e';
    const rnd = P2.rng(9);
    for (let i = 0; i < 40; i++) {
      const x = box.x0 + box.w * rnd(), y = box.y0 + box.h * rnd();
      const onPath = (x > box.x0 + box.w * 0.42 && x < box.x0 + box.w * 0.58) || (y > box.y0 + box.h * 0.42 && y < box.y0 + box.h * 0.58);
      if (onPath) continue;
      q.beginPath(); q.arc(x, y, 1.4 * P.px, 0, 7); q.fill();
    }
  });
  P.innerShade('#241a0c', { alpha: 0.22, blurPx: 4 });
}
function paintTower(P) {   // the ruin tower: taller darker stone, one tall arched belfry hollow, moss streaks
  const { box } = P;
  P.gradient('#9a9484', '#6e685c', 0.08); P.felt(0.5);
  P.marks('brick', { color: '#55503f', alpha: 0.4, size: 0.09, width: 1.1, density: 1.0 });
  P.layer((q) => {
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.32, box.y0 + box.h * 0.42);
    q.lineTo(box.x0 + box.w * 0.32, box.y0 + box.h * 0.68);
    q.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.78, box.x0 + box.w * 0.68, box.y0 + box.h * 0.68);
    q.lineTo(box.x0 + box.w * 0.68, box.y0 + box.h * 0.42);
    q.closePath(); q.fill();
  }, '#241f18', { lip: 0.4, shadow: 0.5 });
  P.marks('dab', { color: '#4e6242', alpha: 0.4, size: 0.06, density: 0.8, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.4 } });
  P.innerShade('#302c24', { alpha: 0.32, blurPx: 5 });
}

// =====================================================================================================================
export function buildRuinsZone(H, rect, folk, ctx) {
  const rng = P2.rng(5519);
  const scene = H.scene;
  let pieces = 0;
  const AX = -56, AZ = -31;   // the abbey centre (shifted west off the west-road hamlet at -48,-38)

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

  // ---- 1: the broken arched walls — one shared stone print with real arch holes, stamped at varied heights ---------------
  // wall footprint 5 wide x 3.2 tall; two pointed arches rising from the sill, apex up (canvas is y-up after flip)
  const WALL_PTS = P2.shape.rect(5, 3.2);
  const ARCH1 = [[-1.9, 0.4], [-0.6, 0.4], [-0.6, 1.8], [-1.25, 2.5], [-1.9, 1.8]];
  const ARCH2 = [[0.6, 0.4], [1.9, 0.4], [1.9, 1.8], [1.25, 2.5], [0.6, 1.8]];
  const WALL_MATS = H.printed(WALL_PTS, paintRuinStone, { res: 0.7, holes: [ARCH1, ARCH2] });
  // [x, z, yaw, heightScale] — some walls stand near full height, others are half-collapsed stubs
  const walls = [
    [AX - 3.5, AZ - 4.5, 0.12, 1.0],
    [AX + 4.0, AZ - 3.0, -0.5, 0.62],
    [AX - 4.6, AZ + 3.8, 1.35, 0.85],
    [AX + 3.2, AZ + 4.6, 0.55, 0.5],
  ];
  {
    const spots = walls.filter(([wx, wz]) => !blocked(wx, wz));
    // instanced at full height; the collapsed stubs scale y down per instance
    const mesh = new THREE.InstancedMesh(
      mergeGeoms([makeCard(WALL_PTS, { materials: WALL_MATS, holes: [ARCH1, ARCH2] }).geometry,
                  makeCard(WALL_PTS, { materials: WALL_MATS, holes: [ARCH1, ARCH2] }).geometry.clone().rotateY(PI / 2)]),
      (Array.isArray(WALL_MATS) ? WALL_MATS : [WALL_MATS]),
      spots.length);
  mesh.frustumCulled = false;
    scene.add(mesh);
    spots.forEach(([wx, wz, wyaw, hs], i) => {
      _v3.set(wx, 0, wz); _eu.set(0, wyaw, 0); _qt.setFromEuler(_eu); _sc.set(1, hs, 1);
      _m4.compose(_v3, _qt, _sc); mesh.setMatrixAt(i, _m4);
      pieces++;
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- the colonnade: six pillars round the garth, two fallen on their sides ----------------------------------------------
  const PILLAR_PTS = P2.shape.rect(0.62, 2.5);
  const PILLAR_MATS = H.printed(PILLAR_PTS, paintPillar, { res: 0.7, cross: true });
  {
    const standing = [
      [AX - 2.2, AZ - 1.4, 0.3], [AX + 2.2, AZ - 1.4, -0.2],
      [AX - 2.2, AZ + 1.6, 0.15], [AX + 2.2, AZ + 0.1, 0.2],
    ].filter(([px, pz]) => !blocked(px, pz));
    const fallen = [
      [AX + 2.2, AZ + 1.6, 0.4], [AX - 2.2, AZ + 0.1, -0.3],
    ].filter(([px, pz]) => !blocked(px, pz));
    const mesh = instancedCross(PILLAR_PTS, PILLAR_MATS, standing.length + fallen.length, scene);
    standing.forEach(([px, pz, pyaw], i) => {
      stampInst(mesh, i, px, pz, pyaw);
      pieces++;
    });
    // the fallen drums lie on their sides, half-sunk in the grass
    fallen.forEach(([px, pz, pyaw], k) => {
      _v3.set(px, 0.3, pz); _eu.set(-PI / 2 + 0.1, pyaw + rng() * 1.2, 0, 'YXZ'); _qt.setFromEuler(_eu); _sc.setScalar(1);
      _m4.compose(_v3, _qt, _sc); mesh.setMatrixAt(standing.length + k, _m4);
      pieces++;
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- the tower silhouette: the tallest structure, its belfry hollow read against the sky -----------------------------------
  let towerTop = null;
  {
    const TW = 1.9, TH = 5.4;
    const TOWER_PTS = P2.shape.rect(TW, TH);
    const TOWER_MATS = H.printed(TOWER_PTS, paintTower, { res: 0.7 });
    const tower = new THREE.Group();
    const front = makeCard(TOWER_PTS, { materials: TOWER_MATS });
    tower.add(front);
    for (const s of [-1, 1]) {
      const side = makeCard(TOWER_PTS, { materials: TOWER_MATS });
      side.position.set(s * TW / 2, 0, -TW / 2);
      side.rotation.y = s * PI / 2;
      tower.add(side);
    }
    // the jagged broken crown: a small tilted remnant slab
    const slabM = new THREE.MeshStandardMaterial({ color: '#7c7668', roughness: 1 });
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.7), slabM);
    slab.position.set(0.2, TH + 0.15, -0.3);
    slab.rotation.x = -1.1; slab.rotation.z = 0.2;
    tower.add(slab);
    const tx = AX + 5.2, tz = AZ - 5.2;
    H.popup(null, null, { node: tower, x: tx, z: tz, yaw: -0.35, height: TH + 0.5, level: true });
    pieces++;
    towerTop = [tx, TH * 1.0 + 0.2, tz];
  }

  // ---- 3: the herb garden grid inside the garth, with low herb tufts ---------------------------------------------------------
  {
    const GARDEN_PTS = P2.shape.rect(3.6, 2.8);
    const g = makeCard(GARDEN_PTS, {
      paint: paintGardenGrid, paper: H.paper, seed: 812,
      thickness: 0.04, edgeWidth: 0.04, pxPerUnit: 24, effects: 1,
    });
    g.rotation.x = -PI / 2;
    const grp = new THREE.Group();
    grp.add(g);
    grp.position.set(AX - 0.4, 0.04, AZ + 0.4);
    grp.rotation.y = 0.08;
    scene.add(grp);
    pieces++;
    // herb tufts: one instanced draw of little green cards rising from the beds
    const herbM = new THREE.MeshStandardMaterial({ color: '#5d8a46', roughness: 1, side: THREE.DoubleSide });
    const rnd2 = P2.rng(31);
    const tuftGeo = new THREE.PlaneGeometry(0.24, 0.34);
    tuftGeo.translate(0, 0.17, 0);
    const tufts = new THREE.InstancedMesh(tuftGeo, herbM, 7);
    tufts.frustumCulled = false;
    scene.add(tufts);
    for (let i = 0; i < 7; i++) {
      const hx = AX - 0.4 + (rnd2() - 0.5) * 3.0, hz = AZ + 0.4 + (rnd2() - 0.5) * 2.2;
      _v3.set(hx, 0, hz); _eu.set(0, rnd2() * PI, 0); _qt.setFromEuler(_eu); _sc.setScalar(1);
      _m4.compose(_v3, _qt, _sc); tufts.setMatrixAt(i, _m4);
      pieces++;
    }
    tufts.instanceMatrix.needsUpdate = true;
  }

  // ---- mossy stones scattered through the ruin: one instanced draw ------------------------------------------------------------
  const STONE_PTS = P2.shape.mound(P2.rng(66), { w: 0.9, h: 0.5, lobes: 4 });
  const STONE_MATS = H.printed(STONE_PTS, paintRuinStone, { res: 0.6, cross: true });
  {
    const stoneSpots = [];
    let n = 0, guard = 0;
    while (n < 8 && guard++ < 300) {
      const a = rng() * PI * 2, r = 2 + rng() * 8;
      const x = AX + Math.cos(a) * r, z = AZ + Math.sin(a) * r * 0.9;
      if (blocked(x, z)) continue;
      stoneSpots.push([x, z, rng() * 2, 0.7 + rng() * 0.8]);
      n++; pieces++;
    }
    // the cairn stones reuse this print: three shrinking mounds stacked at each cairn
    const cairnSpots = [[-58.5, -28.2], [-66, -26.4], [-73.5, -25.2]].filter(([cx2, cz2]) => !blocked(cx2, cz2));
    const mesh = instancedCross(STONE_PTS, STONE_MATS, stoneSpots.length + cairnSpots.length * 3, scene);
    stoneSpots.forEach(([sx, sz, syaw, ssc], i) => stampInst(mesh, i, sx, sz, syaw, ssc));
    // the cairns: three stones stacked small-on-big along ROADS_EXT[0]
    cairnSpots.forEach(([cx2, cz2], ci) => {
      for (let s = 0; s < 3; s++) {
        const idx = stoneSpots.length + ci * 3 + s;
        _v3.set(cx2, s * 0.3, cz2); _eu.set(0, s * 0.9 + ci, 0); _qt.setFromEuler(_eu); _sc.setScalar(1.15 - s * 0.32);
        _m4.compose(_v3, _qt, _sc); mesh.setMatrixAt(idx, _m4);
      }
      pieces++;
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- crows on the tower crown: the fauna kind instanced, static perched with tiny hops -------------------------------------
  const fauna = makeFauna(H);
  if (towerTop) fauna.add('crow', towerTop[0], towerTop[2], { n: 3, radius: 0.8, speed: 0.12, y: towerTop[1], seed: 21, grazeRatio: 0 });
  fauna.finish();

  // ---- 2: two monks — one pacing the cloister walk, one tending the garden ----------------------------------------------------
  folk.add(0, 0, {
    kind: 'monk',
    path: { pts: [[AX - 2.2, AZ - 2.6], [AX + 2.2, AZ - 2.6], [AX + 2.2, AZ + 3.0], [AX - 2.2, AZ + 3.0]], speed: 0.55, pause: 2.6 },
  });
  folk.add(AX - 0.9, AZ + 0.2, { kind: 'monk', yaw: 1.1 });

  function update(dt, t) {
    fauna.update(dt, t);
  }

  return {
    update,
    reset() {},
    stats: { pieces },
  };
}

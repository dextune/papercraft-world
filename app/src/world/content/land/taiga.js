import { setSweptBounds, originRadius } from '../../../shared/rendering/render-visibility.js';
import { positionBounds } from '../../../shared/rendering/motion-bounds.js';
// fill_taiga.js — WEST pack B + A-서: the cold western taiga plain and the mountain west slope. A conifer forest
// thickening toward the ice-shelf edge with a working logging camp (log piles, roofless saw shed, lumberjacks,
// a sled and puller on a short loop, stumps), a wandering reindeer herd, two lavvu huts with a smoke wisp —
// and above, the printed mountain spine's west end: a foothill pine belt, drifting cloud cards over the peaks
// and a small A-frame shelter hut at (-90,-74). Self-contained per ZONES.md; shares prints one-class-per-object.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna } from '../../../assets/fauna/fauna.js';
import { smokePlume } from '../../../shared/animation/paper-effects.js';
import { coastAt } from '../../map.js';

const PI = Math.PI;

// ---- prints --------------------------------------------------------------------------------------------------------
function paintConifer(P) {   // the dark fir: a deep green scalloped silhouette over a short trunk
  const { box } = P;
  P.gradient('#3a5a34', '#20361c', 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.44, box.y0 - 1, box.w * 0.12, box.h * 0.16); }, '#3e2e1e', { lip: 0.2, shadow: 0.3, rim: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5a7a44', 0.6); q.lineWidth = 1.2 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const y = box.y0 + box.h * (0.22 + i * 0.13), w = box.w * (0.42 - i * 0.05);
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.5 - w, y); q.quadraticCurveTo(box.x0 + box.w * 0.5, y - box.h * 0.04, box.x0 + box.w * 0.5 + w, y); q.stroke();
    }
  });
  P.marks('dab', { color: '#16240f', alpha: 0.4, size: 0.06, density: 1.0 });
  P.marks('dab', { color: '#6b8a52', alpha: 0.22, size: 0.05, density: 0.5, region: { x0: box.x0 + box.w * 0.3, x1: box.x1, y0: box.y0 + box.h * 0.3, y1: box.y1 } });
  P.innerShade('#101c0a', { alpha: 0.3, blurPx: 5 });
}
function paintLogs(P) {   // a stack of freshly cut trunks: warm bark rows with pale end grain on the front face
  const { box } = P;
  P.gradient('#8a6a44', '#5e452c', 0.2); P.felt(0.55);
  P.marks('hatch', { color: '#46321c', alpha: 0.4, size: 0.08, angle: 0.15, width: 1.0, density: 1.0 });
  P.draw((q) => {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) {
      const x = box.x0 + box.w * (0.12 + 0.2 * (i + row * 0.5)), y = box.y0 + box.h * (0.22 + row * 0.28);
      q.fillStyle = '#d8b888';
      q.beginPath(); q.arc(x, y, box.w * 0.072, 0, 7); q.fill();
      q.strokeStyle = '#543e26'; q.lineWidth = 1.0 * P.px; q.stroke();
      q.beginPath(); q.arc(x, y, box.w * 0.032, 0, 7); q.stroke();
    }
  });
  P.innerShade('#241a0c', { alpha: 0.26, blurPx: 5 });
}
function paintLavvu(P) {   // the lavvu tent: dark hides over poles, a pale seam up the middle
  const { box } = P;
  P.gradient('#6e5a42', '#453626', 0.15); P.felt(0.55);
  P.marks('hatch', { color: '#2e2416', alpha: 0.35, size: 0.09, angle: 0.9, width: 1.0, density: 0.9 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#2a2014', 0.7); q.lineWidth = 1.4 * P.px;
    for (const s of [-1, 1]) {   // the sloped poles, three each side
      for (let i = 0; i < 3; i++) {
        q.beginPath();
        q.moveTo(box.x0 + box.w * 0.5 + s * box.w * 0.05, box.y0 + box.h * 0.02);
        q.lineTo(box.x0 + box.w * (0.5 + s * (0.12 + i * 0.14)), box.y1);
        q.stroke();
      }
    }
    q.strokeStyle = P2.rgba('#d8c8a8', 0.4); q.lineWidth = 1.0 * P.px;
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0); q.lineTo(box.x0 + box.w * 0.5, box.y1); q.stroke();
    // the dark door slit
    q.fillStyle = '#1e160c';
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.42, box.y1); q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.55); q.lineTo(box.x0 + box.w * 0.58, box.y1); q.closePath(); q.fill();
  });
  P.innerShade('#181008', { alpha: 0.3, blurPx: 5 });
}

const FIR_PTS = [[-1.0, 0], [1.0, 0], [0.55, 1.2], [0.75, 1.2], [0.38, 2.3], [0.52, 2.3], [0.2, 3.2], [0, 4.3], [-0.2, 3.2], [-0.52, 2.3], [-0.38, 2.3], [-0.75, 1.2], [-0.55, 1.2]];

// =====================================================================================================================
export function buildTaigaZone(H, rect, folk, ctx) {
  const rng = P2.rng(4271);
  const scene = H.scene;
  let pieces = 0;

  // ---- exclusion tests: every placement passes blocked() first -------------------------------------------------------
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
  // the logging camp clearing — no trees inside
  const inCamp = (x, z) => Math.hypot(x - -105, z - -24) < 7;
  const inLavvu = (x, z) => Math.min(Math.hypot(x - -92, z - -14.5), Math.hypot(x - -88, z - -16.5)) < 3;

  // ---- the shared conifer print: one class, instanced as cross-planes (one draw call for every fir in the west) -----
  // mergeGeomsLocal extended: concatenates indexed geometries (groups by material index preserved for extruded cards)
  function mergeGeoms(list) {
    const byMat = new Map();   // matIndex -> { pos,norm,uv,idx counts }
    const items = [];
    for (const g of list) {
      const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
      const groups = g.groups.length ? g.groups : [{ start: 0, count: ix ? ix.count : p.count, materialIndex: 0 }];
      const part = { pos: [], norm: [], uv: [], idx: [], groups: [] };
      for (let i = 0; i < p.count; i++) {
        part.pos.push(p.getX(i), p.getY(i), p.getZ(i));
        part.norm.push(n ? n.getX(i) : 0, n ? n.getY(i) : 0, n ? n.getZ(i) : 1);
        // extruded card geometries carry no uv attribute: the print maps shape coordinates, so positions ARE the uvs
        part.uv.push(u ? u.getX(i) : p.getX(i), u ? u.getY(i) : p.getY(i));
      }
      for (const grp of groups) for (let i = grp.start; i < grp.start + grp.count; i++) part.groups.push([grp.materialIndex, ix ? ix.getX(i) : i]);
      items.push(part);
    }
    const pos = [], norm = [], uv = [], out = [];
    let vOff = 0;
    const geo = new THREE.BufferGeometry();
    // gather per material index in order 2,0,1 or whatever appears
    const order = [];
    for (const part of items) for (const [mi] of part.groups) if (!order.includes(mi)) order.push(mi);
    const idx = [];
    for (const mi of order) {
      let start = idx.length;
      for (const part of items) {
        if (!part._written) {
          for (let i = 0; i < part.pos.length; i++) pos.push(part.pos[i]);
          for (let i = 0; i < part.norm.length; i++) norm.push(part.norm[i]);
          for (let i = 0; i < part.uv.length; i++) uv.push(part.uv[i]);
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
  // an instanced cross: geometry of one card + its 90-degree twin, instanced everywhere
  function instancedCross(pts, mats, count) {
    const one = makeCard(pts, { materials: mats });
    const g1 = one.geometry.clone();
    const g2 = one.geometry.clone(); g2.rotateY(PI / 2);
    const geo = mergeGeoms([g1, g2]);
    const mesh = new THREE.InstancedMesh(geo, one.material, count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const FIR_MATS = H.printed(FIR_PTS, paintConifer, { res: 0.7, cross: true });
  const firs = [];   // { x, z, sc, phase } — written into the instanced mesh in update
  const firAt = (x, z, sc) => { firs.push({ x, z, sc, yaw: rng() * PI, phase: rng() * 20 }); pieces++; };

  // ---- B1: the taiga forest — dense against the ice edge, thinning south ----------------------------------------------
  const treeSpots = [];
  let guard = 0;
  while (treeSpots.length < 88 && guard++ < 2600) {
    const x = -135 + rng() * 60, z = -37 + rng() * 31;    // x -135..-75, z -37..-6
    if (blocked(x, z) || inCamp(x, z) || inLavvu(x, z)) continue;
    // density falls toward the south: keep 95% near the ice, only ~12% at the southern edge
    const southK = (z + 37) / 31;                          // 0 at the ice, 1 at the south rim
    if (rng() > 0.95 - southK * 0.83) continue;
    if (treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 1.9)) continue;
    treeSpots.push([x, z]);
  }
  for (const [x, z] of treeSpots) firAt(x, z, 0.9 + rng() * 0.55, 6);

  // ---- A-서1: the foothill pine belt on the printed mountains x -140..-40 z -82..-70 ---------------------------------
  // The spec plants these ON the mountain print; the ice-shelf exclusion is honoured above z -70 where the arctic
  // zone's own pieces live — the pine belt keeps to the high foothill fringe z -82..-70.
  let pines = 0;
  guard = 0;
  while (pines < 70 && guard++ < 2000) {
    const x = -140 + rng() * 100, z = -82 + rng() * 12;
    if (inEllipse(x, z, -8, -68, 46, 26)) continue;                        // the train valley, always
    if (z > -70 && inEllipse(x, z, -98, -62, 46, 30)) continue;            // the ice shelf's own piece field
    if (Math.hypot(x - -90, z - -74) < 2.5) continue;                      // the shelter hut spot
    pines++; pieces++;
    firAt(x, z, 0.55 + rng() * 0.4, 4);
  }

  // ---- B2: the logging camp at (-105,-24) -------------------------------------------------------------------------------
  // log piles: five stacks of the shared log-end print
  const LOG_PTS = P2.shape.mound(P2.rng(77), { w: 2.0, h: 1.0, lobes: 4 });
  const LOG_MATS = H.printed(LOG_PTS, paintLogs, { res: 0.7, cross: true });
  const logs = [];   // { x, z, yaw } — instanced after the list is complete
  for (const [lx, lz, lyaw] of [[-109, -27, 0.4], [-107.5, -21.5, -0.3], [-102, -28, 1.2], [-110, -23, 0.9], [-103.5, -22.5, -0.6], [-106, -26.5, 0.1]]) {
    logs.push({ x: lx, z: lz, yaw: lyaw });
    pieces++;
  }
  // the roofed saw shed: four posts under a small gabled roof, no walls — plain paper cards in one hinged group
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#6a5136', roughness: 1 });
    const roofM = new THREE.MeshStandardMaterial({ color: '#4c3a26', roughness: 1, side: THREE.DoubleSide });
    const shed = new THREE.Group();
    for (const [px, pz] of [[-1.1, -0.8], [1.1, -0.8], [-1.1, 0.8], [1.1, 0.8]]) {
      const post = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.1), wood);
      post.position.set(px, 1.05, pz);
      shed.add(post);
    }
    for (const s of [-1, 1]) {
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), roofM);
      roof.position.set(0, 2.35, s * 0.35); roof.rotation.x = s > 0 ? 2.7 : -0.44 + PI;
      shed.add(roof);
    }
    // the long saw table
    const table = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.1), wood);
    table.position.set(0, 0.75, 0); table.rotation.x = -PI / 2;
    shed.add(table);
    H.popup(null, null, { node: shed, x: -104, z: -25, yaw: 0.5, height: 2.8, level: true });
    pieces++;
  }
  // stumps: small flat tan discs scattered around the clearing
  const stumpM = new THREE.MeshStandardMaterial({ color: '#c8a878', roughness: 1 });
  const stumpG = new THREE.CircleGeometry(0.28, 8);
  const stumps = [];
  {
    let n = 0;
    while (n < 13 && guard++ < 3000) {
      const a = rng() * PI * 2, r = 3 + rng() * 9;
      const x = -105 + Math.cos(a) * r, z = -24 + Math.sin(a) * r * 0.8;
      if (blocked(x, z) || Math.hypot(x - -105, z - -24) < 1.6) continue;
      stumps.push({ x, z, sc: 0.7 + rng() * 0.7 });
      n++; pieces++;
    }
  }
  // two lumberjacks by the piles, axe in hand (herder cut, standing and swaying)
  folk.add(-107.8, -25.6, { kind: 'herder', yaw: 1.2 });
  folk.add(-103.2, -23.4, { kind: 'herder', yaw: -0.6 });
  // the sled and its puller on a short out-and-back loop — the sled mirrors the folk walker logic exactly so the two
  // stay locked together (same pts/speed/pause/phase-driven start)
  const sledPath = [[-109, -27.5], [-98, -20]];
  const SLED = { seg: 0, u: 0.31, dir: 1, wait: 0, speed: 0.7, pause: 1.0 };
  folk.add(sledPath[0][0], sledPath[0][1], { kind: 'herder', path: { pts: sledPath, speed: 0.7, pause: 1.0 } });
  const sled = (() => {
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 1, side: THREE.DoubleSide });
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.9), wood);
    bed.rotation.x = -PI / 2; bed.position.y = 0.28;
    g.add(bed);
    for (const s of [-1, 1]) {
      const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.2), wood);
      runner.position.set(0, 0.12, s * 0.38);
      g.add(runner);
    }
    // lashed logs on the bed
    const load = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshStandardMaterial({ color: '#9a7448', roughness: 1 }));
    load.position.y = 0.62; load.rotation.x = -0.1;
    g.add(load);
    scene.add(g);
    return g;
  })();
  pieces++;
  const sledPos = (u, seg, dir) => {
    const pts = sledPath;
    const a = pts[seg], b = pts[(seg + dir + pts.length) % pts.length];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[0] - a[0], b[1] - a[1])];
  };
  // trail the sled half a length behind the puller: offset back along the path
  const sledState = { seg: 0, u: Math.max(0, 0.31 - 0.5 / 12.5), dir: 1, wait: 0 };

  // ---- B3: the reindeer herd, grazing the grass strip z -30..-12 -------------------------------------------------------
  const fauna = makeFauna(H);
  fauna.add('reindeer', -103, -21, { n: 9, radius: 13, speed: 0.5, seed: 5, grazeRatio: 0.32 });
  fauna.finish();

  // ---- B4: the winter camp — two lavvus with a thin smoke wisp -----------------------------------------------------------
  const LAVVU_PTS = [[-1.15, 0], [1.15, 0], [0, 2.3]];
  const LAVVU_MATS = H.printed(LAVVU_PTS, paintLavvu, { res: 0.7, cross: true });
  const smokes = [];
  const lavvus = [[-92, -14.5, 0.4, 1.0], [-88, -16.5, -0.8, 1.0], [-90, -74, 0.3, 1.25]];   // two winter huts + the mountain shelter, one instanced draw
  smokes.push(smokePlume(H, -92, 2.4, -14.5, { scale: 0.5, count: 2, period: 4.2, tint: '#d8d2c4' }));
  folk.add(-90.2, -15.4, { kind: 'herder', yaw: 2.4 });

  // ---- A-서2: cloud wisps drifting high above the peaks — soft alpha blobs (the print pipeline bleeds opaque
  // paper colour, so clouds paint their own alpha canvas instead of using H.printed) --------------------------------
  const clouds = [];
  {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 68;
    const g2 = cv.getContext('2d');
    for (const [bx, by, br, a] of [[128, 38, 95, 0.85], [70, 34, 55, 0.7], [185, 36, 60, 0.7]]) {
      const gr = g2.createRadialGradient(bx, by, br * 0.15, bx, by, br);
      gr.addColorStop(0, `rgba(248,246,240,${a})`);
      gr.addColorStop(0.7, `rgba(240,238,230,${a * 0.55})`);
      gr.addColorStop(1, 'rgba(240,238,230,0)');
      g2.fillStyle = gr;
      g2.fillRect(0, 0, 256, 68);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const node = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 2.0), mat);
      node.scale.setScalar(1.3 + rng() * 0.8);
      const cx = -125 + i * 22 + rng() * 8, cz = -84 + rng() * 10, cy = 9 + rng() * 5;
      node.position.set(cx, cy, cz);
      node.rotation.y = 0.2;
      scene.add(node);
      clouds.push({ node, x0: cx, y: cy, z: cz, speed: 0.4 + rng() * 0.3, phase: rng() * 20 });
      pieces++;
    }
  }


  // ---- instanced statics: every fir, log pile, lavvu and stump baked into one draw call per material ---------------------
  const firMesh = instancedCross(FIR_PTS, FIR_MATS, firs.length);
  firMesh.castShadow = true;   // the trees are the forest silhouette: they keep their shadows
  const firBounds=positionBounds(firs);
  setSweptBounds(firMesh,firBounds.min,firBounds.max,originRadius(firMesh.geometry)*Math.max(0,...firs.map(f=>Math.abs(f.sc))));
  firMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const firStats=H.firRenderStats={instances:firs.length,writes:0};
  const logMesh = instancedCross(LOG_PTS, LOG_MATS, logs.length);
  const lavvuMesh = instancedCross(LAVVU_PTS, LAVVU_MATS, lavvus.length);
  const stumpMesh = new THREE.InstancedMesh(stumpG, stumpM, stumps.length);
  stumpMesh.frustumCulled = false;
  scene.add(stumpMesh);
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function writeInstances(t) {
    firs.forEach((f, i) => {
      const sway = Math.sin(t * 0.9 + f.phase) * 0.02;
      _p.set(f.x, 0, f.z); _e.set(0, f.yaw, sway); _q.setFromEuler(_e); _s.setScalar(f.sc);
      _m.compose(_p, _q, _s); firMesh.setMatrixAt(i, _m);
    });
    firMesh.instanceMatrix.needsUpdate = true;
  }
  {
    logs.forEach((l, i) => {
      _p.set(l.x, 0, l.z); _e.set(0, l.yaw, 0); _q.setFromEuler(_e); _s.setScalar(1);
      _m.compose(_p, _q, _s); logMesh.setMatrixAt(i, _m);
    });
    logMesh.instanceMatrix.needsUpdate = true;
    lavvus.forEach(([lx, lz, lyaw, lsc], i) => {
      _p.set(lx, 0, lz); _e.set(0, lyaw, 0); _q.setFromEuler(_e); _s.setScalar(lsc);
      _m.compose(_p, _q, _s); lavvuMesh.setMatrixAt(i, _m);
    });
    lavvuMesh.instanceMatrix.needsUpdate = true;
    stumps.forEach((st, i) => {
      _p.set(st.x, 0.05, st.z); _e.set(-PI / 2, 0, 0); _q.setFromEuler(_e); _s.setScalar(st.sc);
      _m.compose(_p, _q, _s); stumpMesh.setMatrixAt(i, _m);
    });
    stumpMesh.instanceMatrix.needsUpdate = true;
    for(const mesh of [logMesh,lavvuMesh,stumpMesh]){mesh.computeBoundingSphere();mesh.frustumCulled=true;}
  }

  let firClock=0;
  H.onRender((_t,_lights,_shadow,visibility)=>{
    firStats.writes=0;if(visibility.intersects(firMesh)){writeInstances(firClock);firStats.writes=firs.length;}
  });
  H.onRestart(()=>{firClock=0;});
  function update(dt, t) {
    firClock=t;
    fauna.update(dt, t);
    for (const s of smokes) s.update(dt, t);
    // the sled walk — same ping-pong stepper as folk, phase-locked to its puller
    const p = sledState;
    if (p.wait > 0) p.wait -= dt;
    else {
      const a = sledPath[p.seg], b = sledPath[(p.seg + p.dir + sledPath.length) % sledPath.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      p.u += (SLED.speed * dt) / len;
      if (p.u >= 1) {
        p.u = 0; p.seg = (p.seg + p.dir + sledPath.length) % sledPath.length;
        if (p.seg === 0 || p.seg === sledPath.length - 1) p.dir *= -1;
        p.wait = SLED.pause;
      }
    }
    const [sx, sz, syaw] = sledPos(p.u, p.seg, p.dir);
    sled.position.set(sx - Math.sin(syaw) * 0.9, 0, sz - Math.cos(syaw) * 0.9);
    sled.rotation.y = syaw;
    // the clouds slide very slowly east along the ridge, looping across the west half
    for (const c of clouds) {
      c.node.position.x = -140 + ((c.x0 + 140 + t * c.speed) % 100);
      c.node.position.y = c.y + Math.sin(t * 0.2 + c.phase) * 0.3;
    }
  }

  return {
    update,
    reset() {},
    stats: { pieces, taigaTrees: treeSpots.length, mountainPines: pines },
  };
}

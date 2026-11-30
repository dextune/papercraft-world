// fill5_meadow.js — meadow texture: wind-swept grass tufts, wildflower dots, and drifting butterflies
// over the plains. The flat green stops reading as a bare print.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { ROADS, ROADS_EXT } from '../../map.js';
import { landBlocked } from '../../terrain.js';
import { installInstanceWind } from '../../../shared/rendering/instance-wind.js';

const PI = Math.PI, TAU = PI * 2;

function paintGrassTuft(P) {
  const { box } = P, cx = box.x0 + box.w * 0.5;
  P.gradient(P2.mix('#7fa35c', '#5d8a4a', 0.3), '#4c7340', 0.4); P.felt(0.5);
  P.marks('dab', { color: '#3d5c33', alpha: 0.3, size: 0.04, density: 0.8 });
}

function paintFlower(P) {
  const { box } = P;
  P.gradient('#f0e6ce', '#e8d9b8', 0.4); P.felt(0.4);
  P.layer((q) => {
    q.beginPath();
    const cx = box.x0 + box.w / 2, cy = box.y0 + box.h / 2, r = box.w * 0.32;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - PI / 2;
      q.ellipse(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.42, r * 0.42, 0, 0, TAU);
    }
    q.fill();
  }, '#f3e7f0', { lip: 0.5, shadow: 0.4 });
  P.layer((q) => { q.beginPath(); q.arc(box.x0 + box.w / 2, box.y0 + box.h / 2, box.w * 0.14, 0, TAU); q.fill(); }, '#e8b25a', { lip: 0.5, shadow: 0.4 });
}

// distance to nearest road polyline
function roadDist(x, z) {
  let best = 1e9;
  for (const line of [...ROADS, ...ROADS_EXT]) {
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
    }
  }
  return best;
}

export function buildMeadowZone(H, rect, folk, ctx) {
  const scene = H.scene;
  const rng = P2.rng(1234);
  let pieces = 0;

  // ---- grass tufts scattered over the plains (instanced cross cards, swaying with the wind)
  const tufts = [];
  let tries = 0;
  while (tufts.length < 850 && tries++ < 7000) {
    const x = -120 + rng() * 235;
    const z = -85 + rng() * 105;
    if (landBlocked(x, z)) continue;
    if (roadDist(x, z) < 2.2) continue;
    if (x > 36 && x < 56 && z > -30 && z < 12) continue;        // the port town block
    if (Math.hypot(x + 2, z + 12) < 9) continue;                 // market plaza
    if (Math.hypot(x + 98, z + 2) < 9) continue;                 // whaling village
    tufts.push({ x, z, yaw: rng() * TAU, ph: rng() * TAU, sc: 0.6 + rng() * 0.9 });
  }

  // blade-fan silhouette: the cut shape itself is the grass (zigzag fan of blades)
  const bladeFan = (n, w, h) => {
    const pts = [[-w / 2, 0]];
    const bw = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + i * bw;
      const lean = ((i - (n - 1) / 2) / ((n - 1) / 2)) * 0.24;
      const hh = h * (0.68 + 0.32 * Math.abs(Math.sin(i * 2.3 + 0.7)));
      pts.push([x0 + bw * 0.12, hh * 0.38]);
      pts.push([x0 + bw * 0.5 + lean, hh]);
      pts.push([x0 + bw * 0.92, hh * 0.26]);
      pts.push([x0 + bw, 0.02]);
    }
    pts.push([w / 2, 0]);
    return pts;
  };
  const TUFT_PTS = bladeFan(5, 0.55, 0.72);
  const tuftPrint = H.printed(TUFT_PTS, paintGrassTuft, { res: 1, cross: true });
  const tuftMat = Array.isArray(tuftPrint) ? tuftPrint[0] : tuftPrint;
  tuftMat.side = THREE.DoubleSide;
  const windTime = installInstanceWind(tuftMat);
  const tuftGeo = new THREE.ShapeGeometry(new THREE.Shape(TUFT_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  {
    const pos = tuftGeo.getAttribute('position'), uv = tuftGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  // cross: two perpendicular planes baked into one geometry
  const tuftCross = (() => {
    const g2 = tuftGeo.clone(); g2.rotateY(PI / 2);
    const merged = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const a = tuftGeo.getAttribute(name), b = g2.getAttribute(name);
      const out = new Float32Array((a.count + b.count) * a.itemSize);
      out.set(a.array, 0); out.set(b.array, a.count * a.itemSize);
      merged.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
    }
    const ia = tuftGeo.index.array, ib = g2.index.array;
    const idx = new Uint16Array(ia.length + ib.length);
    idx.set(ia, 0);
    for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + tuftGeo.getAttribute('position').count;
    merged.setIndex(new THREE.BufferAttribute(idx, 1));
    return merged;
  })();
  const tuftMesh = new THREE.InstancedMesh(tuftCross, tuftMat, tufts.length);
  tuftMesh.frustumCulled = false; tuftMesh.castShadow = false;
  scene.add(tuftMesh);
  pieces += tufts.length;

  // ---- wildflower dots (static, tiny)
  const flowers = [];
  tries = 0;
  while (flowers.length < 330 && tries++ < 4000) {
    const x = -110 + rng() * 215;
    const z = -80 + rng() * 95;
    if (landBlocked(x, z)) continue;
    if (roadDist(x, z) < 1.6) continue;
    if (x > 36 && x < 56 && z > -30 && z < 12) continue;
    flowers.push({ x, z, yaw: rng() * TAU, sc: 0.5 + rng() * 0.6 });
  }
  const FL_PTS = [[-0.16, 0], [0.16, 0], [0.13, 0.34], [-0.13, 0.34]];
  const flPrint = H.printed(FL_PTS, paintFlower, { res: 1 });
  const flMat = Array.isArray(flPrint) ? flPrint[0] : flPrint;
  flMat.side = THREE.DoubleSide;
  const flGeo = new THREE.ShapeGeometry(new THREE.Shape(FL_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  {
    const pos = flGeo.getAttribute('position'), uv = flGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  const flMesh = new THREE.InstancedMesh(flGeo, flMat, flowers.length);
  flMesh.frustumCulled = false; flMesh.castShadow = false;
  scene.add(flMesh);
  pieces += flowers.length;

  // ---- butterflies: tiny two-wing cards flapping along slow loops over the meadow
  const WING = [[0, 0], [0.34, 0.05], [0.4, 0.28], [0.14, 0.34], [0, 0.2]];
  const wingPrint = H.printed(WING, (P) => {
    P.gradient('#e8a04a', '#c85a2e', 0.4); P.felt(0.4);
    P.marks('dab', { color: '#7a3c22', alpha: 0.4, size: 0.06, density: 1.5 });
  }, { res: 1 });
  const wingMat = Array.isArray(wingPrint) ? wingPrint[0] : wingPrint;
  wingMat.side = THREE.DoubleSide;
  const wingGeo = new THREE.ShapeGeometry(new THREE.Shape(WING.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  {
    const pos = wingGeo.getAttribute('position'), uv = wingGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  const butterflies = [];
  const spots = [[-30, -18], [8, 4], [-58, 10], [22, -28], [-88, 26], [-6, -44]];
  for (let i = 0; i < spots.length; i++) {
    const g = new THREE.Group();
    const wl = new THREE.Mesh(wingGeo, wingMat), wr = new THREE.Mesh(wingGeo, wingMat);
    wl.castShadow = wr.castShadow = false;
    wl.position.x = 0; wr.scale.x = -1; wr.position.x = 0;
    wl.rotation.x = wr.rotation.x = -PI / 2.6;
    g.add(wl, wr);
    scene.add(g);
    butterflies.push({ g, wl, wr, cx: spots[i][0], cz: spots[i][1], r: 5 + rng() * 5, ph: rng() * TAU, spd: 0.25 + rng() * 0.2, h: 1.2 + rng() * 1.2 });
  }
  pieces += butterflies.length * 2;

  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();

  // World generation may reserve land after this zone is built. Finalize once,
  // compact the actual draw count, and bake all non-animated instance transforms.
  let finalized=false,meadowStats=null;
  function finalize(){
    if(finalized)return meadowStats;
    finalized=true;
    const activeTufts=tufts.filter(t=>!ctx.livingOccupancy?.(t.x,t.z));
    const activeFlowers=flowers.filter(f=>!ctx.livingOccupancy?.(f.x,f.z));
    const phases=new Float32Array(tufts.length);
    for(let i=0;i<activeTufts.length;i++){
      const t=activeTufts[i];
      _p.set(t.x,.02,t.z);_e.set(0,t.yaw,0);_q.setFromEuler(_e);_s.setScalar(t.sc);
      _m.compose(_p,_q,_s);tuftMesh.setMatrixAt(i,_m);
      phases[i]=t.x*.09+t.z*.05+t.ph;
    }
    tuftCross.setAttribute('aWindPhase',new THREE.InstancedBufferAttribute(phases,1));
    tuftMesh.count=activeTufts.length;tuftMesh.instanceMatrix.needsUpdate=true;
    tuftMesh.computeBoundingSphere();tuftMesh.boundingSphere.radius+=.4;tuftMesh.frustumCulled=true;
    for(let i=0;i<activeFlowers.length;i++){
      const f=activeFlowers[i];
      _p.set(f.x,.02,f.z);_e.set(0,f.yaw,0);_q.setFromEuler(_e);_s.setScalar(f.sc);
      _m.compose(_p,_q,_s);flMesh.setMatrixAt(i,_m);
    }
    flMesh.count=activeFlowers.length;flMesh.instanceMatrix.needsUpdate=true;
    flMesh.computeBoundingSphere();flMesh.frustumCulled=true;
    return meadowStats={tuftsBefore:tufts.length,tuftsDrawn:activeTufts.length,flowersBefore:flowers.length,flowersDrawn:activeFlowers.length,perFrameMatrixWrites:0};
  }
  function update(dt,t){
    if(!finalized)finalize();
    windTime.value=t;
    for (const b of butterflies) {
      const a = t * b.spd + b.ph;
      b.g.position.set(b.cx + Math.cos(a) * b.r, b.h + Math.sin(t * 1.7 + b.ph) * 0.35, b.cz + Math.sin(a) * b.r * 0.8);
      b.g.rotation.y = -a + PI / 2;
      const flap = Math.sin(t * 11 + b.ph) * 0.85;
      b.wl.rotation.z = flap * 0.7;
      b.wr.rotation.z = -flap * 0.7;
    }
  }

  return { update, pieces, finalize };
}

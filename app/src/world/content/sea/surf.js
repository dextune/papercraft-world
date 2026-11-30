// fill5_surf.js — living water: rolling surf lines that slide up every beach, whitecap flecks scattered
// over the open sea, and long faint swell lines so the water never reads as flat print.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { setSweptBounds, originRadius } from '../../../shared/rendering/render-visibility.js';
import { chunkByPosition, positionBounds } from '../../../shared/rendering/motion-bounds.js';
import { coastAt } from '../../map.js';

const PI = Math.PI, TAU = PI * 2;

function paintFoamStrip(P) {
  const { box } = P;
  P.gradient('#f6f1e2', P2.mix('#efe8d6', '#5d909c', 0.3), 0.25); P.felt(0.5);
  // scalloped breaking edge along the top + thread lines trailing behind
  P.draw((q) => {
    q.strokeStyle = P2.rgba(P2.shade('#efe8d6', 0.12), 0.8); q.lineWidth = 1.6 * P.px; q.lineCap = 'round';
    q.beginPath();
    const n = 7;
    for (let i = 0; i <= n * 2; i++) {
      const x = box.x0 + (box.w * i) / (n * 2), y = box.y0 + box.h * (0.22 + (i % 2 ? 0.1 : 0));
      i ? q.lineTo(x, y) : q.moveTo(x, y);
    }
    q.stroke();
    q.strokeStyle = P2.rgba('#5d909c', 0.4); q.lineWidth = 0.9 * P.px;
    for (let i = 0; i < 3; i++) {
      const y = box.y0 + box.h * (0.5 + i * 0.18);
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.06, y);
      q.quadraticCurveTo(box.x0 + box.w * 0.5, y + box.h * 0.08, box.x1 - box.w * 0.06, y); q.stroke();
    }
  });
  P.marks('dab', { color: P2.mix('#efe8d6', '#5d909c', 0.3), alpha: 0.3, size: 0.05, density: 0.9 });
}

function paintCapFleck(P) {
  const { box } = P;
  P.gradient('#f2ecdc', P2.mix('#efe8d6', '#5d909c', 0.55), 0.4); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5d909c', 0.45); q.lineWidth = 0.8 * P.px; q.lineCap = 'round';
    q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.55, box.w * 0.28, 0.4, 4.5); q.stroke();
  });
}

function paintSwellLine(P) {
  const { box } = P;
  P.gradient(P2.mix('#efe8d6', '#5d909c', 0.6), P2.mix('#efe8d6', '#5d909c', 0.75), 0.5); P.felt(0.4);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#dfe8e0', 0.55); q.lineWidth = 1.1 * P.px; q.lineCap = 'round';
    q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.5);
    for (let i = 1; i <= 8; i++) {
      q.quadraticCurveTo(box.x0 + box.w * (i - 0.5) / 8, box.y0 + box.h * (i % 2 ? 0.28 : 0.72), box.x0 + box.w * i / 8, box.y0 + box.h * 0.5);
    }
    q.stroke();
  });
}

export function buildSurfZone(H, rect, folk, ctx) {
  const scene = H.scene;
  const rng = P2.rng(777);
  let pieces = 0;

  const stats=H.surfRenderStats={instances:0,writes:0,chunks:0,activeChunks:0};
  const makeChunks=(name,geo,mat,items,y,extent)=>{
    const chunks=[];
    for(const [key,group] of chunkByPosition(items)){
      const mesh=new THREE.InstancedMesh(geo,mat,group.length);
      mesh.name=name+':'+key;mesh.castShadow=false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const {min,max}=positionBounds(group,y);
      setSweptBounds(mesh,min,max,extent);
      scene.add(mesh);chunks.push({mesh,items:group});
      stats.chunks++;stats.instances+=group.length;
    }
    return chunks;
  };
  // ---- coast rows: surf strips hugging the shoreline (skip the canal mouth and the inlet interior)
  const rows = [];
  for (let x = -138; x < 138; x += 4.6) {
    if (x > 38 && x < 52) continue;                    // the canal/port entrance — busy enough
    const cz = coastAt(x);
    if (cz == null || !isFinite(cz)) continue;
    const cz2 = coastAt(x + 2);
    const tang = Math.atan2(cz2 - cz, 2);
    // two staggered rows: outer breaks first, inner follows
    if (rng() > 0.32) rows.push({ x, z: cz + 4.2, tang, row: 0, ph: rng(), sc: 0.75 + rng() * 0.55 });
    if (rng() > 0.32) rows.push({ x: x + 2.3, z: cz + 1.7, tang, row: 1, ph: rng(), sc: 0.7 + rng() * 0.5 });
  }

  // scalloped breaking-foam silhouette: a crested wave-top arc, wide and shallow
  // smooth scalloped breaking foam: cosine crest bumps along the top, a shallow foam skirt below
  const scallop = (w, h, n = 26, bumps = 3) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = -w / 2 + w * u;
      const bump = Math.pow(Math.abs(Math.sin(u * Math.PI * bumps)), 1.6);
      const mid = 0.8 + 0.2 * Math.sin(u * Math.PI);       // taller in the middle
      pts.push([x, h * (0.45 + 0.55 * bump) * mid]);
    }
    for (let i = n; i >= 0; i--) {
      const u = i / n;
      const x = -w / 2 + w * u;
      pts.push([x, h * 0.16 * Math.abs(Math.sin(u * Math.PI * 2.5))]);
    }
    return pts;
  };
  const STRIP_PTS = scallop(4.6, 0.62);
  const stripPrint = H.printed(STRIP_PTS, paintFoamStrip, { res: 0.7 });
  const stripMat = Array.isArray(stripPrint) ? stripPrint[0] : stripPrint;
  stripMat.side = THREE.DoubleSide;
  const stripGeo = new THREE.ShapeGeometry(new THREE.Shape(STRIP_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  {
    const pos = stripGeo.getAttribute('position'), uv = stripGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  stripGeo.rotateX(PI / 2);
  // Max scale: 1.3*1.3, plus up to 1.7u shoreward and .68u lateral drift.
  const surfChunks=makeChunks("surf:strip",stripGeo,stripMat,rows,.05,originRadius(stripGeo)*1.7+1.84);
  pieces += rows.length;

  // ---- whitecap flecks over the open sea
  const caps = [];
  for (let i = 0; i < 300; i++) {
    const x = -138 + rng() * 276;
    const cz = coastAt(x);
    const depth = 7 + rng() * 26;
    const z = cz + depth;
    if (z > 78) continue;
    if (z < cz + 6) continue;                    // always off the sand
    if (x > 38 && x < 52 && z < 20) continue;
    caps.push({ x, z, ph: rng() * TAU, spd: 0.5 + rng() * 0.7, sc: 0.35 + rng() * 0.5 });
  }
  const CAP_PTS = [[-0.7, -0.1], [-0.2, -0.16], [0.7, -0.06], [0.68, 0.08], [0.1, 0.15], [-0.68, 0.1]];
  const capPrint = H.printed(CAP_PTS, paintCapFleck, { res: 0.6 });
  const capMat = Array.isArray(capPrint) ? capPrint[0] : capPrint;
  capMat.side = THREE.DoubleSide;
  const capGeo = new THREE.ShapeGeometry(new THREE.Shape(CAP_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  capGeo.rotateX(-PI / 2);
  {
    const pos = capGeo.getAttribute('position'), uv = capGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  const capChunks=makeChunks("surf:cap",capGeo,capMat,caps,.04,originRadius(capGeo)+1);
  pieces += caps.length;

  // ---- long faint swell lines crossing the south sea diagonally
  const SWELL_PTS = [[-9, -0.4], [9, -0.4], [8.8, 0.45], [-8.8, 0.45]];
  const swellPrint = H.printed(SWELL_PTS, paintSwellLine, { res: 0.5 });
  const swellMat = Array.isArray(swellPrint) ? swellPrint[0] : swellPrint;
  swellMat.side = THREE.DoubleSide; swellMat.transparent = true; swellMat.opacity = 0.55;
  const swellGeo = new THREE.ShapeGeometry(new THREE.Shape(SWELL_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  swellGeo.rotateX(-PI / 2);
  {
    const pos = swellGeo.getAttribute('position'), uv = swellGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  const swells = [];
  for (let i = 0; i < 0; i++) {
    const x = -120 + rng() * 250;
    const cz = coastAt(x);
    const z = cz + 12 + rng() * 30;
    if (z > 80) continue;
    swells.push({ x, z, yaw: -0.5 + rng() * 0.35, ph: rng() * TAU, spd: 0.3 + rng() * 0.3 });
  }
  const swellMesh = new THREE.InstancedMesh(swellGeo, swellMat, swells.length);
  swellMesh.frustumCulled = false; swellMesh.castShadow = false;
  scene.add(swellMesh);
  pieces += swells.length;

  // ---- update: surf strips roll shoreward in a staggered cycle, caps twinkle, swells drift
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  let clock=0;
  function update(dt,t){clock=t;}
  H.onRestart(()=>{clock=0;});
  H.onRender((_t,_lights,_shadow,visibility)=>{
    const t=clock;stats.writes=0;stats.activeChunks=0;
    // surf: cycle length ~5.5s; u 0→1 = born offshore → broken flat on the sand, then resets
    for(const {mesh:surf,items} of surfChunks){
      if(!visibility.intersects(surf))continue;
      stats.activeChunks++;stats.writes+=items.length;
      for (let i = 0; i < items.length; i++) {
      const r = items[i];
      const u = ((t / 5.5 + r.ph) % 1);
      // rows alternate phase so the two rows interleave
      const uu = (u + r.row * 0.5) % 1;
      const grow = Math.min(1, uu * 2.6);
      const shoreward = uu * uu * 1.7;                 // accelerating run-up
      // crest fade: dissolve out across the last 18% of the cycle so the reset never pops —
      // the strip dies thin on the sand and is reborn small offshore, continuous either way
      const fadeOut = 1 - Math.max(0, (uu - 0.82) / 0.18) ** 1.5;
      const fadeIn = Math.min(1, uu / 0.1);
      const env = fadeOut * fadeIn;
      _p.set(r.x - Math.sin(r.tang) * -shoreward * 0.4, 0.05, r.z - shoreward);
      _e.set(0, r.tang, 0);
      _q.setFromEuler(_e);
      _s.set(r.sc * grow * (1 - uu * 0.25) * env, 1, r.sc * (0.4 + grow * 0.9) * (1 - uu * uu * 0.55) * Math.max(0.001, env));
      _m.compose(_p, _q, _s);
      surf.setMatrixAt(i, _m);
    }
    surf.instanceMatrix.needsUpdate = true;
    }

    for(const {mesh:capMesh,items} of capChunks){
      if(!visibility.intersects(capMesh))continue;
      stats.activeChunks++;stats.writes+=items.length;
      for (let i = 0; i < items.length; i++) {
      const c = items[i];
      const tw = 0.55 + 0.45 * Math.sin(t * c.spd * 2 + c.ph);
      const drift = Math.sin(t * 0.2 + c.ph) * 0.8;
      _p.set(c.x + drift, 0.04, c.z + Math.cos(t * 0.15 + c.ph) * 0.5);
      _e.set(0, c.ph, 0);
      _q.setFromEuler(_e);
      _s.set(c.sc * tw, 1, c.sc * (0.6 + tw * 0.5));
      _m.compose(_p, _q, _s);
      capMesh.setMatrixAt(i, _m);
    }
    capMesh.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < swells.length; i++) {
      const w = swells[i];
      const pulse = 0.7 + 0.3 * Math.sin(t * w.spd + w.ph);
      const wu = ((t * w.spd * 0.35 + w.ph * 8) % 14) / 14;              // 0→1 drift cycle
      const wenv = Math.min(1, wu / 0.12) * (1 - Math.max(0, (wu - 0.85) / 0.15) ** 1.5);
      _p.set(w.x + Math.sin(t * 0.06 + w.ph) * 3, 0.035, w.z + wu * 14 - 7);
      _e.set(0, w.yaw, 0);
      _q.setFromEuler(_e);
      _s.set(1, 1, Math.max(0.001, pulse * wenv));
      _m.compose(_p, _q, _s);
      swellMesh.setMatrixAt(i, _m);
    }
    if(swells.length)swellMesh.instanceMatrix.needsUpdate = true;
  });

  return { update, pieces };
}

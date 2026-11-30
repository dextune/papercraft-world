// fill4_opensea.js — the open south sea fill: a migrating whale pod sliding the far water, a small merchant
// convoy on the long south lane, shearwaters skimming low. Everything slow and sparse-but-everywhere:
// the wide shot should never show empty teal.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeBirds } from '../../../assets/fauna/fauna.js';
import { mergeNonIndexed as mergeGeoms } from '../../../shared/geometry/merge.js';

const PI = Math.PI, TAU = PI * 2;

function paintWhaleBack(P) {
  P.gradient('#3c4a54', '#2a3640', 0.3); P.felt(0.55);
  const { box } = P;
  // pale belly hint at the lower rim + back ridge line + barnacle dabs
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.16 + 1); }, P2.mix('#8a98a0', '#3c4a54', 0.4), { lip: 0.3, shadow: 0.2 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#1e2830', 0.55); q.lineWidth = 0.05; q.lineCap = 'round';
    q.beginPath(); q.moveTo(box.w * 0.08, box.h * 0.72);
    q.quadraticCurveTo(box.w * 0.5, box.h * 0.5, box.w * 0.92, box.h * 0.7); q.stroke();
    for (let i = 0; i < 3; i++) {
      q.strokeStyle = P2.rgba('#8a98a0', 0.4); q.lineWidth = 0.035;
      q.beginPath(); q.moveTo(box.w * (0.25 + i * 0.2), box.h * 0.62);
      q.lineTo(box.w * (0.3 + i * 0.2), box.h * 0.4); q.stroke();
    }
  });
  P.marks('dab', { color: '#8a98a0', alpha: 0.3, size: 0.05, density: 0.8 });
  P.innerShade('#16202a', { alpha: 0.3, blurPx: 6 });
}
function paintFoamDash(P) {
  const { box } = P;
  P.gradient('#efe8d6', P2.mix('#efe8d6', '#5d909c', 0.45), 0.4); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5d909c', 0.5); q.lineWidth = 1.2 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = box.x0 + box.w * (0.2 + 0.3 * i);
      q.beginPath(); q.arc(x, box.y0 + box.h * 0.55, box.h * 0.18, 0.5, 4.2); q.stroke();
    }
  });
  P.innerShade('#3d6d7e', { alpha: 0.2, blurPx: 5 });
}
function paintConvoyHull(P) {
  const { box } = P;
  P.gradient('#5a4632', '#42331f', 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.66, box.w + 2, box.h * 0.1); }, '#e8dcc2', { lip: 0.5, shadow: 0.5, rim: 0 });
  P.layer((q) => { for (let i = 0; i < 3; i++) { q.fillRect(box.x0 + box.w * (0.15 + 0.3 * i), box.h * 0.3, box.w * 0.1, box.h * 0.24); } }, '#2a2015', { lip: 0.3, shadow: 0.4 });
  P.innerShade('#2a2015', { alpha: 0.28, blurPx: 6 });
}
function paintConvoySail(P) {
  const { box } = P;
  P.gradient('#f2ead6', '#d8ccb2', 0.25); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#8a7a58', 0.45); q.lineWidth = 0.8 * P.px;
    for (let i = 1; i < 4; i++) {
      const y = box.h * (i / 4);
      q.beginPath(); q.moveTo(0, y); q.quadraticCurveTo(box.w * 0.5, y + box.h * 0.04, box.w, y); q.stroke();
    }
  });
  P.innerShade('#4a4438', { alpha: 0.2, blurPx: 5 });
}

function paintSpoutDash(P) {
  const { box } = P;
  P.gradient(P2.shade('#efe8d6', 0.14), P2.mix('#efe8d6', '#5d909c', 0.4), 0.45); P.felt(0.5);
  // vertical wisp strokes + droplet dabs, denser toward the base
  P.draw((q) => {
    q.strokeStyle = P2.rgba(P2.shade('#efe8d6', 0.2), 0.65); q.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = box.x0 + box.w * (0.15 + 0.14 * i), top = box.y0 + box.h * (0.25 + 0.6 * ((i * 37) % 10) / 10);
      q.lineWidth = (1.6 - i * 0.12) * P.px;
      q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.05);
      q.quadraticCurveTo(x + box.w * 0.06, box.y0 + box.h * 0.5, x - box.w * 0.03, top); q.stroke();
    }
    q.fillStyle = P2.rgba('#f4efe0', 0.7);
    for (let i = 0; i < 5; i++) {
      q.beginPath(); q.arc(box.x0 + box.w * (0.2 + 0.15 * i), box.y0 + box.h * (0.68 + 0.05 * (i % 3)), box.w * 0.04, 0, 7); q.fill();
    }
  });
  P.innerShade('#3d6d7e', { alpha: 0.22, blurPx: 5 });
}

export function buildOpenseaZone(H, rect, folk, ctx) {
  const scene = H.scene;
  const rng = P2.rng(4242);
  let pieces = 0;

  // ---- migrating whales: surfaced back cards sliding the far south water, dipping and spouting
  const BACK_PTS = [[-2.3, 0], [-1.9, 0.75], [-0.9, 1.15], [0.2, 1.25], [1.2, 0.95], [2.0, 0.45], [2.35, 0], [1.1, -0.1], [-1.1, -0.1]];
  const [backFace, backEdge] = H.printed(BACK_PTS, paintWhaleBack, { res: 1 });
  const backMat = Array.isArray(backFace) ? backFace : backFace;
  backMat.side = THREE.DoubleSide;
  const backGeo = new THREE.ShapeGeometry(new THREE.Shape(BACK_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  {
    const pos = backGeo.getAttribute('position'), uv = backGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  const FOAM_PTS = [[-0.8, -0.3], [0.8, -0.3], [0.7, 0.35], [-0.7, 0.35]];
  const foamPrint = H.printed(FOAM_PTS, paintFoamDash, { res: 0.8 });
  const foamMat = Array.isArray(foamPrint) ? foamPrint : foamPrint;
  foamMat.side = THREE.DoubleSide;
  const foamGeo = new THREE.ShapeGeometry(new THREE.Shape(FOAM_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  foamGeo.rotateX(-PI / 2);
  {
    const pos = foamGeo.getAttribute('position'), uv = foamGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }

  // pod paths across the far south sea (y small — backs ride the surface)
  const POD = [
    { cx: -55, cz: 58, rx: 34, rz: 8, speed: 0.014, u: 0.1 },
    { cx: -55, cz: 58, rx: 34, rz: 8, speed: 0.014, u: 0.16 },
    { cx: -55, cz: 58, rx: 34, rz: 8, speed: 0.014, u: 0.23 },  // mother + two behind
    { cx: 30, cz: 66, rx: 40, rz: 6, speed: 0.011, u: 0.6 },
    { cx: 30, cz: 66, rx: 40, rz: 6, speed: 0.011, u: 0.68 },
    { cx: 95, cz: 44, rx: 22, rz: 10, speed: 0.016, u: 0.35 },
  ];
  const whales = [];
  const foams = [];
  for (const w of POD) {
    const g = new THREE.Group();
    g.scale.setScalar(2.3);
    const m = new THREE.Mesh(backGeo, backMat);
    m.castShadow = false; m.receiveShadow = false;
    g.add(m);
    // tail fluke: a small cross card at the rear that tips up before a dive
    const fluke = new THREE.Mesh(backGeo, backMat);
    fluke.scale.set(0.28, 0.28, 0.28);
    fluke.position.set(-2.0, 0.1, 0);
    fluke.castShadow = false;
    g.add(fluke);
    scene.add(g);
    // foam dash trailing behind the back
    const f = new THREE.Mesh(foamGeo, foamMat);
    f.castShadow = false;
    f.scale.setScalar(1.6);
    scene.add(f);
    whales.push({ ...w, g, m, fluke, ph: rng() * TAU });
    foams.push(f);
    pieces += 2;
  }

  // spout cards: a proper spray burst shape (upright plume) at the head when surfacing
  const SPOUT_PTS = [[-0.35, 0], [-0.18, 0.9], [-0.42, 0.5], [-0.3, 1.2], [-0.08, 1.9], [0, 2.1], [0.08, 1.9], [0.3, 1.2], [0.42, 0.5], [0.18, 0.9], [0.35, 0]];
  const spoutGeo = new THREE.ShapeGeometry(new THREE.Shape(SPOUT_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  {
    const pos = spoutGeo.getAttribute('position'), uv = spoutGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  const spoutPrint = H.printed(SPOUT_PTS, paintSpoutDash, { res: 0.8 });
  const spoutMat = Array.isArray(spoutPrint) ? spoutPrint[0] : spoutPrint;
  spoutMat.side = THREE.DoubleSide;
  const spouts = whales.map((w) => {
    const s = new THREE.Mesh(spoutGeo, spoutMat);
    s.castShadow = false;
    scene.add(s);
    return s;
  });

  // ---- merchant convoy: three small sailers in line astern on the long south lane
  const HULL_PTS = [[-2.4, 0], [2.2, 0], [2.7, 0.5], [2.2, 1.0], [-2.0, 1.0], [-2.6, 0.5]];
  const hullPrint = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintConvoyHull, { res: 0.8 });
  const hullMat = Array.isArray(hullPrint) ? hullPrint[0] : hullPrint;
  hullMat.side = THREE.DoubleSide;
  const sailPrint = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintConvoySail, { res: 0.8 });
  const sailMat = Array.isArray(sailPrint) ? sailPrint[0] : sailPrint;
  sailMat.side = THREE.DoubleSide;
  function hullGeoFor(pts) {
    const parts = [];
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    let cx = 0, cz = 0;
    for (const [x, z] of pts) { cx += x / pts.length; cz += z / pts.length; }
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
      const L = Math.hypot(bx - ax, bz - az);
      const wg = new THREE.PlaneGeometry(L, 1.0);
      wg.translate(0, 0.5, 0);
      const pos = wg.getAttribute('position'), uv = wg.getAttribute('uv');
      for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) / L + 0.5, pos.getY(k) / 1.0);
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      let yaw = Math.atan2(dz, dx);
      const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz;
      if (Math.sin(yaw) * mx + Math.cos(yaw) * mz < 0) yaw += PI;
      E.set(0, yaw, 0); Q.setFromEuler(E); V.set((ax + bx) / 2 - cx, 0, (az + bz) / 2 - cz);
      M.compose(V, Q, S);
      parts.push(wg.applyMatrix4(M));
    }
    return mergeGeoms(parts);
  }
  const convoyHullGeo = hullGeoFor(HULL_PTS);
  const convoy = [];
  const CONVOY_PATH = [[-70, 64], [-20, 70], [40, 72], [90, 62], [120, 48], [140, 40]];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(convoyHullGeo, hullMat);
    hull.castShadow = true;
    g.add(hull);
    // two sails: fore and main, cream cards catching the light
    for (const [sx, ss] of [[-0.6, 1.0], [0.9, 0.8]]) {
      const sg = new THREE.PlaneGeometry(1.3 * ss, 1.5 * ss);
      sg.translate(0, 0.75 * ss + 0.9, 0);
      const pos = sg.getAttribute('position'), uv = sg.getAttribute('uv');
      for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) / (1.3 * ss) + 0.5, (pos.getY(k) - 0.9) / (1.5 * ss));
      const sail = new THREE.Mesh(sg, sailMat);
      sail.position.set(sx, 0, 0);
      sail.rotation.z = 0.06;
      g.add(sail);
    }
    scene.add(g);
    convoy.push({ g, u: 0.05 + i * 0.035, ph: rng() * TAU });
    pieces += 1;
  }

  // ---- shearwaters: long gliding birds low over the south water
  const birds = makeBirds(H);
  birds.flock({ kind: 'seabird', n: 6, center: [-30, 62], radius: 45, alt: [1.5, 3.5], speed: 7, seed: 11, formation: 'cloud', stretch: 2.0 });
  birds.flock({ kind: 'seabird', n: 5, center: [60, 55], radius: 35, alt: [1.5, 3], speed: 8, seed: 12, formation: 'cloud', stretch: 1.8 });
  birds.finish();

  // ---- update
  const _wp = new THREE.Vector3();
  function whalePos(w, u) {
    const a = u * TAU;
    return [w.cx + Math.cos(a) * w.rx, w.cz + Math.sin(a) * w.rz, a];
  }
  function update(dt, t) {
    for (let i = 0; i < whales.length; i++) {
      const w = whales[i];
      w.u = (w.u + w.speed * dt) % 1;
      const [x, z, a] = whalePos(w, w.u);
      // surfacing cycle: long slow sine — back rises and dips; spout near the peak
      const cyc = Math.sin(t * 0.35 + w.ph);
      const lift = Math.max(0, cyc) * 0.5 - 0.12;
      w.g.position.set(x, 0.18 + lift * 0.5, z);
      // travel direction from the ellipse derivative; the back card's local X axis aligns with it:
      // rotation.y = theta maps local +X to world (cos theta, 0, -sin theta)
      const ddx = -Math.sin(a) * w.rx, ddz = Math.cos(a) * w.rz;
      const heading = Math.atan2(ddz, ddx);   // world travel angle in the xz plane
      w.g.rotation.y = Math.atan2(-ddz, ddx);
      w.g.rotation.z = Math.sin(t * 0.5 + w.ph) * 0.04;
      w.g.rotation.x = cyc * 0.1;
      // fluke tips up as the whale dips
      w.fluke.rotation.x = cyc < -0.3 ? -0.9 : -0.1;
      // foam trail sits just behind, fading with depth
      const f = foams[i];
      f.position.set(x - Math.cos(heading) * 4.6, 0.04, z - Math.sin(heading) * 4.6);
      f.rotation.y = -heading;
      const foamK = 0.6 + Math.max(0, cyc) * 0.8;
      f.scale.setScalar(3.2 * foamK);
      // spout at the head on the surfacing peak
      const sp = spouts[i];
      const spk = smoothstepJs(cyc, 0.55, 0.95);
      sp.visible = spk > 0.02;
      if (sp.visible) {
        sp.position.set(x + Math.cos(heading) * 3.4, 1.6 * spk + 0.3, z + Math.sin(heading) * 3.4);
        sp.scale.setScalar(1.7 * spk);
        sp.rotation.y = w.g.rotation.y;
      }
    }
    // convoy along the lane, slow
    for (const c of convoy) {
      c.u = (c.u + dt * 0.004) % 1;
      const n = CONVOY_PATH.length - 1;
      const ft = c.u * n, seg = Math.min(n - 1, Math.floor(ft)), fu = ft - seg;
      const A = CONVOY_PATH[seg], B = CONVOY_PATH[seg + 1];
      const x = A[0] + (B[0] - A[0]) * fu, z = A[1] + (B[1] - A[1]) * fu;
      c.g.position.set(x, 0.02 + Math.sin(t * 0.7 + c.ph) * 0.05, z);
      c.g.rotation.y = -Math.atan2(B[1] - A[1], B[0] - A[0]) + PI / 2;
      c.g.rotation.z = Math.sin(t * 0.6 + c.ph) * 0.03;
    }
    birds.update(dt, t);
  }
  function smoothstepJs(x, a, b) {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  }

  return { update, pieces };
}

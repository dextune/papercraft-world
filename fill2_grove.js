// fill2_grove.js — 2차 육지 서쪽+중앙 L3 (world/plan2/LAND_WESTCENTRAL.md): the deciduous grove layer.
// 40-60 round-canopy deciduous trees over the pasture's south meadows (x -20..40, z -10..24 gaps) and around
// the orchard — scalloped round crowns on a visible trunk, a silhouette nothing like the first-pass conifers —
// in two shared prints (summer green / yellow-green), two merged draws that keep their shadows; 30-40 bushes;
// and an avenue of aligned trees flanking the market→orchard lane (2,8)→(14,14). Placement keeps ≥3u off the
// roads, never inside field patches, clear of hamlets / monastery / beacon / market / orchard / pond, z ≤ 24.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { ROADS, ROADS_EXT, FIELD_PATCHES, coastAt } from './map.js';

const PI = Math.PI;

// ---- static batching (fill_pasture idiom): extruded-card templates merged into single meshes ------------------------
function mergeGeoms(geos) {
  let vCount = 0, iCount = 0;
  for (const g of geos) { const n = g.getAttribute('position').count; vCount += n; iCount += g.getIndex() ? g.getIndex().count : n; }
  const pos = new Float32Array(vCount * 3), norm = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), idx = new Uint32Array(iCount);
  const out = new THREE.BufferGeometry();
  let vo = 0, io = 0;
  for (const g of geos) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    pos.set(p.array, vo * 3); norm.set(n.array, vo * 3); uv.set(u.array, vo * 2);
    const ni = ix ? ix.count : p.count;
    for (let i = 0; i < ni; i++) idx[io + i] = (ix ? ix.getX(i) : i) + vo;
    for (const gr of g.groups) out.addGroup(gr.start + io, gr.count, gr.materialIndex);
    vo += p.count; io += ni;
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
function batchCrosses(pts, mats, items, H, { shadow = false } = {}) {
  const tpl = makeCard(pts, { materials: mats }).geometry;
  const geos = [];
  for (const it of items) {
    const sc = it.scale ?? 1, ang = ((it.angle ?? 90) * PI) / 180;
    const world = new THREE.Matrix4().makeRotationY(it.yaw ?? 0).setPosition(it.x, it.y ?? 0, it.z);
    for (const q of [0, ang]) {
      const g = tpl.clone();
      const local = new THREE.Matrix4().makeRotationY(q).multiply(new THREE.Matrix4().makeScale(sc, sc, sc));
      local.premultiply(world);
      g.applyMatrix4(local);
      geos.push(g);
    }
  }
  const mesh = new THREE.Mesh(mergeGeoms(geos), mats);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  H.scene.add(mesh);
  return mesh;
}

// ---- paints ----------------------------------------------------------------------------------------------------------
const paintGroveTree = (hi, lo, dab) => (P) => {   // the deciduous round crown: dense leaf dabs, branch hints, trunk strip
  const { box } = P;
  P.gradient(hi, lo, 0.15); P.felt(0.5);
  P.marks('dab', { color: dab, alpha: 0.45, size: 0.07, density: 1.3 });
  P.marks('dab', { color: P2.shade(hi, 0.12), alpha: 0.35, size: 0.055, density: 0.8 });
  P.draw((q) => {   // two branch veins rising from the trunk into the crown
    q.strokeStyle = P2.rgba('#4a3524', 0.55); q.lineWidth = 1.6 * P.px; q.lineCap = 'round';
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.3);
    q.quadraticCurveTo(box.x0 + box.w * 0.42, box.y0 + box.h * 0.5, box.x0 + box.w * 0.3, box.y0 + box.h * 0.62); q.stroke();
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.3);
    q.quadraticCurveTo(box.x0 + box.w * 0.58, box.y0 + box.h * 0.52, box.x0 + box.w * 0.7, box.y0 + box.h * 0.64); q.stroke();
  });
  P.innerShade(P2.shade(lo, -0.12), { alpha: 0.3, blurPx: 5 });
};
function paintBush(P) {   // the roadside bush: small round green clump with berry sparks
  const { box } = P;
  P.gradient('#5a7a44', '#3c542c', 0.2); P.felt(0.55);
  P.marks('dab', { color: '#2e4420', alpha: 0.4, size: 0.06, density: 1.1 });
  P.marks('dab', { color: '#8aa060', alpha: 0.3, size: 0.05, density: 0.7 });
  P.draw((q) => {
    q.fillStyle = P2.rgba('#c84a3a', 0.8);
    for (let i = 0; i < 5; i++) {
      q.beginPath(); q.arc(box.x0 + box.w * (0.18 + ((i * 0.31) % 0.64)), box.y0 + box.h * (0.3 + ((i * 0.47) % 0.5)), box.h * 0.05, 0, 7); q.fill();
    }
  });
  P.innerShade('#1c2a12', { alpha: 0.26, blurPx: 4 });
}

// =======================================================================================================================
export function buildGroveZone(H, rect, folk, ctx) {
  const rng = P2.rng(9200);
  let pieces = 0;

  const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
  function blocked(x, z) {
    if (z > coastAt(x) - 1.5) return true;
    if (inEllipse(x, z, 54, -8, 34, 27)) return true;
    if (inEllipse(x, z, -98, -62, 46, 30)) return true;
    if (inEllipse(x, z, 102, -60, 42, 29)) return true;
    if (inEllipse(x, z, -8, -68, 46, 26)) return true;
    if (x > 41 && x < 49.5 && z > -31 && z < 9) return true;
    if (inEllipse(x, z, 122, -2, 19, 21)) return true;
    return false;
  }
  function roadDist(x, z) {
    let best = 1e9;
    for (const road of [...ROADS, ...ROADS_EXT]) {
      for (let i = 0; i < road.length - 1; i++) {
        const [ax, az] = road[i], [bx, bz] = road[i + 1];
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
        best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)));
      }
    }
    return best;
  }
  const inPatch = (x, z, pad = 0.8) => FIELD_PATCHES.some(([fx, fz, fw, fh]) => Math.abs(x - fx) < fw / 2 + pad && Math.abs(z - fz) < fh / 2 + pad);
  // settlements and first-pass clusters the grove must never swallow
  const CLEAR = [
    [-48, -38, 6.5], [-14, -22, 7], [2, -14, 6.5], [22, -8, 5.5], [86, -30, 6],   // the hamlets
    [-2, -12, 6],                                                                // the crossroads market
    [14, 14, 8.6],                                                               // the orchard interior
    [24, 18, 6.2],                                                               // the pond
    [-8, 13.5, 8],                                                               // the beacon hill towers
    [23.5, 12, 2.6],                                                             // the scarecrow
  ];
  const clearOf = (x, z) => !CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

  // ---- the tree silhouettes: scalloped round crowns on visible trunks (stalk), two colour variants -------------------
  const TREEA_PTS = P2.shape.radial(P2.rng(311), { rx: 1.55, ry: 1.35, cy: 2.15, lobes: 8, depth: 0.16, n: 90, stalk: { w: 0.3, base: 0 } });
  const TREEB_PTS = P2.shape.radial(P2.rng(577), { rx: 1.4, ry: 1.5, cy: 2.3, lobes: 6, depth: 0.2, n: 90, stalk: { w: 0.26, base: 0 } });
  const TREEA_MATS = H.printed(TREEA_PTS, paintGroveTree('#5f8a42', '#3a5c26', '#2e4c1e'), { res: 0.7, cross: true });
  const TREEB_MATS = H.printed(TREEB_PTS, paintGroveTree('#93a048', '#5f7030', '#4c6024'), { res: 0.7, cross: true });
  const itemsA = [], itemsB = [];
  const spots = [];
  const spaced = (x, z, r) => !spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < r);
  const okTree = (x, z) => !blocked(x, z) && z <= 24 && z >= -10.5 && x >= -21 && x <= 41
    && roadDist(x, z) >= 3.1 && !inPatch(x, z) && clearOf(x, z);

  // the avenue flanking the market→orchard lane (2,8)→(14,14): four trees a side, evenly stepped
  {
    const ax = 2, az = 8, bx = 14, bz = 14;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const nx = -dz / L, nz = dx / L;
    let ai = 0;
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1]) {
        const u = 0.2 + (i / 3) * 0.62;
        const tx = ax + dx * u + nx * s * 2.3, tz = az + dz * u + nz * s * 2.3;
        // avenue-specific clearing: the lane ENDS at the orchard, so the orchard's big exclusion must not eat
        // these trees — keep them only out of the market, the pond and the beacon towers themselves
        const clearAvenue = Math.hypot(tx + 2, tz + 12) >= 6 && Math.hypot(tx - 24, tz - 18) >= 6.2
          && !(tx > 7.6 && tx < 20.6 && tz > 8.9 && tz < 19.4);
        if (blocked(tx, tz) || inPatch(tx, tz, 0) || !clearAvenue) continue;
        spots.push([tx, tz]);
        (ai++ % 2 ? itemsB : itemsA).push({ x: tx, z: tz, yaw: rng() * PI, scale: 0.95 + rng() * 0.15, angle: 85 + rng() * 10 });
        pieces++;
      }
    }
  }

  // loose scatter over the south meadows and around the orchard
  let guard = 0;
  while (spots.length < 46 && guard++ < 3000) {
    const tx = -20 + rng() * 60, tz = -10 + rng() * 33;
    if (!okTree(tx, tz) || !spaced(tx, tz, 3.0)) continue;
    spots.push([tx, tz]);
    (rng() < 0.55 ? itemsA : itemsB).push({ x: tx, z: tz, yaw: rng() * PI, scale: 0.8 + rng() * 0.55, angle: 78 + rng() * 24 });
    pieces++;
  }
  if (itemsA.length) batchCrosses(TREEA_PTS, TREEA_MATS, itemsA, H, { shadow: true });
  if (itemsB.length) batchCrosses(TREEB_PTS, TREEB_MATS, itemsB, H, { shadow: true });

  // ---- bushes: small round clumps near the trees and along the lanes ---------------------------------------------------
  const BUSH_PTS = P2.shape.mound(P2.rng(919), { w: 0.95, h: 0.6, lobes: 5, depth: 0.24 });
  const BUSH_MATS = H.printed(BUSH_PTS, paintBush, { res: 0.7, cross: true });
  const bushItems = [];
  guard = 0;
  while (bushItems.length < 36 && guard++ < 2400) {
    // half the bushes shadow a parent tree, half free-stand along the lanes
    let bx, bz;
    if (spots.length && rng() < 0.55) {
      const [px, pz] = spots[Math.floor(rng() * spots.length)];
      const a = rng() * PI * 2, r = 1.8 + rng() * 1.6;
      bx = px + Math.cos(a) * r; bz = pz + Math.sin(a) * r;
    } else {
      bx = -20 + rng() * 60; bz = -10 + rng() * 33;
    }
    if (!blocked(bx, bz) && bz <= 24 && roadDist(bx, bz) >= 1.2 && !inPatch(bx, bz, 0.4) && clearOf(bx, bz)) {
      bushItems.push({ x: bx, z: bz, yaw: rng() * PI, scale: 0.7 + rng() * 0.5, angle: 75 + rng() * 30 });
      pieces++;
    }
  }
  if (bushItems.length) batchCrosses(BUSH_PTS, BUSH_MATS, bushItems, H);

  H.spots.grove = [[8, 1.5, 10], [8, 0.5, 10]];

  return {
    update() {},
    reset() {},
    stats: { pieces, trees: itemsA.length + itemsB.length, bushes: bushItems.length },
  };
}

// fill3_fringe.js — plan3 NE_GAP N2 (world/plan3/NE_GAP.md): the desert transition fringe x 64..100 z -35..-15.
// A broken-pillar field (a colonnade that once marched toward the desert, half of it sand-swallowed), stone
// cairns along the pilgrim road's eastern reach, and a dense scatter of grey thorny scrub — nearly everything
// in three merged draws. Placement respects the steppe camp at (80,-18), the caravanserai at (91.5,-26.5),
// the desert zone ellipse and every printed road.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { crossCard } from 'papercraft/lib/paperkit-3d.js';
import { ROADS, ROADS_EXT } from './map.js';
import { landBlocked, batchCards, triGeometry } from './fill_traffic.js';

const PI = Math.PI;

// ---- road clearance (same guard as the other fills: never cover the printed tracks) ----------------------------
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}
function pathDist(pts, x, z) {
  let d = 1e9;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, z, pts[i], pts[i + 1]));
  return d;
}
const ALL_TRACKS = [...ROADS, ...ROADS_EXT];
function nearRoad(x, z, r = 2) {
  for (const t of ALL_TRACKS) if (pathDist(t, x, z) < r) return true;
  return false;
}
// the occupied ground of this band: the steppe nomad camp, the caravanserai, the horse herd's circling ground
function fringeBlocked(x, z) {
  if (landBlocked(x, z)) return true;                            // sea / desert ellipse / volcano cape
  if (nearRoad(x, z)) return true;
  if (((x - 80) / 10.5) ** 2 + ((z + 18) / 9) ** 2 < 1) return true;    // the steppe camp and its fence ring
  if (((x - 91.5) / 7) ** 2 + ((z + 26.5) / 6) ** 2 < 1) return true;   // the caravanserai yard
  if (((x - 86) / 12) ** 2 + ((z + 6) / 10) ** 2 < 1 && z > -20) return true;  // the steppe horse herd's ground
  if (((x - 74) / 5) ** 2 + ((z + 38) / 4) ** 2 < 1) return true;       // the desert-edge dried well
  return false;
}

// ---- flat ground card helper (fill2_shore idiom) ---------------------------------------------------------------
function flatGeoUV(pts) {
  const bb = P2.bbox(pts);
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.x0) / (bb.w || 1), (pos.getY(i) - bb.y0) / (bb.h || 1));
  g.rotateX(-PI / 2);
  return g;
}
// alphaMat: direct-canvas ground wash — printCard floods a cream 'bleed' behind low-alpha ink, so translucent
// washes must bypass it entirely (see fill3_pilgrimhills.js for the same helper).
function alphaMat(pts, draw, res = 44) {
  const bb = P2.bbox(pts);
  const W = Math.max(4, Math.round(bb.w * res)), Hh = Math.max(4, Math.round(bb.h * res));
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const q = c.getContext('2d');
  q.setTransform(res, 0, 0, -res, -bb.x0 * res, bb.y1 * res);
  draw(q, bb);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}

// ---- paints -----------------------------------------------------------------------------------------------------
function paintPillar(P) {   // broken sandstone colonnade: fluting grooves, a cracked capital scar, sand pooling
  const { box } = P;
  P.gradient('#c2a273', '#947450', 0.35); P.felt(0.55);
  P.draw((q) => {   // fluting: vertical grooves down the shaft
    q.strokeStyle = P2.rgba('#7a5a3c', 0.55); q.lineWidth = 1.2 * P.px;
    for (const fx of [-0.3, -0.1, 0.1, 0.3]) {
      q.beginPath(); q.moveTo(box.w * fx, box.h * 0.12); q.lineTo(box.w * fx, box.h * 0.9); q.stroke();
    }
    // the fracture line where the shaft snapped
    q.lineWidth = 1.8 * P.px;
    q.beginPath();
    q.moveTo(-box.w / 2, box.h * 0.9);
    q.lineTo(-box.w * 0.2, box.h * 0.82); q.lineTo(box.w * 0.1, box.h * 0.95); q.lineTo(box.w / 2, box.h * 0.86);
    q.stroke();
  });
  // block course lines
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#8a6a46', 0.4); q.lineWidth = 1 * P.px;
    for (let i = 1; i < 4; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.22); q.lineTo(box.w / 2, box.h * i * 0.22); q.stroke(); }
  });
  // wind sand pooling at the foot — the buried read
  P.layer((q) => {
    q.beginPath(); q.moveTo(-box.w / 2, 0);
    q.quadraticCurveTo(0, box.h * 0.22, box.w / 2, box.h * 0.04);
    q.lineTo(box.w / 2, 0); q.closePath(); q.fill();
  }, '#d8bc8a', { lip: 0.2, shadow: 0.15 });
  P.marks('rivet', { color: '#7a5a3c', alpha: 0.3, size: 0.03, density: 1 });
}
function paintCairn(P) {   // a pilgrim cairn: stacked flat stones, the top one upright like a little headstone
  const { box } = P;
  P.gradient('#98907e', '#6e685c', 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#57524a', 0.7); q.lineWidth = 1.3 * P.px;
    // horizontal stacking lines — the stones of the pile
    for (let i = 1; i < 4; i++) {
      q.beginPath(); q.moveTo(-box.w * (0.5 - i * 0.08), box.h * i * 0.22); q.lineTo(box.w * (0.5 - i * 0.08), box.h * i * 0.22 + 0.5); q.stroke();
    }
    // the upright headstone outline
    q.lineWidth = 1.6 * P.px;
    q.strokeRect(-box.w * 0.09, box.h * 0.62, box.w * 0.18, box.h * 0.34);
  });
  P.layer((q) => {   // one pale lichen patch
    q.beginPath(); q.ellipse(box.w * 0.2, box.h * 0.42, box.w * 0.1, box.h * 0.09, 0.3, 0, 7); q.fill();
  }, P2.rgba('#b8bc94', 0.5), { lip: 0, shadow: 0 });
  P.marks('rivet', { color: '#5e5a50', alpha: 0.35, size: 0.02, density: 1 });
}
function paintThornScrub(P) {   // grey-brown thorny brush: sparse hard spikes, nothing like the hill shrubs' soft tan
  const { box } = P;
  P.gradient('#8a7a62', '#655748', 0.4); P.felt(0.5);
  P.marks('dab', { color: '#6e5f4c', alpha: 0.5, size: 0.07, density: 1.3 });   // the mass of the brush, not just spikes
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#4e4234', 0.85); q.lineWidth = 1.2 * P.px; q.lineCap = 'round';
    // radiating thorny twigs with little crossbarbs
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI - PI / 2, len = box.h * (0.55 + (i % 3) * 0.16);
      const x1 = Math.cos(a) * len * 0.9, y1 = box.h * 0.3 + Math.sin(a) * len * 0.5 + len * 0.4;
      q.beginPath(); q.moveTo(0, box.h * 0.2); q.lineTo(x1, Math.min(y1, box.h * 0.96)); q.stroke();
      // barbs
      q.lineWidth = 0.8 * P.px;
      for (const u of [0.45, 0.7]) {
        const bx = x1 * u, by = box.h * 0.2 + (Math.min(y1, box.h * 0.96) - box.h * 0.2) * u;
        q.beginPath(); q.moveTo(bx, by); q.lineTo(bx + box.w * 0.06, by + box.h * 0.05); q.stroke();
      }
      q.lineWidth = 1.2 * P.px;
    }
  });
  P.marks('dab', { color: '#9a8a70', alpha: 0.35, size: 0.03, density: 0.8 });
}
function drawSandDrift(q, box) {   // a sand-drift tongue invading the grass — the desert's leading edge
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  q.beginPath(); q.ellipse(cx, cy, box.w * 0.46, box.h * 0.4, 0, 0, 7);
  q.fillStyle = P2.rgba('#d0b478', 0.45); q.fill();
  q.strokeStyle = P2.rgba('#b0905e', 0.5); q.lineWidth = 0.02; q.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const y = cy - box.h * 0.2 + i * box.h * 0.11;
    q.beginPath(); q.moveTo(cx - box.w * 0.36, y);
    q.quadraticCurveTo(cx, y - box.h * 0.06, cx + box.w * 0.36, y);
    q.stroke();
  }
}

// =================================================================================================================
export function buildFringeZone(H, rect, folk, ctx) {
  const rng = P2.rng(9300);
  let pieces = 0;

  // ---- the broken pillar field: 14 shafts x 66..84 z -30..-16, one merged draw -------------------------------------
  // scale scatter does the burying: the shortest read half-swallowed by the sand
  {
    const PIL_PTS = [[-0.5, 0], [0.5, 0], [0.44, 2.6], [0.2, 2.95], [-0.28, 2.8], [-0.46, 2.5]];
    const PIL_MATS = H.printed(PIL_PTS, paintPillar, { res: 0.7, cross: true });
    const pl = [];
    let n = 0, guard = 0;
    while (n < 14 && guard++ < 600) {
      const x = 66 + rng() * 18, z = -30 + rng() * 14;
      if (fringeBlocked(x, z)) continue;
      if (pl.some((p) => Math.hypot(p.x - x, p.z - z) < 2.6)) continue;
      pl.push({ x, z, yaw: rng() * 0.9 - 0.45, scale: 0.42 + rng() * 0.7 });
      n++; pieces++;
    }
    batchCards(H, crossCard(PIL_PTS, { materials: PIL_MATS, angle: 84 }), PIL_MATS, pl);
  }

  // ---- the cairns: 12 stone piles along the pilgrim road's eastern reach and the desert edge, one merged draw -------
  {
    const CAIRN_PTS = P2.shape.mound(P2.rng(931), { w: 0.95, h: 1.0, lobes: 4 });
    const CAIRN_MATS = H.printed(CAIRN_PTS, paintCairn, { res: 0.6, cross: true });
    const pl = [];
    let n = 0, guard = 0;
    while (n < 12 && guard++ < 600) {
      const x = 70 + rng() * 28, z = -34 + rng() * 18;
      if (fringeBlocked(x, z)) continue;
      if (pl.some((p) => Math.hypot(p.x - x, p.z - z) < 3.4)) continue;
      pl.push({ x, z, yaw: rng() * 2, scale: 0.8 + rng() * 0.5 });
      n++; pieces++;
    }
    batchCards(H, crossCard(CAIRN_PTS, { materials: CAIRN_MATS, angle: 90 }), CAIRN_MATS, pl);
  }

  // ---- the thorny scrub: 45+ grey spiky bushes across the whole fringe, one merged draw ------------------------------
  {
    // a bespoke spiky silhouette: a low mound burst into five thorn spikes — nothing like the hill country shrubs
    const THORN_PTS = [
      [-0.55, 0], [-0.42, 0.18], [-0.5, 0.42], [-0.3, 0.3], [-0.22, 0.62], [-0.1, 0.34],
      [0.02, 0.78], [0.12, 0.36], [0.3, 0.6], [0.3, 0.3], [0.5, 0.44], [0.42, 0.18], [0.55, 0],
    ];
    const THORN_MATS = H.printed(THORN_PTS, paintThornScrub, { res: 0.5, cross: true });
    const pl = [];
    let n = 0, guard = 0;
    while (n < 46 && guard++ < 1200) {
      const x = 64 + rng() * 32, z = -34 + rng() * 19;
      if (fringeBlocked(x, z)) continue;
      if (pl.some((p) => Math.hypot(p.x - x, p.z - z) < 1.5)) continue;
      pl.push({ x, z, yaw: rng() * 2, scale: 0.6 + rng() * 0.65 });
      n++; pieces++;
    }
    batchCards(H, triGeometry(THORN_PTS, THORN_MATS), THORN_MATS, pl);
  }

  // ---- the invading sand: three drift tongues licking west out of the desert, flat print cards ----------------------
  {
    const DRIFT_PTS = P2.shape.radial(P2.rng(933), { rx: 3.2, ry: 1.6, lobes: 7, depth: 0.13, n: 60 });
    const DRIFT_MATS = alphaMat(DRIFT_PTS, drawSandDrift);
    const pl = [];
    for (const [dx, dz, dyaw, ds] of [[72, -32, 0.5, 1.1], [83, -33.5, -0.3, 0.9], [92, -30, 0.9, 1.2]]) {
      if (fringeBlocked(dx, dz)) continue;
      pl.push({ x: dx, z: dz, y: 0.035, yaw: dyaw, scale: ds });
      pieces++;
    }
    if (pl.length) batchCards(H, flatGeoUV(DRIFT_PTS), [DRIFT_MATS], pl);
  }

  return {
    update() {},
    reset() {},
    stats: { pieces },
  };
}

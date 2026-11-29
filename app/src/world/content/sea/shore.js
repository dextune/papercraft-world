// fill2_shore.js — the LAND east+south pack, L6+L7 (world/plan2/LAND_EASTSOUTH.md): the shore and river life.
// L6: the landing beach (z 30-42) dressed with shell cards, seaweed lines following the surf and driftwood —
// all placed on the beach edges and z 38-42, clear of the soldier/landing-craft lanes (z 28-38); crabs scuttling
// sideways near the rocks; rock pools with shell clusters on the whaling coast; and a gull roost on the cliff
// print at (-110,0) — seated birds plus a couple circling. L7: the lower valley river (z -45..-25): willow
// trees with drooping strip branches, laundry-washing figures crouched at the water with cloth cards, extra
// ducks downstream and the angler at (2,-40).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna, makeBirds } from '../../../assets/fauna/fauna.js';
import { flap } from '../../../shared/animation/paper-effects.js';
import { landBlocked } from '../../terrain.js';
import { batchCards, batchFlat } from '../../../shared/rendering/card-batch.js';
import { mergeNonIndexed as mergeGeoms } from '../../../shared/geometry/merge.js';
import { coastAt } from '../../map.js';

const PI = Math.PI;

// ---- flat ground-card helpers: a silhouette card lying ON the ground (shells, seaweed, pools) -------------------
// built as a ShapeGeometry rotated flat, stamped by batchCards (one merged mesh per print)
function flatGeo(pts, rotateX = -PI / 2) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  g.rotateX(rotateX);
  return g;
}

// ---- paints -----------------------------------------------------------------------------------------------------
function paintShells(P) {
  const { box } = P;
  P.gradient('#f2ead8', '#e2d2bc', 0.4); P.felt(0.4);
  // a scatter of shells inside the card: fan arcs, a pink conch, a spiral
  P.layer((q) => {
    q.fillStyle = P2.rgba('#e8b8b0', 0.9);
    q.beginPath(); q.ellipse(-box.w * 0.22, box.h * 0.6, box.w * 0.09, box.h * 0.14, 0.4, 0, 7); q.fill();
    q.fillStyle = P2.rgba('#f6f0e2', 0.95);
    q.beginPath(); q.ellipse(box.w * 0.18, box.h * 0.42, box.w * 0.11, box.h * 0.1, -0.2, 0, 7); q.fill();
    q.beginPath(); q.ellipse(box.w * 0.05, box.h * 0.72, box.w * 0.07, box.h * 0.08, 0.1, 0, 7); q.fill();
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#b8988a', 0.6); q.lineWidth = 0.8 * P.px;
    for (let i = 0; i < 4; i++) {
      q.beginPath(); q.moveTo(-box.w * 0.22, box.h * 0.6);
      q.lineTo(-box.w * 0.22 + Math.cos(i * 0.5 - 0.4) * box.w * 0.09, box.h * 0.6 + Math.sin(i * 0.5 - 0.4) * box.h * 0.14);
      q.stroke();
    }
  });
}
function paintSeaweed(P) {
  const { box } = P;
  P.gradient('#4a5e38', '#33452a', 0.3); P.felt(0.45);
  // wrack strands with little bladders
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#2a3a20', 0.8); q.lineWidth = 1.4 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const y = box.h * (0.25 + i * 0.25);
      q.beginPath(); q.moveTo(-box.w / 2, y);
      q.quadraticCurveTo(0, y + box.h * 0.2 * (i % 2 ? -1 : 1), box.w / 2, y + box.h * 0.06);
      q.stroke();
    }
    q.fillStyle = P2.rgba('#5a7245', 0.9);
    for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(-box.w * 0.4 + i * box.w * 0.16, box.h * (0.3 + (i % 3) * 0.2), box.h * 0.07, 0, 7); q.fill(); }
  });
}
function paintDriftwood(P) {
  const { box } = P;
  P.gradient('#9a8a76', '#6e6050', 0.4); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5a4c3e', 0.7); q.lineWidth = 0.9 * P.px;
    for (let i = 1; i < 4; i++) { const y = box.h * (i / 4); q.beginPath(); q.moveTo(-box.w / 2, y); q.lineTo(box.w / 2, y + box.h * 0.05); q.stroke(); }
    // a branch stub
    q.lineWidth = 1.6 * P.px;
    q.beginPath(); q.moveTo(box.w * 0.1, box.h * 0.7); q.lineTo(box.w * 0.22, box.h * 0.98); q.stroke();
  });
}
function paintRockPool(P) {
  const { box } = P;
  // dark still water with a pale sky glint — a shallow pool, not deep sea
  P.gradient('#22343c', '#16242c', 0.3); P.felt(0.3);
  P.layer((q) => { q.beginPath(); q.ellipse(-box.w * 0.15, box.h * 0.6, box.w * 0.22, box.h * 0.1, -0.15, 0, 7); q.fill(); }, P2.rgba('#a8c4c8', 0.5), { lip: 0, shadow: 0 });
  // the rock rim
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e6a5c', 0.9); q.lineWidth = 2.2 * P.px;
    q.strokeRect(-box.w / 2 + 2 * P.px, 2 * P.px, box.w - 4 * P.px, box.h - 4 * P.px);
  });
}
function paintWillow(P) {
  const { box } = P;
  P.gradient('#7a8a52', '#56683c', 0.35); P.felt(0.5);
  // drooping leaf strips hanging from the crown — the willow read
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#4e6234', 0.85); q.lineWidth = 1.5 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = -box.w * 0.42 + i * box.w * 0.105;
      const len = box.h * (0.4 + Math.sin(i * 1.7) * 0.14);
      q.beginPath(); q.moveTo(x, box.h * 0.98);
      q.quadraticCurveTo(x + box.w * 0.02, box.h * 0.98 - len * 0.6, x + box.w * 0.035, box.h * 0.98 - len);
      q.stroke();
    }
    q.strokeStyle = P2.rgba('#6a5638', 0.9); q.lineWidth = 2.4 * P.px;
    q.beginPath(); q.moveTo(0, box.h * 0.75); q.lineTo(0, 0); q.stroke();
  });
  P.marks('rivet', { color: '#44542e', alpha: 0.3, size: 0.03, density: 1 });
}
function paintCloth(P) {
  const { box } = P;
  P.gradient('#f0ead8', '#d8d0bc', 0.4); P.felt(0.4);
  P.layer((q) => {
    q.fillStyle = P2.rgba('#8a5a94', 0.7);
    q.fillRect(-box.w / 2, box.h * 0.1, box.w, box.h * 0.12);
    q.fillStyle = P2.rgba('#4a6a8a', 0.7);
    q.fillRect(-box.w / 2, box.h * 0.7, box.w, box.h * 0.1);
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
}
function paintWasher(P) {
  // the crouched laundry figure: a low hunched silhouette, arms forward over the water
  const { box } = P;
  P.gradient('#6a4a5e', '#4e3244', 0.4); P.felt(0.5);
  P.layer((q) => {   // skirt pooled on the ground
    q.beginPath(); q.moveTo(-box.w * 0.45, 0); q.quadraticCurveTo(0, box.h * 0.18, box.w * 0.42, 0);
    q.lineTo(box.w * 0.42, -box.h * 0.1); q.lineTo(-box.w * 0.45, -box.h * 0.1); q.closePath(); q.fill();
  }, '#3e2a38', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.arc(box.w * 0.12, box.h * 0.78, box.w * 0.13, 0, 7); q.fill(); }, '#d8b894', { lip: 0.3, shadow: 0.1 });   // the head
  P.layer((q) => { q.beginPath(); q.arc(box.w * 0.1, box.h * 0.82, box.w * 0.14, PI * 0.9, PI * 2.1); q.fill(); }, '#2e2030', { lip: 0.2, shadow: 0.1 });   // hair/kerchief
  P.draw((q) => {   // arms reaching forward to the cloth
    q.strokeStyle = P2.rgba('#d8b894', 0.9); q.lineWidth = 2.4 * P.px; q.lineCap = 'round';
    q.beginPath(); q.moveTo(box.w * 0.1, box.h * 0.55); q.lineTo(box.w * 0.44, box.h * 0.2); q.stroke();
  });
}

// =================================================================================================================
export function buildShoreZone(H, rect, folk, ctx) {
  const rng = P2.rng(6200);
  const updaters = [];
  let pieces = 0;
  const fauna = makeFauna(H);
  const birds = makeBirds(H);

  // ---- L6a: the landing beach — shells, seaweed lines, driftwood (edges + z 38-42, clear of the lanes) ---------
  {
    // shells: tiny white/pink ellipse cards flat on the sand — 17 stamps in ONE merged mesh
    const SHELL_PTS = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI * 2; SHELL_PTS.push([Math.cos(a) * 0.55, Math.sin(a) * 0.4]); }
    const SHELL_MATS = H.printed(SHELL_PTS, paintShells, { res: 0.55, cross: false });
    const shellPl = [];
    // the south corners of the beach z 38-42 and the east/west edges — never the soldier lane z 28-38 centre
    const shellSpots = [
      [-38, 39.5], [-33, 40.5], [-27, 39], [-20, 41], [-12, 40.2], [-4, 41], [4, 40], [12, 41.2],
      [20, 39.8], [27, 40.6], [32, 39.2], [-41, 36.5], [-36, 34.8], [30, 35.2], [34, 36.8], [-24, 38.4], [8, 38.6],
    ];
    for (const [sx, sz] of shellSpots) {
      shellPl.push({ x: sx, z: sz, y: 0.06, yaw: rng() * PI, scale: 0.8 + rng() * 0.5 });
      pieces++;
    }
    batchCards(H, flatGeo(SHELL_PTS), SHELL_MATS, shellPl);

    // seaweed lines: long thin wrack cards following the surf line, 4 lines
    const WEED_PTS = [];
    for (let i = 0; i <= 8; i++) { const x = -1.8 + (i / 8) * 3.6; WEED_PTS.push([x, 0.05 + Math.sin(i * 1.4) * 0.06]); }
    for (let i = 8; i >= 0; i--) { const x = -1.8 + (i / 8) * 3.6; WEED_PTS.push([x, -0.05 + Math.sin(i * 1.4) * 0.06 - 0.12]); }
    const WEED_MATS = H.printed(WEED_PTS, paintSeaweed, { res: 0.55, cross: false });
    const weedPl = [];
    for (const [wx, wz, wyaw] of [[-34, 37.6, 0.15], [-10, 38.8, -0.1], [14, 38.4, 0.12], [31, 37.4, -0.35]]) {
      weedPl.push({ x: wx, z: wz, y: 0.05, yaw: wyaw, scale: 1 + rng() * 0.4 });
      pieces++;
    }
    batchCards(H, flatGeo(WEED_PTS), WEED_MATS, weedPl);

    // driftwood: three gnarled logs flat on the upper sand
    const WOOD_PTS = [[-1.3, 0.06], [-0.9, 0.2], [0.2, 0.18], [1.3, 0.28], [1.35, 0.1], [0.8, -0.02], [-0.4, -0.05], [-1.25, -0.04]];
    const WOOD_MATS = H.printed(WOOD_PTS, paintDriftwood, { res: 0.6, cross: false });
    const woodPl = [];
    for (const [wx, wz, wyaw] of [[-30, 40.8, 0.5], [6, 39.4, -0.8], [26, 41, 0.2]]) {
      woodPl.push({ x: wx, z: wz, y: 0.08, yaw: wyaw });
      pieces++;
    }
    batchCards(H, flatGeo(WOOD_PTS), WOOD_MATS, woodPl);

    // the crabs: fast sideways walks near the beach-edge rocks (fauna crab is a flat wide silhouette)
    fauna.add('crab', -41, 36.5, { n: 1, radius: 4, speed: 1.5, seed: 61, grazeRatio: 0 });
    fauna.add('crab', 33.5, 36.5, { n: 1, radius: 4, speed: 1.6, seed: 62, grazeRatio: 0 });
    pieces += 2;
  }

  // ---- L6b: the whaling-coast rock pools — shallow dark cards on the wet rock shelf + shell clusters ------------
  {
    const POOL_PTS = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * PI * 2, k = 1 + Math.sin(a * 3) * 0.18;
      POOL_PTS.push([Math.cos(a) * 1.5 * k, Math.sin(a) * 0.95 * k]);
    }
    const POOL_MATS = H.printed(POOL_PTS, paintRockPool, { res: 0.6, cross: false });
    const poolPl = [];
    // on the open rock shelf east of the whaling village — the village roofs own x -116..-105, so the pools
    // and their shell clusters sit on the empty cliff print x -104..-95, out of the surf line
    for (const [px, pz, pyaw, ps] of [[-101, 2.4, 0.4, 1], [-97.5, 1.1, -0.3, 0.8], [-103.8, 3.7, 0.9, 0.9]]) {
      if (landBlocked(px, pz)) continue;
      poolPl.push({ x: px, z: pz, y: 0.05, yaw: pyaw, scale: ps });
      pieces++;
    }
    batchCards(H, flatGeo(POOL_PTS), POOL_MATS, poolPl);
    // shell clusters on the pool rims — reuse the shell print
    const SHELL_PTS2 = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI * 2; SHELL_PTS2.push([Math.cos(a) * 0.4, Math.sin(a) * 0.3]); }
    const clPl = [];
    for (const [cx, cz] of [[-102.4, 2.1], [-99.6, 3.5], [-98.6, 0.6], [-104.6, 4.5]]) {
      if (landBlocked(cx, cz)) continue;
      clPl.push({ x: cx, z: cz, y: 0.07, yaw: rng() * PI, scale: 0.75 });
      pieces++;
    }
    if (clPl.length) {
      const SM = H.printed(SHELL_PTS2, paintShells, { res: 0.5, cross: false });
      batchCards(H, flatGeo(SHELL_PTS2), SM, clPl);
    }
  }

  // ---- L6c: the gull roost on the cliff print near (-110,0) — seated birds + two circling -----------------------
  {
    // seated gulls: little static cross-cards of the seabird silhouette, hunched low (squashed scale)
    const SEAT_PTS = [[-0.22, 0], [-0.2, 0.14], [-0.1, 0.2], [-0.02, 0.3], [0.05, 0.34], [0.1, 0.3], [0.08, 0.22], [0.2, 0.16], [0.22, 0.06], [0.1, 0], [-0.22, 0]];
    const GULL_MATS = H.printed(SEAT_PTS, (P) => {
      const { box } = P;
      P.gradient('#ece8dc', '#c8c4b4', 0.4); P.felt(0.4);
      P.layer((q) => { q.beginPath(); q.arc(box.w * 0.05, box.h * 0.78, box.w * 0.1, 0, 7); q.fill(); }, '#f4f0e4', { lip: 0.3, shadow: 0.1 });
      P.layer((q) => { q.beginPath(); q.arc(box.w * 0.07, box.h * 0.78, box.w * 0.02, 0, 7); q.fill(); }, '#1d1a16', { lip: 0, shadow: 0 });
      P.layer((q) => { q.beginPath(); q.moveTo(box.w * 0.14, box.h * 0.76); q.lineTo(box.w * 0.24, box.h * 0.74); q.lineTo(box.w * 0.14, box.h * 0.7); q.closePath(); q.fill(); }, '#d8a04a', { lip: 0, shadow: 0 });
    }, { res: 0.7, cross: true });
    const gullPl = [];
    for (const [gx, gz, gyaw] of [[-101.5, 0.2, 0.4], [-103, 1.1, -0.6], [-99.6, 0.9, 1.2], [-104.4, -0.3, 2.4]]) {
      if (landBlocked(gx, gz)) continue;
      gullPl.push({ x: gx, z: gz, yaw: gyaw, scale: 0.9 + rng() * 0.3 });
      pieces += 2;
    }
    batchCards(H, crossCard(SEAT_PTS, { materials: GULL_MATS, angle: 90 }), GULL_MATS, gullPl);
    // two circling above the roost
    birds.flock({ kind: 'seabird', n: 2, center: [-102, -1], radius: 7, alt: [4, 6.5], speed: 2.5, seed: 63, formation: 'cloud' });
    pieces += 2;
  }

  // ---- L7a: the stream itself — map.js's river print ends in the train valley (zone-owned), so the lower reach
  // is dressed with shallow flat water cards (the rock-pool idiom): a winding chain z -45..-25 that the willows,
  // washers, ducks and angler all key off -----------------------------------------------------------------------
  {
    // the stream water: a chain of flat winding cards, pale glints on dark water
    const STREAM_PTS = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI; STREAM_PTS.push([Math.cos(a) * 2.5, Math.sin(a) * 0.62]); }
    for (let i = 10; i >= 0; i--) { const a = (i / 10) * PI; STREAM_PTS.push([Math.cos(a) * 2.5, -Math.sin(a) * 0.62]); }
    const STREAM_MATS = H.printed(STREAM_PTS, (P) => {
      const { box } = P;
      P.gradient('#5a8698', '#3d687e', 0.3); P.felt(0.3);
      P.layer((q) => {   // pale foam glints riffled along the reach
        q.fillStyle = P2.rgba('#e8f0ea', 0.55);
        for (const [fx, fy, fw] of [[-0.5, 0.6, 0.22], [0.05, 0.42, 0.3], [0.45, 0.55, 0.18], [-0.15, 0.72, 0.14]]) {
          q.beginPath(); q.ellipse(fx * box.w, fy * box.h, fw * box.w, box.h * 0.05, -0.06, 0, 7); q.fill();
        }
      }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
    }, { res: 0.5, cross: false });
    // the winding course: from the valley mouth road crossing down to the willow reach — every card chained so
    // the stream reads continuous; the angler's water bends east through (2,-40)
    const streamPl = [];
    for (const [sx, sz, syaw, ss] of [
      [-4.3, -44.5, 0.3, 1], [-3.9, -42.6, 0.15, 1], [-2.4, -41.2, -0.5, 1], [-0.2, -40.2, -0.8, 1], [-0.6, -38.4, 0.35, 1], [-2.6, -36.8, -0.55, 1],
      [-4.2, -34.4, -0.35, 1], [-4.9, -31.7, -0.2, 1], [-5.1, -29, 0.0, 1], [-4.6, -26.2, 0.25, 1],
    ]) {
      if (landBlocked(sx, sz)) continue;
      streamPl.push({ x: sx, z: sz, y: 0.05, yaw: syaw, scale: ss });
      pieces++;
    }
    batchCards(H, flatGeo(STREAM_PTS), STREAM_MATS, streamPl);
  }

  // ---- L7a: the willows along the lower valley river (z -45..-25) ------------------------------------------------
  {
    // drooping-strip crown: an umbrella blob; the print carries the hanging strips
    const WILLOW_PTS = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * PI, x = Math.cos(a) * 1.6;
      WILLOW_PTS.push([x, 1.1 + Math.sin(a) * 1.5]);
    }
    WILLOW_PTS.push([1.6, 0], [-1.6, 0]);
    const WILLOW_MATS = H.printed(WILLOW_PTS, paintWillow, { res: 0.9, cross: true });
    const willowSpots = [[-3.5, -43], [-5.5, -37.5], [-1.5, -32], [-4, -27]];
    for (const [wx, wz] of willowSpots) {
      if (landBlocked(wx, wz)) continue;
      const wil = crossCard(WILLOW_PTS, { materials: WILLOW_MATS, angle: 80 });
      const h = H.popup(null, null, { node: wil, x: wx, z: wz, yaw: rng() * PI, height: 2.6, sway: 0.2 });
      updaters.push(flap(h.group, { amp: 0.04, speed: 1.1, phase: rng() * 6 }));
      pieces += 2;
    }
  }

  // ---- L7b: the laundry washers — crouched figures at the water with cloth cards ----------------------------------
  {
    const WASHER_PTS = [[-0.5, 0], [0.5, 0], [0.45, 0.32], [0.2, 0.62], [0.05, 0.9], [-0.15, 0.85], [-0.35, 0.55], [-0.48, 0.3]];
    for (const [wx, wz, wyaw] of [[-2.2, -35.5, 2.6], [-4.2, -30.5, 1.9]]) {
      if (landBlocked(wx, wz)) continue;
      const WM = H.printed(WASHER_PTS, paintWasher, { res: 0.9, cross: true });
      const fig = crossCard(WASHER_PTS, { materials: WM, angle: 90 });
      H.popup(null, null, { node: fig, x: wx, z: wz, yaw: wyaw, height: 0.9 });
      pieces += 2;
      // the cloth being washed: a bright card flat on the water edge in front of her, swished gently
      const CLOTH_PTS = [[-0.45, -0.28], [0.45, -0.28], [0.4, 0.28], [-0.4, 0.28]];
      const CM = H.printed(CLOTH_PTS, paintCloth, { res: 0.7, cross: false });
      const cloth = new THREE.Mesh(flatGeo(CLOTH_PTS), Array.isArray(CM) ? CM[0] : CM);
      cloth.position.set(wx + Math.sin(wyaw) * 0.85, 0.07, wz + Math.cos(wyaw) * 0.85);
      cloth.rotation.y = wyaw;
      cloth.castShadow = false;
      H.scene.add(cloth);
      const ph = rng() * 6;
      updaters.push((dt, t) => { cloth.rotation.z = Math.sin(t * 1.8 + ph) * 0.12; });
      pieces++;
    }
  }

  // ---- L7c: extra ducks downstream + the angler at (2,-40) --------------------------------------------------------
  {
    fauna.add('duck', 0, -36.5, { n: 3, radius: 5, speed: 0.5, seed: 64, grazeRatio: 0 });
    pieces += 3;
    // the angler: a standing figure (robed reads as a countryman) holding a thin rod card over the water
    folk.add(2, -40, { kind: 'robed', yaw: 2.9 });
    const ROD_PTS = [[-0.02, 0], [0.02, 0], [0.015, 1.9], [-0.015, 1.9]];
    const ROD_MATS = H.printed(ROD_PTS, (P) => { P.gradient('#5a4630', '#3e3020', 0.4); P.felt(0.4); }, { res: 0.5, cross: false });
    const rod = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 1.9), Array.isArray(ROD_MATS) ? ROD_MATS[0] : ROD_MATS);
    {
      const pos = rod.geometry.getAttribute('position'), uv = rod.geometry.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
    }
    const rg = new THREE.Group();
    rod.position.set(0.3, 0.8, 0.3); rod.rotation.z = -0.9; rod.rotation.y = 0.4;
    rod.castShadow = false;
    rg.add(rod);
    // the line: a hair-thin strip dropping from the rod tip to the water
    const lineMat = new THREE.MeshBasicMaterial({ color: '#d8d0bc' });
    const lineGeo = new THREE.PlaneGeometry(0.012, 1.1);
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.position.set(1.05, 0.55, 0.62); line.rotation.y = 0.4;
    line.castShadow = false;
    rg.add(line);
    H.popup(null, null, { node: rg, x: 2, z: -40, yaw: 2.9, height: 1.9 });
    pieces += 2;
  }

  fauna.finish();
  birds.finish();
  updaters.push((dt, t) => { fauna.update(dt, t); birds.update(dt, t); });

  return {
    update(dt, t) { for (const u of updaters) u(dt, t); },
    reset() {},
  };
}

// fill2_desertedge.js — the LAND east+south pack, L5 (world/plan2/LAND_EASTSOUTH.md): the steppe-desert
// transition band x 64..82, z -48..-34, just OUTSIDE the desert zone ellipse. The banda ruins (two sandstone
// pillars and one collapsed arch wall — a different, warmer sandstone tone than the first-pass abbey at
// (-56,-31)), a dried well with its broken wheel at (74,-38), a second scatter of dry shrubs (adding to the
// first-pass ten), and the traveller's rest beside the east desert road at (62,-6): one tent, camel hitching
// posts, cargo. The desert zone itself is untouched; every piece passes the exclusion test.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { landBlocked } from '../../terrain.js';
import { batchCards, batchFlat, stripShadows } from '../../../shared/rendering/card-batch.js';

const PI = Math.PI;

// ---- sandstone ruin paints: pale warm sandstone, sun-bleached — nothing like the abbey's cold grey ------------
function paintSandstone(P) {
  const { box } = P;
  P.gradient('#c8a877', '#9a7a52', 0.35); P.felt(0.55);
  // carved band + hieroglyph-ish marks so it reads as a built ruin, not a rock
  P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.62, box.w, box.h * 0.09); }, '#a8845c', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => {
    q.fillStyle = P2.rgba('#7a5c3c', 0.75);
    for (let i = 0; i < 4; i++) {
      const x = -box.w * 0.3 + i * box.w * 0.2;
      q.fillRect(x, box.h * 0.3, box.w * 0.07, box.h * 0.16);
      q.beginPath(); q.arc(x + box.w * 0.035, box.h * 0.24, box.w * 0.05, 0, 7); q.fill();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // block courses
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e5136', 0.5); q.lineWidth = 0.8 * P.px;
    for (let i = 1; i < 5; i++) { const y = box.h * (i / 5); q.beginPath(); q.moveTo(-box.w / 2, y); q.lineTo(box.w / 2, y + box.h * 0.015); q.stroke(); }
  });
  P.marks('hatch', { color: '#8a6a46', alpha: 0.3, size: 0.09, angle: 0.8, width: 1.1 });
  // wind-sand pooling at the base
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w / 2, 0); q.quadraticCurveTo(0, box.h * 0.2, box.w / 2, box.h * 0.04); q.lineTo(box.w / 2, 0); q.closePath(); q.fill(); }, '#d8bc8a', { lip: 0.2, shadow: 0.15 });
}
function paintSandstonePlain(P) {   // for the broken pieces — no carving, just weathered stone
  const { box } = P;
  P.gradient('#c2a273', '#947450', 0.4); P.felt(0.55);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e5136', 0.45); q.lineWidth = 0.8 * P.px;
    for (let i = 1; i < 4; i++) { const y = box.h * (i / 4); q.beginPath(); q.moveTo(-box.w / 2, y); q.lineTo(box.w / 2, y); q.stroke(); }
  });
  P.marks('rivet', { color: '#7a5a3c', alpha: 0.3, size: 0.03, density: 1 });
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w / 2, 0); q.quadraticCurveTo(0, box.h * 0.18, box.w / 2, box.h * 0.03); q.lineTo(box.w / 2, 0); q.closePath(); q.fill(); }, '#d8bc8a', { lip: 0.2, shadow: 0.15 });
}
function paintShrubDry(P) {
  const { box } = P;
  P.gradient('#a88a5a', '#7c6240', 0.35); P.felt(0.5);
  // twiggy bare branches poking out of the mound
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5a4630', 0.85); q.lineWidth = 1.0 * P.px; q.lineCap = 'round';
    for (const [x0, x1, y1] of [[-0.2, -0.34, 0.86], [-0.05, 0.02, 1.0], [0.14, 0.3, 0.9]]) {
      q.beginPath(); q.moveTo(x0 * box.w, box.h * 0.3); q.lineTo(x1 * box.w, box.h * y1); q.stroke();
      q.beginPath(); q.moveTo(x1 * box.w, box.h * y1); q.lineTo((x1 + 0.1) * box.w, box.h * (y1 - 0.12)); q.stroke();
    }
  });
  P.marks('rivet', { color: '#5a4630', alpha: 0.35, size: 0.03, density: 1 });
}
function paintTent(P) {
  const { box } = P;
  P.gradient('#b89a6e', '#8a6c48', 0.4); P.felt(0.6);
  // woven bands
  P.layer((q) => {
    q.fillStyle = P2.rgba('#7a3e30', 0.8);
    q.fillRect(-box.w / 2, box.h * 0.42, box.w, box.h * 0.08);
    q.fillRect(-box.w / 2, box.h * 0.12, box.w, box.h * 0.06);
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // the dark door slit
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w * 0.08, 0); q.lineTo(box.w * 0.08, 0); q.lineTo(0, box.h * 0.4); q.closePath(); q.fill(); }, '#2e2018', { lip: 0.4, shadow: 0.2 });
  P.marks('rivet', { color: '#6e5438', alpha: 0.25, size: 0.03, density: 1 });
}
function paintPost(P) {
  const { box } = P;
  P.gradient('#8a6a48', '#6a4f34', 0.4); P.felt(0.5);
  // the hitching ring: a rope loop tied round the post
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#d8c090', 0.9); q.lineWidth = 1.4 * P.px;
    q.beginPath(); q.arc(0, box.h * 0.6, box.w * 0.3, 0, 7); q.stroke();
    q.beginPath(); q.moveTo(box.w * 0.28, box.h * 0.62); q.lineTo(box.w * 0.5, box.h * 0.42); q.stroke();
  });
}
function paintCargo2(P) {
  const { box } = P;
  P.gradient('#c2a068', '#98784e', 0.35); P.felt(0.5);
  // carpet roll stripes + rope ties
  P.layer((q) => {
    q.fillStyle = P2.rgba('#8a3c34', 0.85);
    q.fillRect(-box.w / 2, box.h * 0.2, box.w, box.h * 0.16);
    q.fillRect(-box.w / 2, box.h * 0.62, box.w, box.h * 0.12);
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5a422c', 0.8); q.lineWidth = 1.2 * P.px;
    for (const fx of [-0.25, 0.2]) { q.beginPath(); q.moveTo(fx * box.w, 0); q.lineTo(fx * box.w, box.h); q.stroke(); }
  });
}
function paintWellStone(P) {
  const { box } = P;
  P.gradient('#b09a74', '#8a7454', 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e5638', 0.6); q.lineWidth = 0.9 * P.px;
    for (let i = 1; i < 3; i++) { const y = box.h * (i / 3); q.beginPath(); q.moveTo(-box.w / 2, y); q.lineTo(box.w / 2, y + box.h * 0.02); q.stroke(); }
  });
  // the dried-up mouth: a dark hole, no water
  P.layer((q) => { q.beginPath(); q.ellipse(0, box.h * 0.72, box.w * 0.3, box.h * 0.16, 0, 0, 7); q.fill(); }, '#2e2216', { lip: 0.4, shadow: 0.3 });
  P.marks('rivet', { color: '#7a6244', alpha: 0.3, size: 0.03, density: 1 });
}

// =================================================================================================================
export function buildDesertEdgeZone(H, rect, folk, ctx) {
  const rng = P2.rng(5100);
  const updaters = [];
  let pieces = 0;

  // ---- the banda ruins: two standing pillars + one collapsed arch wall, sandstone, x 68-78 ----------------------
  // every piece verified outside the desert ellipse (102,-60 r42x29) and the zone arch at (113,-52)
  const PILLAR_PTS = [[-0.62, 0], [0.62, 0], [0.5, 3.6], [-0.45, 3.85]];
  const PILLAR_MATS = H.printed(PILLAR_PTS, paintSandstone, { res: 0.9, cross: true });
  for (const [px, pz, pyaw, ps] of [[70, -42, 0.35, 1.1], [72.3, -41.2, 0.5, 0.85]]) {
    if (landBlocked(px, pz)) continue;
    const pil = crossCard(PILLAR_PTS, { materials: PILLAR_MATS, angle: 82 });
    H.popup(null, null, { node: pil, x: px, z: pz, yaw: pyaw, height: 3.85 * ps, scale: ps * 1.2 });
    pieces += 2;
  }
  // the collapsed arch wall: one long wall with a broken arch hole, half-fallen — leaning low
  {
    const WALL_PTS = [[-2.6, 0], [2.6, 0], [2.4, 1.9], [1.2, 2.3], [-0.4, 1.9], [-2.5, 2.2]];
    const archHole = [[-0.9, 0.2], [0.7, 0.2], [0.7, 0.9], [0.4, 1.3], [0.0, 1.45], [-0.4, 1.35], [-0.8, 1.0], [-0.9, 0.2]];
    const WALL_MATS = H.printed(WALL_PTS, paintSandstonePlain, { res: 0.9, cross: true, holes: [archHole] });
    const wall = makeCard(WALL_PTS, { materials: WALL_MATS, holes: [archHole], thickness: 0.14, edgeWidth: 0.07 });
    const wg = new THREE.Group();
    wall.rotation.z = -0.09; wall.rotation.x = 0.05;   // subsided, leaning
    wg.add(wall);
    H.popup(null, null, { node: wg, x: 76.5, z: -44, yaw: 0.55, height: 2.2 });
    pieces++;
    // two fallen blocks beside the wall — rubble reading as the collapsed half
    const BLOCK_PTS = [[-0.55, 0], [0.55, 0], [0.5, 0.55], [-0.45, 0.6]];
    const BLOCK_MATS = H.printed(BLOCK_PTS, paintSandstonePlain, { res: 0.7, cross: true });
    const bl = [];
    for (const [bx, bz, byaw] of [[74.6, -43.2, 0.9], [78.3, -44.8, 0.2], [71.5, -42.8, 1.8]]) {
      if (landBlocked(bx, bz)) continue;
      bl.push({ x: bx, z: bz, yaw: byaw, scale: 0.8 + rng() * 0.4 });
      pieces += 2;
    }
    batchCards(H, crossCard(BLOCK_PTS, { materials: BLOCK_MATS, angle: 90 }), BLOCK_MATS, bl);
  }

  // ---- the dried well at (74,-38): a stone ring mouth and the broken water wheel leaning on it ------------------
  {
    const RING_PTS = [[-0.85, 0], [0.85, 0], [0.8, 0.7], [-0.8, 0.7]];
    const RING_MATS = H.printed(RING_PTS, paintWellStone, { res: 0.9, cross: true });
    const ring = crossCard(RING_PTS, { materials: RING_MATS, angle: 90 });
    H.popup(null, null, { node: ring, x: 74, z: -38, yaw: 0.2, height: 0.7 });
    pieces += 2;
    // the broken wheel: a spoked disc card leaning against the ring, tilted off vertical
    const wheelMat = H.printed(
      [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]],
      (P) => {
        P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
        P.layer((q) => { q.beginPath(); q.arc(0, 0, 0.34, 0, 7); q.fill(); }, '#7a5a3c', { lip: 0.5, shadow: 0.3 });
        P.layer((q) => {
          for (let i = 0; i < 3; i++) {   // a spoke missing — the wheel is broken
            const a = (i * PI) / 3 + 0.4;
            q.save(); q.rotate(a); q.fillRect(-0.025, -0.3, 0.05, 0.6); q.restore();
          }
          q.beginPath(); q.arc(0, 0, 0.07, 0, 7); q.fill();
        }, '#4a3826', { lip: 0.3, shadow: 0.2 });
      }, { res: 0.8, cross: false });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), Array.isArray(wheelMat) ? wheelMat[0] : wheelMat);
    {
      const pos = wm.geometry.getAttribute('position'), uv = wm.geometry.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
    }
    const wg2 = new THREE.Group();
    wm.position.y = 0.34; wm.rotation.z = 0.5; wm.rotation.y = 0.3;
    wm.castShadow = false;
    wg2.add(wm);
    H.popup(null, null, { node: wg2, x: 74.55, z: -37.6, yaw: 0.5, height: 0.7 });
    pieces++;
  }

  // ---- the dry shrubs: 12 more scattered along the transition band, adding to the first-pass ten ----------------
  {
    const SHRUB_PTS = P2.shape.mound(P2.rng(517), { w: 0.95, h: 0.7, lobes: 6 });
    const SHRUB_MATS = H.printed(SHRUB_PTS, paintShrubDry, { res: 0.6, cross: true });
    const pl = [];
    let n = 0, guard = 0;
    while (n < 12 && guard++ < 300) {
      const x = 64 + rng() * 18, z = -48 + rng() * 14;
      if (landBlocked(x, z)) continue;
      if (Math.abs(x - 74) < 3.5 && Math.abs(z + 38) < 3.5) continue;          // clear of the well
      if (Math.abs(x - 71) < 5.5 && Math.abs(z + 42) < 4.5) continue;          // clear of the ruins
      if (pl.some((p) => Math.hypot(p.x - x, p.z - z) < 2.4)) continue;
      pl.push({ x, z, yaw: rng() * 2, scale: 0.7 + rng() * 0.5 });
      n++; pieces++;
    }
    batchFlat(H, makeCard(SHRUB_PTS, { materials: SHRUB_MATS, thickness: 0.06, edgeWidth: 0.05 }), SHRUB_MATS, pl);
  }

  // ---- the traveller's rest beside the east desert road at (62,-6) ----------------------------------------------
  {
    const REST = [62, -6];   // the spec's roadside spot — the east desert road leaves the port gate here
    // the tent: a low ridge tent, woven bands, dark door slit
    const TENT_PTS = [[-1.5, 0], [1.5, 0], [1.2, 0.5], [0.55, 1.25], [0, 1.5], [-0.55, 1.25], [-1.2, 0.5]];
    const TENT_MATS = H.printed(TENT_PTS, paintTent, { res: 0.9, cross: true });
    const tent = crossCard(TENT_PTS, { materials: TENT_MATS, angle: 74 });
    H.popup(null, null, { node: tent, x: REST[0], z: REST[1], yaw: 0.4, height: 1.5 });
    pieces += 2;
    // camel hitching posts: a rail of three posts with rope rings, batched to one mesh
    const POST_PTS = [[-0.07, 0], [0.07, 0], [0.06, 1.0], [0, 1.12], [-0.06, 1.0]];
    const POST_MATS = H.printed(POST_PTS, paintPost, { res: 0.7, cross: true });
    const posts = [];
    for (let i = 0; i < 3; i++) {
      const x = REST[0] + 2.2 + i * 0.9, z = REST[1] + 1.4 - i * 0.15;
      if (landBlocked(x, z)) continue;
      posts.push({ x, z, yaw: 0.3 + rng() * 0.2 });
      pieces++;
    }
    batchCards(H, crossCard(POST_PTS, { materials: POST_MATS, angle: 90 }), POST_MATS, posts);
    // cargo: carpet rolls and sacks stacked by the tent — one merged mesh
    const CARGO_PTS = [[-0.6, 0], [0.6, 0], [0.55, 0.5], [-0.5, 0.55]];
    const CARGO_MATS = H.printed(CARGO_PTS, paintCargo2, { res: 0.7, cross: true });
    const cargo = [];
    for (const [cx, cz, cyaw, cs] of [[-1.9, 0.9, 0.5, 1], [-1.6, 1.5, 1.1, 0.8], [1.7, -0.6, 0.1, 0.9]]) {
      const x = REST[0] + cx, z = REST[1] + cz;
      if (landBlocked(x, z)) continue;
      cargo.push({ x, z, yaw: cyaw, scale: cs });
      pieces += 2;
    }
    batchCards(H, crossCard(CARGO_PTS, { materials: CARGO_MATS, angle: 90 }), CARGO_MATS, cargo);
    // the traveller: one nomad resting by the tent
    folk.add(REST[0] + 0.9, REST[1] + 1.1, { kind: 'nomad', yaw: 2.2 });
  }

  return {
    update(dt, t) { for (const u of updaters) u(dt, t); },
    reset() {},
  };
}

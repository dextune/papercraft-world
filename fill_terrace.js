// fill_terrace.js — the cape shoulder terraces (world/plan/EAST.md H): a terraced vineyard stepping down the slope
// above the eastern cape — dry-stone terrace walls, vine rows in green grids, olive trees between the terraces —
// with the little white chapel and its bell tower standing in a walled yard at (96,31), and farmers working the rows.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { landBlocked, batchCards, batchFlat } from './fill_traffic.js';

const PI = Math.PI;

// ---- boxShared construction mechanics (copied from village.js / canal.js, re-tuned) --------------------------------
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
    right.rotation.y = Math.PI - (Math.PI / 2) * k1;
    left.rotation.y = -Math.PI + (Math.PI / 2) * k1;
    roofF.rotation.x = -(Math.PI / 2 - phi) * k2;
    roofB.rotation.x = -2 * phi * k2;
    ridge.rotation.x = -roofF.rotation.x;
  };
  g.userData.follow(1);
  return g;
}

// ---- paints ------------------------------------------------------------------------------------------------------
function paintChapelWall(P) {
  const { box } = P;
  P.gradient('#f2ead6', '#d8ccb2', 0.3); P.felt(0.5);
  // the arched doorway and two small arched windows
  P.layer((q) => {
    q.beginPath(); q.moveTo(-box.w * 0.1, 0); q.lineTo(box.w * 0.1, 0); q.lineTo(box.w * 0.1, box.h * 0.34);
    q.arc(0, box.h * 0.34, box.w * 0.1, 0, PI, true); q.closePath(); q.fill();
  }, '#4a3a2c', { lip: 0.4, shadow: 0.3 });
  for (const dx of [-0.3, 0.3]) {
    P.layer((q) => {
      q.beginPath(); q.moveTo(box.w * dx - box.w * 0.05, box.h * 0.42); q.lineTo(box.w * dx + box.w * 0.05, box.h * 0.42);
      q.lineTo(box.w * dx + box.w * 0.05, box.h * 0.56); q.arc(box.w * dx, box.h * 0.56, box.w * 0.05, 0, PI, true); q.closePath(); q.fill();
    }, '#5a6a78', { lip: 0.3, shadow: 0.2 });
  }
  P.marks('rivet', { color: '#c8bc9e', alpha: 0.3, size: 0.02, density: 1 });
}
function paintChapelGable(P) {
  const { box } = P;
  P.gradient('#f2ead6', '#ddd2b8', 0.3); P.felt(0.5);
  P.marks('rivet', { color: '#c8bc9e', alpha: 0.3, size: 0.02, density: 1 });
}
function paintTowerWall(P) {
  const { box } = P;
  P.gradient('#f2ead6', '#d8ccb2', 0.3); P.felt(0.5);
  // the belfry opening near the top, the dark bell silhouette inside
  P.layer((q) => {
    q.beginPath(); q.moveTo(-box.w * 0.16, box.h * 0.62); q.lineTo(box.w * 0.16, box.h * 0.62); q.lineTo(box.w * 0.16, box.h * 0.82);
    q.arc(0, box.h * 0.82, box.w * 0.16, 0, PI, true); q.closePath(); q.fill();
  }, '#3c342c', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => {
    q.beginPath(); q.moveTo(-box.w * 0.07, box.h * 0.78); q.quadraticCurveTo(0, box.h * 0.64, box.w * 0.07, box.h * 0.78);
    q.lineTo(box.w * 0.05, box.h * 0.8); q.lineTo(-box.w * 0.05, box.h * 0.8); q.closePath(); q.fill();
  }, '#2e2a24', { lip: 0.2, shadow: 0 });
  P.marks('rivet', { color: '#c8bc9e', alpha: 0.3, size: 0.02, density: 1 });
}
function paintTerracotta(P) {
  const { box } = P;
  P.gradient('#b06a44', '#8a4a30', 0.35); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 1.4; q.strokeStyle = P2.rgba('#6e3822', 0.6);
    for (let i = 1; i < 5; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.2); q.lineTo(box.w / 2, box.h * i * 0.2); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
}
function paintWallStone(P) {
  const { box } = P;
  P.gradient('#9a9484', '#746e62', 0.3); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 1.3; q.strokeStyle = P2.rgba('#5c584e', 0.65);
    q.beginPath(); q.moveTo(-box.w / 2, box.h * 0.5); q.lineTo(box.w / 2, box.h * 0.5); q.stroke();
    for (let i = 0; i < 4; i++) {
      const x0 = -box.w / 2 + (i + 0.5) * box.w / 4;
      q.beginPath(); q.moveTo(x0, i % 2 ? box.h * 0.5 : 0); q.lineTo(x0, i % 2 ? box.h : box.h * 0.5); q.stroke();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // the coping stones along the top
  P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.9, box.w, box.h * 0.1); }, '#b0aa98', { lip: 0.3, shadow: 0.2 });
  P.marks('rivet', { color: '#5c584e', alpha: 0.35, size: 0.02, density: 1.2 });
}
function paintVineRow(P) {
  const { box } = P;
  P.gradient('#7aa860', '#5e8a4c', 0.35); P.felt(0.55);
  // leaf scallops along the top edge and grape dots hanging beneath
  P.layer((q) => {
    for (let i = 0; i < 6; i++) {
      const x0 = -box.w * 0.42 + i * box.w * 0.17;
      q.beginPath(); q.ellipse(x0, box.h * (0.72 + (i % 2) * 0.12), box.w * 0.09, box.h * 0.2, (i % 2 ? 0.3 : -0.3), 0, 7); q.fill();
    }
  }, '#6e8c50', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => {
    for (let i = 0; i < 5; i++) {
      const x0 = -box.w * 0.36 + i * box.w * 0.18;
      q.beginPath(); q.arc(x0, box.h * 0.34, box.w * 0.028, 0, 7); q.fill();
      q.beginPath(); q.arc(x0 + box.w * 0.03, box.h * 0.28, box.w * 0.024, 0, 7); q.fill();
    }
  }, '#5a3c5e', { lip: 0.25, shadow: 0.15 });
  // the stake posts the vines are tied to
  P.layer((q) => {
    for (const dx of [-0.44, 0, 0.44]) q.fillRect(dx * box.w - 1, 0, 2, box.h * 0.95);
  }, '#6a5238', { lip: 0.2, shadow: 0.15 });
  P.marks('rivet', { color: '#3c5028', alpha: 0.3, size: 0.02, density: 1 });
}
function paintOlive(P) {
  const { box } = P;
  P.gradient('#8a9678', '#687a58', 0.35); P.felt(0.55);
  // the silvery underside flashing through in drifts
  P.layer((q) => {
    for (let i = 0; i < 7; i++) {
      const a = i * 1.1;
      q.beginPath(); q.ellipse(Math.cos(a) * box.w * 0.25, box.h * 0.55 + Math.sin(a * 1.7) * box.h * 0.2, box.w * 0.1, box.h * 0.09, a, 0, 7); q.fill();
    }
  }, '#a8b49a', { lip: 0.25, shadow: 0.1 });
  // the gnarled trunk
  P.layer((q) => {
    q.beginPath(); q.moveTo(-box.w * 0.06, 0); q.quadraticCurveTo(-box.w * 0.1, box.h * 0.2, 0, box.h * 0.3);
    q.quadraticCurveTo(box.w * 0.06, box.h * 0.18, box.w * 0.05, 0); q.closePath(); q.fill();
  }, '#6a5238', { lip: 0.3, shadow: 0.2 });
  P.marks('rivet', { color: '#54634a', alpha: 0.3, size: 0.02, density: 1 });
}
function paintBasket(P) {
  const { box } = P;
  P.gradient('#b8926a', '#8a6a48', 0.4); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 1.2; q.strokeStyle = P2.rgba('#5a422c', 0.7);
    for (let i = 1; i < 3; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i / 3); q.lineTo(box.w / 2, box.h * i / 3); q.stroke(); }
    q.beginPath(); q.arc(0, box.h * 0.95, box.w * 0.3, PI, 0); q.stroke();
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // heaped grapes inside
  P.layer((q) => { q.beginPath(); q.ellipse(0, box.h * 0.9, box.w * 0.32, box.h * 0.14, 0, 0, 7); q.fill(); }, '#5a3c5e', { lip: 0.3, shadow: 0.2 });
}

// =================================================================================================================
export function buildTerraceZone(H, rect, folk, ctx) {
  const rng = P2.rng(5500);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  let pieces = 0;

  // ---- the terraces: five dry-stone walls stepping down the shoulder toward the sea ---------------------------------
  // the slope runs east-west along x 78..104; each terrace a level shelf, vines in rows on each shelf.
  const WALLP = [[-3.8, 0], [3.8, 0], [3.8, 0.75], [-3.8, 0.75]];
  const WALL_MATS = H.printed(WALLP, paintWallStone, { res: 0.7, cross: true });
  const VINE_PTS = P2.shape.mound(P2.rng(83), { w: 3.0, h: 1.0, lobes: 6 });
  const VINE_MATS = H.printed(VINE_PTS, paintVineRow, { res: 0.8, cross: true });
  // terrace shelves: [z of the wall, x west end, x east end]; the shoulder drops southward (higher z = downhill)
  const terraces = [
    { z: 22.5, x0: 80, x1: 100 },
    { z: 25.5, x0: 79, x1: 103 },
    { z: 28.5, x0: 78.5, x1: 101 },
    { z: 31.5, x0: 80, x1: 97 },
    { z: 34.2, x0: 82, x1: 94 },
  ];
  const wallPl = [], vinePl = [];
  for (const [ti, tr] of terraces.entries()) {
    // the wall itself, in two or three segments following the slope with a slight yaw wander
    const len = tr.x1 - tr.x0, nseg = Math.max(2, Math.round(len / 8));
    for (let s = 0; s < nseg; s++) {
      const x = tr.x0 + (s + 0.5) * (len / nseg);
      const z = tr.z + Math.sin(x * 0.3) * 0.4;
      if (landBlocked(x, z)) continue;
      wallPl.push({ x, z, yaw: (rng() - 0.5) * 0.14 });
      pieces++;
    }
    // vine rows on the shelf above the wall: rows of green mound cards in a rough grid
    for (let r = 0; r < 2; r++) {
      const zr = tr.z - 1.3 - r * 1.1;
      const nv = Math.floor(len / 4.2);
      for (let v = 0; v < nv; v++) {
        const x = tr.x0 + 1.6 + v * (len - 3) / Math.max(1, nv - 1);
        if (landBlocked(x, zr)) continue;
        // leave gaps for the olive trees and the zigzag path
        if (rng() < 0.16) continue;
        vinePl.push({ x, z: zr, yaw: (rng() - 0.5) * 0.2, scale: 0.85 + rng() * 0.3 });
        pieces++;
      }
    }
  }
  // terrace walls and vine rows each merge into ONE mesh (the draw-call budget — dozens of identical small pieces)
  batchFlat(H, makeCard(WALLP, { materials: WALL_MATS, thickness: 0.08, edgeWidth: 0.05 }), WALL_MATS, wallPl);
  batchFlat(H, makeCard(VINE_PTS, { materials: VINE_MATS, thickness: 0.06, edgeWidth: 0.05 }), VINE_MATS, vinePl);

  // ---- the olive trees: round silvery canopies standing between the terraces — one merged mesh -----------------------
  const OLIVE_PTS = [];
  for (let i = 0; i <= 12; i++) { const a = PI * i / 12; OLIVE_PTS.push([-Math.cos(a) * 1.15, 0.55 + Math.sin(a) * 1.5]); }
  const OLIVE_MATS = H.printed(OLIVE_PTS, paintOlive, { res: 0.8, cross: true });
  const olivePl = [];
  for (const [ox, oz, osc] of [[81, 24, 0.9], [88, 23.8, 1.1], [97, 26.8, 1], [83.5, 27.6, 0.85], [92, 30, 1.05], [99.5, 24.2, 0.9], [86, 33.2, 0.95]]) {
    if (landBlocked(ox, oz)) continue;
    olivePl.push({ x: ox, z: oz, yaw: rng() * 2, scale: osc });
    pieces += 2;
  }
  batchFlat(H, makeCard(OLIVE_PTS, { materials: OLIVE_MATS, thickness: 0.07, edgeWidth: 0.05 }), OLIVE_MATS, olivePl);


  // ---- the chapel at (96,31): white walls, a terracotta roof, the bell tower, a walled yard ------------------------------
  {
    const cx = 96, cz = 31;
    const nave = boxShared({
      w: 3.0, d: 4.2, wallH: 2.0, roofH: 1.0, paper: H.paper, seed: seed(),
      paints: { front: paintChapelWall, gable: paintChapelGable, roof: paintTerracotta },
      print: { ...H.cardOpts(cx, cz), pxPerUnit: 26 }, cacheKey: 'chapel',
    });
    H.popup(null, null, { node: nave, x: cx - 1.4, z: cz + 1.2, yaw: -0.35, height: 3.0, level: true });
    pieces += 2;
    // the bell tower beside the nave: a slim tall box with the bell in its belfry, a pyramid cap
    const tower = boxShared({
      w: 1.3, d: 1.3, wallH: 3.6, roofH: 0.9, overhang: 0.12, paper: H.paper, seed: seed(),
      paints: { front: paintTowerWall, gable: paintTowerWall, roof: paintTerracotta },
      print: { ...H.cardOpts(cx, cz), pxPerUnit: 26 }, cacheKey: 'btower',
    });
    H.popup(null, null, { node: tower, x: cx + 1.6, z: cz - 0.4, yaw: -0.35, height: 4.5, level: true });
    pieces += 2;
    // the walled yard: low stone walls round three sides, open toward the sea view — merged into one mesh
    const YARD_PTS = [[-2.6, 0], [2.6, 0], [2.6, 0.6], [-2.6, 0.6]];
    const YARD_MATS = H.printed(YARD_PTS, paintWallStone, { res: 0.7, cross: true });
    const yardPl = [];
    for (const [yx, yz, yyaw] of [[cx + 0.2, cz - 3.2, 0], [cx - 3.2, cz - 0.4, PI / 2], [cx + 3.4, cz + 0.2, -PI / 2], [cx - 1.6, cz + 3.4, PI + 0.2]]) {
      if (landBlocked(yx, yz)) continue;
      yardPl.push({ x: yx, z: yz, yaw: yyaw - 0.35 });
      pieces++;
    }
    batchFlat(H, makeCard(YARD_PTS, { materials: YARD_MATS, thickness: 0.07, edgeWidth: 0.05 }), YARD_MATS, yardPl);
    // the chapel keeper in the yard
    folk.add(cx + 0.6, cz - 1.6, { kind: 'monk', yaw: 2.2 });
  }

  // ---- the farmers working the rows, with grape baskets at their feet --------------------------------------------------
  const BASKET_PTS = P2.shape.mound(P2.rng(29), { w: 0.55, h: 0.4, lobes: 4 });
  const BASKET_MATS = H.printed(BASKET_PTS, paintBasket, { res: 0.7, cross: true });
  const basketPl = [];
  for (const [fx, fz, fyaw] of [[84, 24.2, 0.4], [92.5, 27, -0.8], [87.5, 30.2, 2.4]]) {
    if (landBlocked(fx, fz)) continue;
    folk.add(fx, fz, { kind: 'herder', yaw: fyaw });
    basketPl.push({ x: fx + 0.6, z: fz + 0.4, yaw: rng() * 2 });
    pieces++;
  }
  batchCards(H, crossCard(BASKET_PTS, { materials: BASKET_MATS, angle: 90 }), BASKET_MATS, basketPl);
  // one farmer walks the zigzag path down toward the cape road
  folk.add(0, 0, { kind: 'herder', path: { pts: [[94, 28.5], [90, 27], [93, 24.5], [88.5, 23]], speed: 0.85, pause: 2.4 } });

  H.spots.terrace = [[92, 1, 27], [92, 0.5, 27]];      // capture look target: the terraces and chapel

  return {
    update(dt, t) {},
    reset() {},
    stats: { pieces, folk: 5 },
  };
}

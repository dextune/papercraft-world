// village.js — the settled heartland: one continuous countryside strung along the cart-track roads printed into
// the map. Small hamlets of lit cottages on the road network, cone trees clumped at the villages and scattered
// over the plains, haystacks and garden strips, two windmills turning slowly, and villagers walking the roads
// between the hamlets. Self-contained per ZONES.md: the boxShared mechanics are copied from chapters/08_canal
// (via zone_port.js) and re-tuned smaller for the 100+ unit camera distance.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { ROADS, coastAt } from './map.js';

const lerp = (a, b, t) => a + (b - a) * t;

// ---- shared-print construction mechanics (boxShared verbatim from canal.js) -----------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------
// paints: cottage walls (lit warm windows), thatch and turf roofs, the tree, the haystack, the windmill
// -----------------------------------------------------------------------------------------------------------------
const cotPaint = (tone, litShare) => (P) => {
  const { box } = P;
  P.gradient(P2.mix('#8a7258', tone, 0.3), P2.mix('#5e4c3a', tone, 0.3), 0.1); P.felt(0.5);
  P.marks('brick', { color: '#453826', alpha: 0.3, size: 0.07, width: 1.0, density: 0.9 });
  // a door and two windows; one window lit warm (glow channel)
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.4, box.y0 + box.h * 0.05, box.w * 0.2, box.h * 0.5); }, '#3a2c1a', { lip: 0.4, shadow: 0.5 });
  P.draw((q) => {
    q.fillStyle = '#2a1e14';
    q.fillRect(box.x0 + box.w * 0.1 - 0.02, box.y0 + box.h * 0.3 - 0.02, box.w * 0.2 + 0.04, box.h * 0.3 + 0.04);
    q.fillRect(box.x0 + box.w * 0.72 - 0.02, box.y0 + box.h * 0.3 - 0.02, box.w * 0.2 + 0.04, box.h * 0.3 + 0.04);
  });
  P.layer((q) => {
    q.fillRect(box.x0 + box.w * 0.1, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3);
    if (litShare < 0.5) q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3);
  }, '#26323e', { lip: 0.3, shadow: 0.4 });
  if (litShare >= 0.5) {
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3); }, '#ffd9a0', { lip: 0.3, shadow: 0.4 });
    P.glow((q) => { q.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.3); });
  }
  P.marks('dab', { color: '#2e2418', alpha: 0.2, size: 0.05, density: 0.6 });
  P.innerShade('#241c12', { alpha: 0.24, blurPx: 5 });
};
function paintCotGable(P) {
  const { box } = P;
  P.gradient('#7c644c', '#56452f', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#3e3222', alpha: 0.3, size: 0.07, width: 1.0, density: 0.8 });
  P.innerShade('#241c12', { alpha: 0.24, blurPx: 5 });
}
function paintThatch(P) {
  const { box } = P;
  P.gradient('#8a7040', '#5e4a28', 0.25); P.felt(0.6);
  P.marks('hatch', { color: '#46361c', alpha: 0.45, size: 0.09, angle: 0.5, width: 1.1, density: 1.1 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.12); }, '#c8b8a0', { lip: 0.4, shadow: 0.3, rim: 0, alpha: 0.4 });
  P.innerShade('#2e2410', { alpha: 0.26, blurPx: 5 });
}
function paintTree(P) {   // the roadside cone tree: layered green scallops over a short trunk strip
  const { box } = P;
  P.gradient('#4e6b3c', '#2e4626', 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 - 1, box.w * 0.16, box.h * 0.22); }, '#4a3524', { lip: 0.2, shadow: 0.3, rim: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6b8a4e', 0.55); q.lineWidth = 1.4 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const y = box.y0 + box.h * (0.3 + i * 0.15), w = box.w * (0.4 - i * 0.05);
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.5 - w, y); q.quadraticCurveTo(box.x0 + box.w * 0.5, y - box.h * 0.05, box.x0 + box.w * 0.5 + w, y); q.stroke();
    }
  });
  P.marks('dab', { color: '#223a1c', alpha: 0.35, size: 0.06, density: 0.9 });
  P.marks('dab', { color: '#7c9a5a', alpha: 0.25, size: 0.05, density: 0.6, region: { x0: box.x0 + box.w * 0.3, x1: box.x1, y0: box.y0 + box.h * 0.3, y1: box.y1 } });
  P.innerShade('#16240f', { alpha: 0.28, blurPx: 5 });
}
function paintHay(P) {   // the haystack: warm gold cone with banding
  const { box } = P;
  P.gradient('#c8a04e', '#8a6a30', 0.25); P.felt(0.55);
  P.marks('hatch', { color: '#6e5222', alpha: 0.4, size: 0.08, angle: 0.35, width: 1.0, density: 1.1 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5e441a', 0.5); q.lineWidth = 1.2 * P.px;
    q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.55); q.lineTo(box.x1, box.y0 + box.h * 0.55); q.stroke();
  });
  P.innerShade('#4a3410', { alpha: 0.26, blurPx: 5 });
}
function paintMillTower(P) {
  const { box } = P;
  P.gradient('#9a8a70', '#6e5f4c', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#4e4234', alpha: 0.35, size: 0.07, width: 1.0, density: 1.0 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.6, box.w * 0.28, box.h * 0.28); }, '#ffd9a0', { lip: 0.4, shadow: 0.5 });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.6, box.w * 0.28, box.h * 0.28); });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.38, box.y0 - 1, box.w * 0.24, box.h * 0.3 + 1); }, '#3a2c1a', { lip: 0.4, shadow: 0.5 });
  P.innerShade('#241c12', { alpha: 0.26, blurPx: 5 });
}
function paintMillSail(P) {
  const { box } = P;
  P.gradient('#e8dcc2', '#c8b294', 0.2); P.felt(0.45);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#7a6248', 0.7); q.lineWidth = 1.6 * P.px;
    q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.5); q.lineTo(box.x1, box.y0 + box.h * 0.5); q.stroke();
    for (let x = box.x0 + box.w / 4; x < box.x1; x += box.w / 4) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
  });
  P.innerShade('#5e4a30', { alpha: 0.22, blurPx: 4 });
}
function paintGarden(P) {   // a little garden strip: tilled rows with green shoots
  const { box } = P;
  P.gradient('#5e4630', '#463420', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6b8a4e', 0.8); q.lineWidth = 2.0 * P.px; q.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const y = box.y0 + box.h * (0.15 + i * 0.23);
      q.beginPath(); q.moveTo(box.x0 + box.w * 0.06, y); q.lineTo(box.x1 - box.w * 0.06, y); q.stroke();
    }
  });
  P.innerShade('#241a0c', { alpha: 0.2, blurPx: 4 });
}
function paintPile(P) {   // the woodpile: stacked log ends
  const { box } = P;
  P.gradient('#7a5c3e', '#543e28', 0.15); P.felt(0.5);
  P.draw((q) => {
    q.fillStyle = '#c8a878';
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
      const x = box.x0 + box.w * (0.14 + 0.24 * (i + row * 0.5)), y = box.y0 + box.h * (0.2 + row * 0.27);
      q.beginPath(); q.arc(x, y, box.w * 0.08, 0, 7); q.fill();
      q.strokeStyle = '#543e28'; q.lineWidth = 1.0 * P.px; q.stroke();
    }
  });
  P.innerShade('#241a0c', { alpha: 0.26, blurPx: 4 });
}

// =================================================================================================================
export function buildVillageZone(H, rect, folk, ctx) {
  const rng = P2.rng(9100);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const scene = H.scene;
  const PI = Math.PI;

  // ---- exclusion tests: keep everything off other zones' terrain and off the water ----------------------------------
  const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
  function blocked(x, z) {
    if (z > coastAt(x) - 1.5) return true;                                  // the sea and the surf line: nothing in the water
    if (inEllipse(x, z, 54, -8, 34, 27)) return true;                       // the port stone blob
    if (inEllipse(x, z, -98, -62, 46, 30)) return true;                     // the ice shelf
    if (inEllipse(x, z, 102, -60, 42, 29)) return true;                     // the desert
    if (inEllipse(x, z, -8, -68, 46, 26)) return true;                      // the train valley
    if (x > 41 && x < 49.5 && z > -31 && z < 9) return true;                // the canal cut
    if (inEllipse(x, z, 122, -2, 19, 21)) return true;                      // the volcano cape rock
    return false;
  }

  // distance from a point to a polyline (for road-hugging placement)
  function roadDist(x, z) {
    let best = 1e9;
    for (const road of ROADS) {
      for (let i = 0; i < road.length - 1; i++) {
        const [ax, az] = road[i], [bx, bz] = road[i + 1];
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
        best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)));
      }
    }
    return best;
  }

  // ---- the trees: cone silhouette cross-cards, one shared print ------------------------------------------------------
  const treeSpots = [];
  const trySpot = (x, z) => { if (!blocked(x, z) && !treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 2.2)) treeSpots.push([x, z]); };
  // clumps along the roads
  let guard = 0;
  while (treeSpots.length < 26 && guard++ < 900) {
    const road = ROADS[Math.floor(rng() * 3)];   // the three inland roads, not the cape road
    const seg = road[Math.floor(rng() * (road.length - 1))];
    const nx = seg[0] + (rng() - 0.5) * 8, nz = seg[1] + (rng() - 0.5) * 7;
    if (roadDist(nx, nz) < 8) trySpot(nx, nz);
  }
  // loose scatter over the plains
  guard = 0;
  while (treeSpots.length < 44 && guard++ < 1400) {
    trySpot(-95 + rng() * 160, -54 + rng() * 64);
  }
  const TREE_PTS = [[-1.15, 0.55], [1.15, 0.55], [0.55, 2.1], [0.3, 2.9], [0, 3.9], [-0.3, 2.9], [-0.55, 2.1]];
  const TREE_MATS = H.printed(TREE_PTS, paintTree, { res: 0.7, cross: true });
  for (const [tx, tz] of treeSpots) {
    const node = crossCard(TREE_PTS, { materials: TREE_MATS, angle: 80 + rng() * 20 });
    const sc = 0.75 + rng() * 0.55;
    node.scale.setScalar(sc);
    H.popup(null, null, { node, x: tx, z: tz, height: 3.9 * sc, sway: 0.16 });
  }

  // ---- the hamlets on the road network ------------------------------------------------------------------------------
  // [cx, cz, houses, tone] — sitting right on the tracks: west road hamlets, the junction, one on the desert road
  const HAMLETS = [
    [-48, -38, 3, '#6e5640'], [-14, -22, 4, '#7a5c44'], [2, -14, 3, '#68513e'], [22, -8, 2, '#74604a'], [86, -30, 3, '#8a6a4a'],
  ];
  const cotClasses = [
    { ck: 'vcA', w: 3.4, d: 2.6, wallH: 1.9, roofH: 1.2, lit: 0.6 },
    { ck: 'vcB', w: 2.9, d: 2.3, wallH: 1.7, roofH: 1.0, lit: 0.3 },
  ];
  let pieces = treeSpots.length;
  const HAY_PTS = P2.shape.mound(P2.rng(33), { w: 1.6, h: 1.0, lobes: 5 });
  const HAY_MATS = H.printed(HAY_PTS, paintHay, { res: 0.7, cross: true });
  for (const [hx, hz, n, tone] of HAMLETS) {
    for (let i = 0; i < n; i++) {
      const k = i % 2;
      const cc = cotClasses[k];
      // cottages face the road: jittered around the hamlet centre, yawed gently
      const a = (i / n) * PI * 1.5 + rng() * 0.5;
      const x = hx + Math.cos(a) * (2.6 + rng() * 1.6), z = hz + Math.sin(a) * (1.8 + rng() * 1.4);
      if (blocked(x, z)) continue;
      const node = boxShared({
        w: cc.w, d: cc.d, wallH: cc.wallH, roofH: cc.roofH, paper: H.paper, seed: seed(),
        paints: { front: cotPaint(tone, cc.lit), gable: paintCotGable, roof: paintThatch },
        print: { ...H.cardOpts(x, z), pxPerUnit: 24 }, cacheKey: cc.ck,
      });
      H.popup(null, null, { node, x, z, yaw: rng() * 0.8 - 0.4 + (rng() < 0.5 ? 0 : PI), height: cc.wallH + cc.roofH, level: true });
      H.glowing(node);
      pieces++;
    }
    // a haystack and a garden strip beside each hamlet
    const gx = hx + 3 + rng() * 2, gz = hz + 2 + rng() * 1.5;
    if (!blocked(gx, gz)) {
      const hay = crossCard(HAY_PTS, { materials: HAY_MATS, angle: 90 });
      H.popup(null, null, { node: hay, x: gx, z: gz, yaw: rng() * 2, height: 1.0, sway: 0.05 });
      pieces++;
    }
    const jx = hx - 3.5 - rng(), jz = hz + 1.5;
    if (!blocked(jx, jz)) {
      const G_PTS = [[-1.6, 0], [1.6, 0], [1.6, 1.2], [-1.6, 1.2]];
      const m = makeCard(G_PTS, { paint: paintGarden, paper: H.paper, seed: seed(), thickness: 0.04, edgeWidth: 0.04, pxPerUnit: 24, effects: 1 });
      m.rotation.x = -PI / 2;
      const g = new THREE.Group(); g.add(m);
      g.position.set(jx, 0.04, jz);
      g.rotation.y = rng() * PI;
      scene.add(g);
      pieces++;
    }
  }
  // two woodpiles at the bigger hamlets
  const PILE_PTS = P2.shape.mound(P2.rng(44), { w: 1.3, h: 0.7, lobes: 4 });
  const PILE_MATS = H.printed(PILE_PTS, paintPile, { res: 0.7, cross: true });
  for (const [px, pz] of [[-15.5, -19.5], [87.5, -27.5]]) {
    if (blocked(px, pz)) continue;
    const pile = crossCard(PILE_PTS, { materials: PILE_MATS, angle: 90 });
    H.popup(null, null, { node: pile, x: px, z: pz, yaw: rng() * 2, height: 0.7, sway: 0.04 });
    pieces++;
  }

  // ---- two windmills on the open plains, sails turning slowly ---------------------------------------------------------
  const mills = [];
  const SAIL_PTS = [[-0.45, 0], [0.45, 0], [0.4, 2.6], [-0.4, 2.6]];
  const SAIL_MATS = H.printed(SAIL_PTS, paintMillSail, { res: 0.8 });
  for (const [mx, mz, myaw] of [[-34, -44, 0.4], [44, -34, -0.5]]) {
    if (blocked(mx, mz)) continue;
    const tower = boxShared({
      w: 2.0, d: 1.8, wallH: 3.2, roofH: 1.1, paper: H.paper, seed: seed(),
      paints: { front: paintMillTower, gable: paintMillTower, roof: paintThatch },
      print: { ...H.cardOpts(mx, mz), pxPerUnit: 26 }, cacheKey: 'vmill',
    });
    const g = new THREE.Group();
    g.add(tower);
    // the sail cross: four lattice sails on a horizontal axle at the tower top, spinning in update
    const rotor = new THREE.Group();
    for (let s2 = 0; s2 < 4; s2++) {
      const sail = makeCard(SAIL_PTS, { materials: SAIL_MATS, thickness: 0.05, edgeWidth: 0.04 });
      const arm = new THREE.Group();
      sail.position.y = 0.3;
      arm.add(sail);
      arm.rotation.z = s2 * PI / 2;
      rotor.add(arm);
    }
    rotor.position.set(0, 4.1, -1.15);
    g.add(rotor);
    H.popup(null, null, { node: g, x: mx, z: mz, yaw: myaw, height: 6.8, level: true });
    H.glowing(g);
    mills.push({ rotor, speed: 0.5 + rng() * 0.25, phase: rng() * 7 });
    pieces += 2;
  }

  // ---- villagers walking the roads ------------------------------------------------------------------------------------
  // walkers follow subsequences of the printed tracks; a few walk the long west road end to end
  const west = ROADS[0], valley = ROADS[1], east = ROADS[2], cape = ROADS[3];
  const sub = (road, i0, i1) => road.slice(i0, i1 + 1).map(([x, z]) => [x + (rng() - 0.5) * 0.7, z + (rng() - 0.5) * 0.7]);
  const walkers = [
    { pts: sub(west, 3, 7), speed: 1.5, kind: 'town' },      // between the west hamlets and the city gate
    { pts: sub(west, 3, 7), speed: 1.3, kind: 'town' },
    { pts: sub(west, 0, 4), speed: 1.6, kind: 'town' },      // the ice-margin run
    { pts: sub(west, 1, 5), speed: 1.4, kind: 'town' },
    { pts: sub(west, 4, 8), speed: 1.7, kind: 'town' },      // the long walk home
    { pts: sub(west, 2, 6), speed: 1.2, kind: 'town' },
    { pts: sub(valley, 0, 5), speed: 1.5, kind: 'town' },    // the valley-mouth junction road
    { pts: sub(valley, 0, 5), speed: 1.3, kind: 'town' },
    { pts: sub(east, 0, 4), speed: 1.5, kind: 'robed' },     // out the desert road
    { pts: sub(east, 1, 4), speed: 1.4, kind: 'robed' },
    { pts: sub(east, 0, 2), speed: 1.6, kind: 'town' },
    { pts: sub(cape, 0, 3), speed: 1.5, kind: 'town' },      // round the inlet toward the cape
    { pts: sub(west, 5, 8), speed: 1.9, kind: 'child' },     // a running child on the last mile
    { pts: sub(west, 0, 8), speed: 2.0, kind: 'town' },      // the full west road, end to end
  ];
  for (const w of walkers) {
    folk.add(0, 0, { kind: w.kind, path: { pts: w.pts, speed: w.speed, pause: 0.6 + rng() * 1.0 } });
  }
  // a few standers at the hamlet doors
  for (const [hx, hz, n] of HAMLETS) {
    folk.add(hx + 1.5, hz + 1.2, { kind: 'town', yaw: rng() * 6.3 });
    if (n > 2) folk.add(hx - 1.8, hz - 0.8, { kind: rng() < 0.4 ? 'child' : 'town', yaw: rng() * 6.3 });
  }

  function update(dt, t) {
    for (const m of mills) m.rotor.rotation.z = t * m.speed + m.phase;
  }

  H.spots.hamlet = [[-14, 1.5, -22], [-14, 0.5, -22]];   // capture look target: the middle west-road hamlet

  return {
    update,
    reset() {},
    stats: { pieces, trees: treeSpots.length, folk: walkers.length },
  };
}

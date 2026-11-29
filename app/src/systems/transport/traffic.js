import { batchCards, stripShadows } from '../../shared/rendering/card-batch.js';
import { makeRider } from '../../assets/vehicles/rider.js';
import { follower } from './polyline-follower.js';
import { landBlocked } from '../../world/terrain.js';
// fill_traffic.js — the cross-map traffic and wildlife layer (world/plan/SYSTEMS.md S2+S3, EAST pack): a peddler
// caravan of two carts working the full west road, an envoy party of riders and a cart round the cape road, farmer
// folk commuting between pasture and market, and the wildlife — rabbits in the pasture, a fox on the steppe edge,
// crows at the west pasture. Also the pilgrim layer (plan EAST P): three pilgrims walking the whole pilgrim road
// end to end, three roadside shrines with faint candle glow, and marker stones along the way.
// Exports the shared rider card + polyline follower used by fill_steppe.js and fill_outskirts.js.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { ROADS, PILGRIM_PATH, coastAt } from '../../world/map.js';
import { makeFauna } from '../../assets/fauna/fauna.js';
import { makeCart } from '../../assets/vehicles/cart.js';
import { smokePlume, flap } from '../../shared/animation/paper-effects.js';

const PI = Math.PI;

function paintFox(P) {
  const { box } = P, u = box.w;
  P.gradient('#b5643a', '#8a4a2c', 0.3); P.felt(0.5);
  P.layer((q) => { q.beginPath(); q.ellipse(u * 0.36, box.h * 0.6, u * 0.13, box.h * 0.14, -0.1, 0, 7); q.fill(); }, '#a85832', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => {
    for (const lx of [-u * 0.24, -u * 0.08, u * 0.1, u * 0.24]) q.fillRect(lx - u * 0.03, 0, u * 0.055, box.h * 0.3);
  }, '#4a3020', { lip: 0.3, shadow: 0.2 });
  // pointed ears
  P.layer((q) => {
    for (const s of [0, 1]) { q.beginPath(); q.moveTo(u * (0.3 + s * 0.1), box.h * 0.72); q.lineTo(u * (0.28 + s * 0.1), box.h * 0.98); q.lineTo(u * (0.38 + s * 0.1), box.h * 0.78); q.closePath(); q.fill(); }
  }, '#8a4a2c', { lip: 0.3, shadow: 0.2 });
  // the big tail with its white tip
  P.layer((q) => { q.beginPath(); q.ellipse(-u * 0.36, box.h * 0.55, u * 0.14, box.h * 0.13, 0.5, 0, 7); q.fill(); }, '#b5643a', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.ellipse(-u * 0.45, box.h * 0.66, u * 0.055, box.h * 0.07, 0.5, 0, 7); q.fill(); }, '#f2ead8', { lip: 0.25, shadow: 0.1 });
  P.layer((q) => { q.beginPath(); q.arc(u * 0.42, box.h * 0.64, u * 0.024, 0, 7); q.fill(); }, '#1d1a16', { lip: 0.2, shadow: 0 });
}
const FOX_PTS = [[-0.55, 0], [0.55, 0], [0.55, 0.75], [-0.55, 0.75]];

// ---- the roadside shrine: a tiny gabled house-shape cross, a candle glowing inside the niche -------------------
function paintShrine(P) {
  const { box } = P;
  P.gradient('#b0a894', '#8a8474', 0.3); P.felt(0.5);
  // the little tiled roof cap
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w * 0.52, box.h * 0.62); q.lineTo(0, box.h); q.lineTo(box.w * 0.52, box.h * 0.62); q.closePath(); q.fill(); }, '#6e4a38', { lip: 0.5, shadow: 0.4 });
  P.layer((q) => {
    for (let i = 0; i < 3; i++) { q.beginPath(); q.moveTo(-box.w * 0.4 + i * box.w * 0.27, box.h * 0.68); q.lineTo(-box.w * 0.28 + i * box.w * 0.27, box.h * 0.68); q.lineWidth = 1.5; q.stroke(); }
  }, '#543828', { lip: 0.2, shadow: 0.1 });
  // the dark niche with the candle flame in it
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w * 0.2, box.h * 0.12); q.lineTo(box.w * 0.2, box.h * 0.12); q.lineTo(box.w * 0.2, box.h * 0.42); q.arc(0, box.h * 0.42, box.w * 0.2, 0, PI, true); q.closePath(); q.fill(); }, '#2e2a24', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.ellipse(0, box.h * 0.3, box.w * 0.05, box.h * 0.07, 0, 0, 7); q.fill(); }, '#ffd9a0', { lip: 0.3, shadow: 0 });
  P.layer((q) => { q.fillRect(-box.w * 0.02, box.h * 0.12, box.w * 0.04, box.h * 0.14); }, '#f2ead8', { lip: 0.2, shadow: 0.1 });
  P.marks('rivet', { color: '#524e44', alpha: 0.3, size: 0.02, density: 1 });
}
const SHRINE_PTS = [[-0.7, 0], [0.7, 0], [0.7, 0.95], [0, 1.5], [-0.7, 0.95]];

// a small grey marker stone (also used for the pilgrim road): a low mound cross
function paintMarkStone(P) {
  const { box } = P;
  P.gradient('#9a9484', '#6c6a60', 0.3); P.felt(0.5);
  P.layer((q) => { q.fillRect(-box.w * 0.3, box.h * 0.35, box.w * 0.6, box.h * 0.05); }, '#6c6a60', { lip: 0.2, shadow: 0.1 });
  P.marks('rivet', { color: '#524e44', alpha: 0.35, size: 0.025, density: 1 });
}

// =================================================================================================================
export function buildTrafficZone(H, rect, folk, ctx) {
  const rng = P2.rng(7700);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  let pieces = 0;
  const movers = [];       // { fol, obj, wheels, bob }

  // ---- S3.1 the peddler caravan: two carts working the full west road end to end --------------------------------
  const west = ROADS[0];   // [-92,-54] .. [38,-4] — the longest track on the map
  const cartDefs = [
    { u0: 0.15, hay: true, scale: 1.1, speed: 1.05 },
    { u0: 0.62, hay: false, scale: 1.0, speed: 1.05 },
  ];
  for (const cd of cartDefs) {
    const cart = makeCart(H, { x: 0, z: 0, hay: cd.hay, scale: cd.scale });
    const fol = follower(west, { speed: cd.speed, pause: 2.5, u0: cd.u0 });
    movers.push({ fol, obj: cart.group, wheels: cart.wheels, spin: 1 / 0.34, bob: 0 });
    stripShadows(cart.group);
    pieces += 4;
  }
  // the two peddlers walk the same road, a little offset off the ruts
  const jittered = west.map(([x, z]) => [x + 0.8, z + 0.7]);
  folk.add(0, 0, { kind: 'merchant', path: { pts: jittered, speed: 1.0, pause: 1.6 } });
  folk.add(0, 0, { kind: 'merchant', path: { pts: west.slice(3).map(([x, z]) => [x - 0.7, z + 0.8]), speed: 0.95, pause: 2.0 } });

  // ---- S3.2 the envoy party: two mounted riders and a cart round the cape road ------------------------------------
  const cape = ROADS[3];   // [62,-4] .. [114,8]
  for (const [u0, sp] of [[0.1, 1.7], [0.16, 1.7]]) {
    const rider = makeRider(H);
    const fol = follower(cape, { speed: sp, pause: 2.0, u0 });
    movers.push({ fol, obj: rider.group, bob: 0.05 });
    pieces += 2;
  }
  {
    const cart = makeCart(H, { x: 0, z: 0, hay: false, scale: 1.05 });
    const fol = follower(cape, { speed: 1.55, pause: 2.0, u0: 0.5 });
    movers.push({ fol, obj: cart.group, wheels: cart.wheels, spin: 1 / 0.34 });
    stripShadows(cart.group);
    pieces += 4;
  }

  // ---- S3.3 the farmer commute: pasture to market and back, five walkers -------------------------------------------
  // pasture heartland around the field patches; the market end is the village junction hamlets on the west road
  const commute = [
    [[-20, -30], [-14, -24], [-8, -18], [0, -14], [2, -13.5]],
    [[10, -11], [14, -10], [20, -8.6], [22, -8]],
    [[-34, -27], [-28, -26], [-20, -23], [-14, -21.5]],
    [[28, -15], [26, -12], [23, -9.6], [22, -8.4]],
    [[-7, -15], [-3, -14.2], [1, -13.8], [2, -14]],
  ];
  for (const pts of commute) {
    folk.add(0, 0, { kind: 'herder', path: { pts: pts.map(([x, z]) => [x + (rng() - 0.5) * 0.6, z + (rng() - 0.5) * 0.6]), speed: 1.15 + rng() * 0.3, pause: 1.5 + rng() * 2 } });
  }

  // ---- S2 wildlife: rabbits in the pasture, one fox on the steppe edge, crows west ---------------------------------
  const fauna = makeFauna(H);
  fauna.add('rabbit', -20, -18, { n: 5, radius: 12, speed: 1.7, seed: 31, grazeRatio: 0.35 });   // quick hoppy little paths
  fauna.add('crow', -52, -33, { n: 2, radius: 5, speed: 0.8, seed: 32, grazeRatio: 0.5 });       // the crow pair, pecking about
  fauna.finish();

  // the fox: one custom card trotting a small loop on the steppe fringe
  const FOX_MATS = H.printed(FOX_PTS, paintFox, { res: 1, cross: true });
  const foxNode = crossCard(FOX_PTS, { materials: FOX_MATS, angle: 90 });
  const foxG = new THREE.Group(); foxG.add(foxNode); H.scene.add(foxG);
  stripShadows(foxG);
  const foxFol = follower([[70, -6], [76, -4], [82, -6], [84, -10], [76, -11], [70, -9]], { speed: 1.4, pause: 1.2, u0: 0.3 });
  movers.push({ fol: foxFol, obj: foxG, bob: 0.04 });
  pieces += 2;

  // inland small-bird flocks + warm pollen motes over the heartland (S2.1/S2.2 — ambient, camera-centred like the gulls)
  if (ctx.life) {
    ctx.life.flock({ size: 4, every: 21, cross: 11, height: 2.2, span: 70, wing: 0.24, colors: ['#e8e0cc', '#d8ccb4'] });
    ctx.life.flock({ size: 3, every: 29, cross: 10, height: 2.6, span: 64, wing: 0.22, colors: ['#d8d0bc', '#e8e0cc'] });
    ctx.life.motes({ count: 26, cut: 'disc', size: [0.025, 0.05], speed: [0.15, 0.35], height: [0.15, 1.2], colors: ['#f2e2a8', '#e8d288'], near: 9 });
  }

  // ---- P the pilgrim layer: three pilgrims walking the whole pilgrim road, very slowly ------------------------------
  for (let i = 0; i < 3; i++) {
    folk.add(0, 0, { kind: i === 2 ? 'town' : 'monk', path: { pts: PILGRIM_PATH.map(([x, z]) => [x + (rng() - 0.5) * 0.8, z + (rng() - 0.5) * 0.8]), speed: 0.55 + rng() * 0.1, pause: 2.5 + rng() * 2 } });
  }

  // the three roadside shrines. (28,-36) per spec; the spec's (52,-2) sits inside the port town itself, so the middle
  // shrine stands where the pilgrim road leaves the meadow at the canal head instead; (82,14) per spec on the cape road.
  const SHRINE_MATS = H.printed(SHRINE_PTS, paintShrine, { res: 0.9, cross: true });
  const shrines = [];
  for (const [sx, sz, yaw] of [[28, -36, 0.6], [35.5, -26, -0.5], [82, 14, 0.4]]) {
    if (landBlocked(sx, sz)) continue;
    const node = crossCard(SHRINE_PTS, { materials: SHRINE_MATS, angle: 85 });
    const shrineH = H.popup(null, null, { node, x: sx, z: sz, yaw, height: 1.5, sway: 0.03 });
    stripShadows(shrineH.group);
    H.glowing(node);
    shrines.push(node);
    pieces += 2;
  }

  // the marker stones along the pilgrim way: small grey mounds at the bends, spaced the length of the road
  const STONE_PTS = P2.shape.mound(P2.rng(55), { w: 0.7, h: 0.5, lobes: 4 });
  const STONE_MATS = H.printed(STONE_PTS, paintMarkStone, { res: 0.7, cross: true });
  const stonePl = [];
  for (const [mx, mz] of [[24, -52], [30.5, -37.5], [70, 4], [88, 21], [93.5, 27]]) {
    if (landBlocked(mx, mz)) continue;
    stonePl.push({ x: mx, z: mz, yaw: rng() * 2 });
    pieces++;
  }
  if (stonePl.length) batchCards(H, crossCard(STONE_PTS, { materials: STONE_MATS, angle: 90 }), STONE_MATS, stonePl);

  function update(dt, t) {
    for (const m of movers) {
      m.fol.advance(dt);
      const p = m.fol.pose();
      m.obj.position.set(p.x, 0, p.z);
      m.obj.rotation.y = p.yaw;
      if (m.bob && p.moving) m.obj.position.y = Math.abs(Math.sin(t * 7 + m.fol.st.s)) * m.bob;
      if (m.wheels && p.moving) for (const w of m.wheels) w.rotation.z -= m.fol.st.dir * dt * 1.1 * m.spin;
    }
    fauna.update(dt, t);
  }

  H.spots.traffic = [[24, 1, -22], [24, 0.5, -22]];      // capture look target: the west road through the pasture

  return {
    update,
    reset() {},
    stats: { pieces, folk: 12, fauna: 7 },
  };
}

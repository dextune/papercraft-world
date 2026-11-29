// fill_steppe.js — the eastern steppe (world/plan/EAST.md G + O + J): the nomad camp with its felt yurts, stick
// fence, fire and carpet racks, the horse herd grazing the dry grass with mounted riders circling it, goats near
// the camp; the caravanserai resting place at the desert road's mouth; the quarry on the cape shoulder's north face
// with its stepped rock cut and wooden jib crane; and the NE sand-wall edge with stone cairns and dry shrubs.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna } from '../../../assets/fauna/fauna.js';
import { makeCart } from '../../../assets/vehicles/cart.js';
import { landBlocked } from '../../terrain.js';
import { follower } from '../../../systems/transport/polyline-follower.js';
import { makeRider } from '../../../assets/vehicles/rider.js';
import { batchCards, batchFlat, stripShadows } from '../../../shared/rendering/card-batch.js';
import { mergeNonIndexed as mergeGeoms } from '../../../shared/geometry/merge.js';

const PI = Math.PI;

// ---- paints ------------------------------------------------------------------------------------------------------
function paintYurt(P) {
  const { box } = P;
  P.gradient('#d8cbb2', '#b8a888', 0.35); P.felt(0.6);
  // the decorated felt band round the middle: red-brown with a zigzag koshkar pattern
  P.layer((q) => { q.fillRect(-box.w, box.h * 0.34, box.w * 2, box.h * 0.14); }, '#8a4634', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => {
    q.lineWidth = 2; q.strokeStyle = '#e8c87c'; q.beginPath();
    for (let i = 0; i < 7; i++) {
      const x0 = -box.w * 0.8 + i * box.w * 0.24;
      q.moveTo(x0, box.h * 0.44); q.lineTo(x0 + box.w * 0.1, box.h * 0.35); q.lineTo(x0 + box.w * 0.2, box.h * 0.44);
    }
    q.stroke();
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // the dark smoke hole at the tip and the rope lines down the cone
  P.layer((q) => { q.beginPath(); q.ellipse(0, box.h * 0.96, box.w * 0.09, box.h * 0.05, 0, 0, 7); q.fill(); }, '#3c3228', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => {
    q.lineWidth = 1.2; q.strokeStyle = P2.rgba('#8a7a5c', 0.8);
    for (const dx of [-0.55, -0.2, 0.2, 0.55]) { q.beginPath(); q.moveTo(0, box.h * 0.94); q.lineTo(dx * box.w, box.h * 0.5); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // the door: dark opening with a lintel
  P.layer((q) => { q.fillRect(-box.w * 0.11, 0, box.w * 0.22, box.h * 0.3); }, '#4a3626', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => { q.fillRect(-box.w * 0.14, box.h * 0.28, box.w * 0.28, box.h * 0.04); }, '#7a5a3c', { lip: 0.3, shadow: 0.2 });
  P.marks('rivet', { color: '#a89878', alpha: 0.3, size: 0.02, density: 1 });
}
// the yurt silhouette: felt dome — a wide body with a shallow cone roof
const YURT_PTS = [[-1.5, 0], [1.5, 0], [1.35, 0.85], [0.7, 1.5], [0, 1.85], [-0.7, 1.5], [-1.35, 0.85]];

function paintFenceStick(P) {
  const { box } = P;
  P.gradient('#8a6a48', '#6a4f34', 0.4); P.felt(0.5);
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w / 2, box.h * 0.86); q.lineTo(0, box.h); q.lineTo(box.w / 2, box.h * 0.86); q.closePath(); q.fill(); }, '#543e28', { lip: 0.3, shadow: 0.2 });
  P.marks('rivet', { color: '#543e28', alpha: 0.3, size: 0.03, density: 1 });
}
function paintCarpet(hue) {
  return (P) => {
    const { box } = P;
    P.gradient(hue, P2.shade(hue, -0.15), 0.35); P.felt(0.55);
    P.layer((q) => { q.fillRect(-box.w * 0.5, box.h * 0.78, box.w, box.h * 0.14); q.fillRect(-box.w * 0.5, box.h * 0.08, box.w, box.h * 0.1); }, P2.shade(hue, -0.35), { lip: 0.2, shadow: 0.1 });
    P.layer((q) => {
      q.lineWidth = 1.6; q.strokeStyle = '#f2e2b8'; q.beginPath();
      for (let i = 0; i < 5; i++) {
        const x0 = -box.w * 0.38 + i * box.w * 0.19;
        q.moveTo(x0, box.h * 0.26); q.lineTo(x0 + box.w * 0.08, box.h * 0.42); q.lineTo(x0 + box.w * 0.16, box.h * 0.26);
        q.lineTo(x0 + box.w * 0.08, box.h * 0.55); q.closePath();
      }
      q.stroke();
    }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  };
}
function paintStone(P) {
  const { box } = P;
  P.gradient('#a89e8c', '#7c766a', 0.3); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 1.5; q.strokeStyle = P2.rgba('#6c6a60', 0.7);
    for (let i = 1; i < 4; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.25); q.lineTo(box.w / 2, box.h * i * 0.25); q.stroke(); }
    for (let i = 0; i < 3; i++) { q.beginPath(); q.moveTo(-box.w * 0.2 + i * box.w * 0.25, box.h * 0.25 * i * 0.5); q.lineTo(-box.w * 0.2 + i * box.w * 0.25, box.h * (0.25 * i * 0.5 + 0.24)); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.marks('rivet', { color: '#6c6a60', alpha: 0.4, size: 0.025, density: 1 });
}
function paintCutStone(P) {   // the quarry's sawn blocks: pale fresh-cut faces with chisel lines
  const { box } = P;
  P.gradient('#c8bfae', '#a89e8c', 0.3); P.felt(0.4);
  P.layer((q) => {
    q.lineWidth = 1; q.strokeStyle = P2.rgba('#8d8578', 0.6);
    for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * (0.2 + i * 0.2)); q.lineTo(box.w / 2, box.h * (0.2 + i * 0.2) + 2); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.marks('rivet', { color: '#8d8578', alpha: 0.35, size: 0.02, density: 1.2 });
}
function paintQuarryFace(P) {   // the stepped exposed cut: ochre rock with horizontal benches
  const { box } = P;
  P.gradient('#c2a878', '#8d7a58', 0.3); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 2.5; q.strokeStyle = P2.rgba('#6e5c40', 0.75); q.lineCap = 'round';
    for (let i = 1; i < 4; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.22); q.lineTo(box.w / 2, box.h * i * 0.22); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.layer((q) => {
    q.lineWidth = 1.2; q.strokeStyle = P2.rgba('#dcc493', 0.5);
    for (let i = 1; i < 4; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.22 + 3); q.lineTo(box.w / 2, box.h * i * 0.22 + 3); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.marks('rivet', { color: '#6e5c40', alpha: 0.4, size: 0.03, density: 1.4 });
}
function paintWood(P) {
  const { box } = P;
  P.gradient('#7a5a3c', '#543e28', 0.4); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 1; q.strokeStyle = P2.rgba('#543e28', 0.6);
    for (const dx of [-0.3, 0, 0.3]) { q.beginPath(); q.moveTo(dx * box.w, 0); q.lineTo(dx * box.w + 1, box.h); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
}
function paintFire(P) {
  const { box } = P;
  P.gradient('#c85c2a', '#8a3418', 0.3); P.felt(0.4);
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w * 0.3, 0); q.quadraticCurveTo(-box.w * 0.1, box.h * 0.7, 0, box.h); q.quadraticCurveTo(box.w * 0.15, box.h * 0.6, box.w * 0.3, 0); q.closePath(); q.fill(); }, '#e88a3a', { lip: 0.3, shadow: 0.1 });
  P.layer((q) => { q.beginPath(); q.moveTo(-box.w * 0.12, 0); q.quadraticCurveTo(0, box.h * 0.4, box.w * 0.1, 0); q.closePath(); q.fill(); }, '#f2c86a', { lip: 0.2, shadow: 0 });
}
function paintShrub(P) {
  const { box } = P;
  P.gradient('#a88a58', '#7a6240', 0.4); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 1.6; q.strokeStyle = P2.rgba('#6a5238', 0.85); q.lineCap = 'round';
    for (const dx of [-0.3, -0.1, 0.12, 0.32]) {
      q.beginPath(); q.moveTo(dx * box.w * 0.8, 0);
      q.lineTo(dx * box.w * 0.6, box.h * 0.5); q.lineTo(dx * box.w * 0.9, box.h * (0.8 + Math.abs(dx) * 0.2)); q.stroke();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
}
function paintCargo(P) {
  const { box } = P;
  P.gradient('#b8926a', '#8a6a48', 0.35); P.felt(0.5);
  P.layer((q) => {
    q.lineWidth = 1.4; q.strokeStyle = P2.rgba('#5a422c', 0.8);
    q.beginPath(); q.moveTo(-box.w / 2, box.h * 0.3); q.lineTo(box.w / 2, box.h * 0.3); q.stroke();
    q.beginPath(); q.moveTo(-box.w * 0.2, 0); q.lineTo(-box.w * 0.2, box.h); q.moveTo(box.w * 0.25, 0); q.lineTo(box.w * 0.25, box.h); q.stroke();
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.layer((q) => { q.fillRect(-box.w * 0.06, box.h * 0.4, box.w * 0.12, box.h * 0.2); }, '#8a3c34', { lip: 0.2, shadow: 0.1 });
}

// =================================================================================================================
export function buildSteppeZone(H, rect, folk, ctx) {
  const rng = P2.rng(4400);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const updaters = [];
  let pieces = 0;

  const shapeUVsFix = (gg) => {
    const pos = gg.getAttribute('position'), uv2 = gg.getAttribute('uv');
    if (uv2) for (let i = 0; i < pos.count; i++) uv2.setXY(i, pos.getX(i), pos.getY(i));
  };
  const mergeGeoms = (list) => {
    let idxOff = 0;
    const posA = [], normA = [], uvA = [], idxA = [];
    for (const g of list) {
      const pp = g.getAttribute('position'), nn = g.getAttribute('normal'), uu = g.getAttribute('uv'), ix = g.getIndex();
      for (let i = 0; i < pp.count; i++) { posA.push(pp.getX(i), pp.getY(i), pp.getZ(i)); normA.push(nn.getX(i), nn.getY(i), nn.getZ(i)); uvA.push(uu.getX(i), uu.getY(i)); }
      if (ix) for (let i = 0; i < ix.count; i++) idxA.push(ix.getX(i) + idxOff);
      idxOff += pp.count;
    }
    if (!posA.length) return null;
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(normA, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
    if (idxA.length) out.setIndex(idxA);
    return out;
  };

  // ---- the nomad camp at (80,-18): five felt yurts in a loose ring — batched into ONE mesh -------------------------
  const CAMP = [80, -18];
  const YURT_MATS = H.printed(YURT_PTS, paintYurt, { res: 1, cross: true });
  const yurtPl = [];
  for (const [dx, dz, yaw] of [[-4.5, -1.5, 0.3], [-1.5, -4.2, 0.1], [2.8, -3.4, -0.2], [4.6, 0.6, 0.4], [0.5, 3.8, 0]]) {
    const x = CAMP[0] + dx, z = CAMP[1] + dz;
    if (landBlocked(x, z)) continue;
    const sc = 1.25 + rng() * 0.3;
    yurtPl.push({ x, z, yaw: yaw + rng() * 0.4, scale: sc });
    pieces += 2;
  }
  // cloth variation: two felt tones — smoke-darkened old yurts vs pale new canvas, split into two batches
  const YURT_MATS_DARK = (Array.isArray(YURT_MATS) ? YURT_MATS : [YURT_MATS]).map((mm) => {
    const c = mm.clone(); c.color = mm.color.clone().multiply(new THREE.Color('#c8a878')); return c;
  });
  const yurtA = yurtPl.filter((_, i) => i % 2 === 0), yurtB = yurtPl.filter((_, i) => i % 2 === 1);
  batchCards(H, crossCard(YURT_PTS, { materials: YURT_MATS, angle: 78 }), YURT_MATS, yurtA);
  batchCards(H, crossCard(YURT_PTS, { materials: YURT_MATS_DARK, angle: 78 }), YURT_MATS_DARK, yurtB);

  // guy-lines: thin rope cards sloping from each yurt's rim down to a peg, three per yurt — merged in ONE batch
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#8a7448', roughness: 1, side: THREE.DoubleSide });
  const ropeGeos = [];
  const pegGeos = [];
  {
    const _m2 = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _e2 = new THREE.Euler(), _v2 = new THREE.Vector3(), _s2 = new THREE.Vector3(1, 1, 1);
    for (const pl of yurtPl) {
      const rimR = 1.05 * pl.scale, pegR = rimR + 0.75 * pl.scale;
      for (let k = 0; k < 3; k++) {
        const a = pl.yaw + (k / 3) * PI * 2 + 0.4;
        const x0 = pl.x + Math.cos(a) * rimR, z0 = pl.z + Math.sin(a) * rimR;
        const x1 = pl.x + Math.cos(a) * pegR, z1 = pl.z + Math.sin(a) * pegR;
        const len = Math.hypot(x1 - x0, z1 - z0, 0.95 * pl.scale);
        const rg = new THREE.PlaneGeometry(0.045, len);
        shapeUVsFix(rg);
        // orient: stand the rope plane along the slope from rim top (y .95*sc) down to the peg at ground
        const mid = [(x0 + x1) / 2, 0.475 * pl.scale, (z0 + z1) / 2];
        const dx = x1 - x0, dz = z1 - z0, dy = -0.95 * pl.scale;
        const yaw2 = Math.atan2(dx, dz);
        const horiz = Math.hypot(dx, dz);
        const pitch = Math.atan2(horiz, -dy) - PI / 2;
        _e2.set(pitch + PI / 2, yaw2, 0, 'YXZ');
        _q2.setFromEuler(_e2);
        _v2.set(mid[0], mid[1], mid[2]);
        _m2.compose(_v2, _q2, _s2);
        ropeGeos.push(rg.applyMatrix4(_m2));
        // peg: a tiny upright stick at the rope's ground end
        const pg = new THREE.PlaneGeometry(0.05, 0.22);
        shapeUVsFix(pg);
        _e2.set(0, a + PI / 2, 0.12, 'YXZ');
        _q2.setFromEuler(_e2);
        _v2.set(x1, 0.1, z1);
        _m2.compose(_v2, _q2, _s2);
        pegGeos.push(pg.applyMatrix4(_m2));
      }
    }
    const merged = mergeGeoms(ropeGeos.concat(pegGeos));
    if (merged) {
      const mesh = new THREE.Mesh(merged, ropeMat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      H.scene.add(mesh);
    }
    pieces += yurtPl.length * 3;
  }

  // the stick fence: a ring of pointed posts around the camp, gapped at the two entrances — one merged mesh
  const STICK_PTS = [[-0.09, 0], [0.09, 0], [0.08, 0.62], [0, 0.78], [-0.08, 0.62]];
  const STICK_MATS = H.printed(STICK_PTS, paintFenceStick, { res: 0.6, cross: true });
  {
    const postPl = [];
    const frng = P2.rng(5521);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * PI * 2 + (frng() - 0.5) * 0.1;
      if ((a > 0.4 && a < 0.85) || (a > 3.4 && a < 3.9)) continue;   // the camp's two entrances
      if (frng() < 0.18) continue;   // fallen or missing posts: a nomad fence is never a perfect ring
      const r = 8.2 + Math.sin(i * 2.3) * 0.5 + (frng() - 0.5) * 1.3;
      const x = CAMP[0] + Math.cos(a) * r, z = CAMP[1] + Math.sin(a) * r * (0.8 + (frng() - 0.5) * 0.12);
      if (landBlocked(x, z)) continue;
      postPl.push({ x, z, yaw: a + PI / 2 + (frng() - 0.5) * 0.5, scale: 0.85 + frng() * 0.4 });
      pieces++;
    }
    batchCards(H, crossCard(STICK_PTS, { materials: STICK_MATS, angle: 90 }), STICK_MATS, postPl);
  }

  // the fire at the camp heart: a flame cross and a thin daytime wisp of smoke curling up (one pale ribbon card)
  {
    const FIRE_PTS = [[-0.3, 0], [0.3, 0], [0.2, 0.5], [0, 0.75], [-0.18, 0.45]];
    const FIRE_MATS = H.printed(FIRE_PTS, paintFire, { res: 0.8, cross: true });
    const fire = crossCard(FIRE_PTS, { materials: FIRE_MATS, angle: 90 });
    const fireH = H.popup(null, null, { node: fire, x: CAMP[0] + 0.3, z: CAMP[1] - 0.2, height: 0.75, sway: 0.12 });
    stripShadows(fireH.group);
    H.glowing(fire);
    pieces++;
    // the wisp: a narrow curling ribbon — daytime means heat shimmer more than smoke
    const WISP_PTS = [];
    for (let i = 0; i <= 8; i++) {
      const y = i / 8 * 2.0, x = Math.sin(i * 0.9) * 0.16 * (i / 8) - 0.1;
      WISP_PTS.push([x - 0.07 + i * 0.012, y]);
    }
    for (let i = 8; i >= 0; i--) {
      const y = i / 8 * 2.0, x = Math.sin(i * 0.9) * 0.16 * (i / 8) - 0.1;
      WISP_PTS.push([x + 0.07 + i * 0.012, y]);
    }
    const paintWisp = (P) => {
      const { box } = P;
      P.gradient('rgba(232,226,210,0.92)', 'rgba(200,200,190,0.55)', 0.1); P.felt(0.2);
    };
    const WISP_MATS = H.printed(WISP_PTS, paintWisp, { res: 0.6, cross: true });
    const wisp = crossCard(WISP_PTS, { materials: WISP_MATS, angle: 88 });
    const wispH = H.popup(null, null, { node: wisp, x: CAMP[0] + 0.28, z: CAMP[1] - 0.22, yaw: 0.4, height: 2.0, sway: 0.3 });
    stripShadows(wispH.group);
    updaters.push((dt, t) => { wisp.rotation.y = Math.sin(t * 0.8) * 0.2; });
    pieces++;
    // stone ring round the fire — merged into one mesh
    const PEB_PTS = P2.shape.mound(P2.rng(91), { w: 0.3, h: 0.2, lobes: 4 });
    const PEB_MATS = H.printed(PEB_PTS, paintStone, { res: 0.5, cross: true });
    const pebPl = [];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * PI * 2;
      pebPl.push({ x: CAMP[0] + 0.3 + Math.cos(a) * 0.55, z: CAMP[1] - 0.2 + Math.sin(a) * 0.5, yaw: a });
      pieces++;
    }
    batchCards(H, crossCard(PEB_PTS, { materials: PEB_MATS, angle: 90 }), PEB_MATS, pebPl);
  }

  // the carpet drying racks: two posts and a bright woven carpet hung over the rail, swaying a little
  const RACK_PTS = [[-0.07, 0], [0.07, 0], [0.07, 1.05], [-0.07, 1.05]];
  const RACK_MATS = H.printed(RACK_PTS, paintWood, { res: 0.6, cross: true });
  const CARPET_PTS = [[-0.85, 0], [0.85, 0], [0.85, 1.0], [-0.85, 1.0]];
  const CARPET_MATS = [H.printed(CARPET_PTS, paintCarpet('#b84c3a'), { res: 0.8, cross: true }), H.printed(CARPET_PTS, paintCarpet('#3e6a92'), { res: 0.8, cross: true })];
  [[82.8, -14.6, 0.4, 0], [76.4, -13.2, -0.5, 1]].forEach(([rx, rz, ryaw, ck], ri) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const post = makeCard(RACK_PTS, { materials: RACK_MATS, thickness: 0.06, edgeWidth: 0.04 });
      post.position.x = s * 0.95;
      g.add(post);
    }
    const carpet = makeCard(CARPET_PTS, { materials: CARPET_MATS[ck], thickness: 0.04, edgeWidth: 0.03 });
    carpet.position.y = 0.02; carpet.rotation.x = 0.06;
    const cg = new THREE.Group(); cg.position.y = 0.02; cg.add(carpet);
    g.add(cg);
    const rackH = H.popup(null, null, { node: g, x: rx, z: rz, yaw: ryaw, height: 1.1, level: true });
    stripShadows(rackH.group);
    updaters.push((dt, t) => { carpet.rotation.x = 0.06 + Math.sin(t * 1.9 + ri * 2.2) * 0.07; });
    pieces += 3;
  });

  // ---- the horse herd and its riders; goats near the camp -----------------------------------------------------------
  const fauna = makeFauna(H);
  fauna.add('horse', 86, -6, { n: 12, radius: 14, speed: 0.65, seed: 41, grazeRatio: 0.35 });
  fauna.add('goat', 74.5, -23.5, { n: 7, radius: 8, speed: 0.5, seed: 42, grazeRatio: 0.45 });
  fauna.finish();
  updaters.push((dt, t) => fauna.update(dt, t));

  // two mounted riders circling the herd, counter-rotating
  for (const [r0, dir, ph] of [[9.5, 1, 0], [7.5, -1, 2.4]]) {
    const rider = makeRider(H);
    const cx = 86, cz = -6, spd = 2.1;
    updaters.push((dt, t) => {
      const a = ph + (t * spd / r0) * dir;
      const x = cx + Math.cos(a) * r0, z = cz + Math.sin(a) * r0 * 0.75;
      const tx = -Math.sin(a) * dir, tz = Math.cos(a) * 0.75 * dir;
      rider.group.position.set(x, Math.abs(Math.sin(t * 7 + ph)) * 0.05, z);
      rider.group.rotation.y = Math.atan2(tx, tz) - PI / 2;
    });
    pieces += 2;
  }
  // the herders themselves: two nomads at the camp, one walking out to the goats
  folk.add(CAMP[0] + 1.8, CAMP[1] + 1.2, { kind: 'nomad', yaw: 2.4 });
  folk.add(CAMP[0] - 2.2, CAMP[1] + 0.6, { kind: 'nomad', yaw: -0.8 });
  folk.add(0, 0, { kind: 'nomad', path: { pts: [[78, -21], [75.5, -23], [73, -24.5], [75.8, -25.5]], speed: 0.8, pause: 2.2 } });

  // ---- the caravanserai near (88,-34): square walls, an arched gate, the well, cargo piles ---------------------------
  // the spec corner (88,-34) sits inside the desert zone's ground and beside the road hamlet; the serai stands just
  // NE of the hamlet, off the desert road, reading as the shelter at the sand sea's mouth. One merged mesh per part.
  const SER = [91.5, -26.5];
  const WALL_PTS = [[-3.6, 0], [3.6, 0], [3.6, 1.7], [-3.6, 1.7]];
  const WALL_MATS = H.printed(WALL_PTS, paintStone, { res: 0.8, cross: true });
  const GATE_PTS = [[-1.9, 0], [1.9, 0], [1.9, 2.3], [-1.9, 2.3]];
  const ARCH = [[-0.85, 0], [0.85, 0], [0.85, 1.0], [0, 1.55], [-0.85, 1.0]].reverse();
  {
    const L = 3.6;
    const wallPl = [
      { x: SER[0], z: SER[1] + L, yaw: 0 }, { x: SER[0], z: SER[1] - L, yaw: PI },
      { x: SER[0] + L, z: SER[1], yaw: PI / 2 },
    ];
    batchFlat(H, makeCard(WALL_PTS, { materials: WALL_MATS, thickness: 0.08, edgeWidth: 0.06 }), WALL_MATS, wallPl);
    pieces += 3;
    // the gate wall faces the desert road (west, toward the hamlet): one card with the arch cut through
    const gateCard = makeCard(GATE_PTS, { paint: paintStone, paper: H.paper, seed: seed(), thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 30, effects: 1, back: 'mirror', holes: [ARCH] });
    const gm = new THREE.Mesh((() => { gateCard.updateMatrixWorld(true); const parts = []; gateCard.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); }); return mergeGeoms(parts); })(), Array.isArray(gateCard.material) ? gateCard.material[0] : gateCard.material);
    gm.position.set(SER[0] - L, 0, SER[1]);
    gm.rotation.y = PI / 2;
    gm.castShadow = false;        // one thin wall: no shadow cost needed
    H.scene.add(gm);
    pieces++;
    // the well inside the yard: a low stone ring cross
    const WELL_PTS = P2.shape.mound(P2.rng(17), { w: 1.0, h: 0.55, lobes: 6 });
    const WELL_MATS = H.printed(WELL_PTS, paintStone, { res: 0.7, cross: true });
    batchCards(H, crossCard(WELL_PTS, { materials: WELL_MATS, angle: 90 }), WELL_MATS, [{ x: SER[0] - 0.8, z: SER[1] + 0.9, yaw: 0.4 }]);
    pieces++;
    // cargo piles: bales and sacks waiting for the desert caravan — merged into one mesh
    const CARGO_PTS = P2.shape.mound(P2.rng(23), { w: 1.5, h: 0.85, lobes: 4 });
    const CARGO_MATS = H.printed(CARGO_PTS, paintCargo, { res: 0.7, cross: true });
    const cargoPl = [];
    for (const [dx, dz, s] of [[1.6, -1.4, 1], [2.2, -0.2, 0.8], [-1.8, -1.8, 0.9]]) {
      cargoPl.push({ x: SER[0] + dx, z: SER[1] + dz, yaw: rng() * 1.5, scale: s });
      pieces++;
    }
    batchCards(H, crossCard(CARGO_PTS, { materials: CARGO_MATS, angle: 85 }), CARGO_MATS, cargoPl);
    // a merchant resting at the gate
    folk.add(SER[0] - L - 0.8, SER[1] + 0.6, { kind: 'merchant', yaw: 1.4 });
    folk.add(SER[0] + 0.6, SER[1] - 0.8, { kind: 'nomad', yaw: -2.0 });
  }

  // ---- the quarry at (92,10) on the cape shoulder's north face -------------------------------------------------------
  const Q = [92, 10];
  const BLOCK_PTS = [[-0.75, 0], [0.75, 0], [0.75, 0.6], [-0.75, 0.6]];
  const BLOCK_MATS = H.printed(BLOCK_PTS, paintCutStone, { res: 0.7, cross: true });
  {
    // the stepped quarry face: three tall cut-rock cards in echelon — merged into one mesh
    const FACE_PTS = [[-2.8, 0], [2.8, 0], [2.8, 2.6], [1.9, 2.6], [1.9, 1.75], [0.9, 1.75], [0.9, 0.9], [-2.8, 0.9]];
    const FACE_MATS = H.printed(FACE_PTS, paintQuarryFace, { res: 0.8, cross: true });
    const facePl = [];
    for (const [dx, dz, sc, dyaw] of [[0, 0, 1, 0], [2.0, 1.6, 0.8, 0.35], [-1.6, 1.9, 0.65, -0.3]]) {
      facePl.push({ x: Q[0] + dx, z: Q[1] + dz, yaw: 0.5 + dyaw, scale: sc });
      pieces += 2;
    }
    batchFlat(H, makeCard(FACE_PTS, { materials: FACE_MATS, thickness: 0.08, edgeWidth: 0.05 }), FACE_MATS, facePl);
    // cut stone blocks waiting for transport — merged into one mesh
    const blockPl = [];
    for (const [dx, dz, s, bw] of [[-2.6, -1.2, 1, 0.3], [-1.2, -2.2, 0.85, -0.4], [0.9, -1.6, 1.1, 0.9], [-2.0, -0.2, 0.7, 0.1]]) {
      blockPl.push({ x: Q[0] + dx, z: Q[1] + dz, yaw: bw, scale: s });
      pieces += 2;
    }
    batchFlat(H, makeCard(BLOCK_PTS, { materials: BLOCK_MATS, thickness: 0.07, edgeWidth: 0.05 }), BLOCK_MATS, blockPl);
    // the wooden jib crane: a mast and an angled boom, a stone hanging from the rope — swaying gently
    const craneG = new THREE.Group();
    const mast = makeCard(P2.shape.rect(0.28, 3.6), { paint: paintWood, paper: H.paper, seed: seed(), thickness: 0.07, edgeWidth: 0.05, pxPerUnit: 26, effects: 1 });
    craneG.add(mast);
    const boom = new THREE.Group();
    boom.position.y = 3.3;
    const boomCard = makeCard([[-0.14, -0.5], [0.14, -0.5], [0.1, 2.9], [-0.1, 2.9]], { paint: paintWood, paper: H.paper, seed: seed() + 3, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 26, effects: 1 });
    boomCard.rotation.x = -0.9;   // leaning out over the quarry floor
    boom.add(boomCard);
    // the hanging stone: rope + block at the boom's tip
    const hang = new THREE.Group();
    hang.position.set(0, 0.35, 2.05);
    const rope = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 1.5), new THREE.MeshStandardMaterial({ color: '#543e28', roughness: 1 }));
    rope.castShadow = false; rope.receiveShadow = false;
    rope.position.y = -0.75;
    hang.add(rope);
    const stoneCard = makeCard(BLOCK_PTS.map(([x, y]) => [x * 0.8, y * 0.8]), { materials: BLOCK_MATS, thickness: 0.06, edgeWidth: 0.04 });
    stoneCard.position.y = -1.85;
    hang.add(stoneCard);
    boom.add(hang);
    craneG.add(boom);
    const craneH = H.popup(null, null, { node: craneG, x: Q[0] + 1.4, z: Q[1] - 2.6, yaw: -0.6, height: 3.9, level: true });
    stripShadows(craneH.group);   // small crane bits: the shadow cost outweighs the visual
    updaters.push((dt, t) => {
      hang.rotation.x = Math.sin(t * 0.9) * 0.06;
      hang.rotation.z = Math.sin(t * 0.7 + 1.3) * 0.05;
    });
    pieces += 4;
    // the stone-hauling cart standing by the blocks
    const cart = makeCart(H, { x: Q[0] - 3.2, z: Q[1] - 2.8, yaw: 0.8, hay: false, scale: 0.95 });
    updaters.push((dt, t) => { for (const w of cart.wheels) w.rotation.z = Math.sin(t * 0.5) * 0.05; });
    pieces += 4;
    folk.add(Q[0] - 1.7, Q[1] - 1.0, { kind: 'herder', yaw: 0.7 });
    folk.add(Q[0] + 0.2, Q[1] - 0.6, { kind: 'herder', yaw: -1.9 });
  }

  // ---- the NE sand-wall edge (J): stone cairns marking the desert road's north side, dry shrubs scattered --------------
  // each cairn is three stacked stones — all cairns merge into ONE mesh
  const CAIRN_PTS = P2.shape.mound(P2.rng(63), { w: 0.85, h: 0.55, lobes: 5 });
  const CAIRN_MATS = H.printed(CAIRN_PTS, paintStone, { res: 0.6, cross: true });
  {
    const cairnTemplate = new THREE.Group();
    for (let lv = 0; lv < 3; lv++) {
      const stone = crossCard(CAIRN_PTS, { materials: CAIRN_MATS, angle: 90 });
      stone.scale.setScalar(1 - lv * 0.28);
      stone.position.y = lv * 0.42;
      stone.rotation.y = lv * 0.7;
      cairnTemplate.add(stone);
    }
    const cairnPl = [];
    for (const [cx, cz] of [[58, -74], [61, -71.5], [56, -70.5], [63, -73.5], [59.5, -76]]) {
      if (landBlocked(cx, cz)) continue;
      cairnPl.push({ x: cx, z: cz, yaw: rng() * 2 });
      pieces += 3;
    }
    batchCards(H, cairnTemplate, CAIRN_MATS, cairnPl);
  }
  const SHRUB_PTS = P2.shape.mound(P2.rng(71), { w: 0.9, h: 0.75, lobes: 6 });
  const SHRUB_MATS = H.printed(SHRUB_PTS, paintShrub, { res: 0.6, cross: true });
  const paintShrub2 = (P) => {   // a greyer, more desiccated sibling — the steppe is not one species
    const { box } = P;
    P.gradient('#9a9070', '#6a6248', 0.4); P.felt(0.5);
    P.layer((q) => {
      q.lineWidth = 1.5; q.strokeStyle = P2.rgba('#5a5240', 0.85); q.lineCap = 'round';
      for (const dx of [-0.28, -0.08, 0.14, 0.34]) {
        q.beginPath(); q.moveTo(dx * box.w * 0.8, 0);
        q.lineTo(dx * box.w * 0.62, box.h * 0.52); q.lineTo(dx * box.w * 0.92, box.h * (0.78 + Math.abs(dx) * 0.2)); q.stroke();
      }
    }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  };
  const SHRUB_MATS2 = H.printed(SHRUB_PTS, paintShrub2, { res: 0.6, cross: true });
  {
    let shrubs = 0, guard = 0;
    const shrubPl = [];
    while (shrubs < 10 && guard++ < 200) {
      const x = 52 + rng() * 18, z = -78 + rng() * 10;
      if (landBlocked(x, z)) continue;
      if (shrubPl.some((p) => Math.hypot(p.x - x, p.z - z) < 2.0)) continue;
      shrubPl.push({ x, z, yaw: rng() * 2, scale: 0.7 + rng() * 0.5 });
      shrubs++;
      pieces++;
    }
    const shrubPl1 = shrubPl.filter((_, i) => i % 3 !== 1);
    const shrubPl2 = shrubPl.filter((_, i) => i % 3 === 1);
    if (shrubPl1.length) batchFlat(H, makeCard(SHRUB_PTS, { materials: SHRUB_MATS, thickness: 0.06, edgeWidth: 0.05 }), SHRUB_MATS, shrubPl1);
    if (shrubPl2.length) batchFlat(H, makeCard(SHRUB_PTS, { materials: SHRUB_MATS2, thickness: 0.06, edgeWidth: 0.05 }), SHRUB_MATS2, shrubPl2);
  }

  function update(dt, t) {
    for (const u of updaters) u(dt, t);
  }

  H.spots.steppe = [[82, 1, -12], [82, 0.5, -12]];     // capture look target: camp and herd

  return {
    update,
    reset() {},
    stats: { pieces, folk: 9, fauna: 19 },
  };
}

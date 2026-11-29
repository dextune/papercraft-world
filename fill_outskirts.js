// fill_outskirts.js — the port outskirts west of the canal (world/plan/EAST.md I): the towpath along the canal's
// west bank with mule-and-driver pairs hauling boats up and down the cut, the working watermill at (39,-24) with
// its big turning wheel and the millpond race, the clotheslines fluttering at the canal mouth, and the fisherman's
// hut with its net drying rack. Everything stays west of the canal cut (x < 41).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { landBlocked, follower, batchCards, mergeGeoms, stripShadows } from './fill_traffic.js';

const PI = Math.PI;

// ---- boxShared mechanics (same construction idiom as village/port, re-cached under outskirts keys) -------------------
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
function paintMuleTeam(P) {   // mule in front, driver walking behind with the tow rope over his shoulder
  const { box } = P, u = box.w;
  P.gradient('#7a6248', '#5c4834', 0.3); P.felt(0.5);
  // the mule: head low, ears up, laden with rope coils
  P.layer((q) => { q.beginPath(); q.ellipse(u * 0.4, box.h * 0.42, u * 0.13, box.h * 0.09, -0.3, 0, 7); q.fill(); }, '#6a543e', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => {
    for (const s of [0, 1]) { q.beginPath(); q.moveTo(u * (0.34 + s * 0.08), box.h * 0.52); q.lineTo(u * (0.33 + s * 0.08), box.h * 0.72); q.lineTo(u * (0.4 + s * 0.08), box.h * 0.56); q.closePath(); q.fill(); }
  }, '#6a543e', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => {
    for (const lx of [u * 0.08, u * 0.2, u * 0.32, u * 0.42]) q.fillRect(lx - u * 0.025, 0, u * 0.05, box.h * 0.3);
  }, '#3e3226', { lip: 0.3, shadow: 0.2 });
  // the pack saddle and rope coil
  P.layer((q) => { q.fillRect(u * 0.1, box.h * 0.4, u * 0.24, box.h * 0.08); }, '#8a3c34', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.arc(u * 0.22, box.h * 0.52, u * 0.06, 0, 7); q.fill(); }, '#c8b088', { lip: 0.25, shadow: 0.15 });
  // the driver behind: body, head, staff
  P.layer((q) => { q.fillRect(-u * 0.42, box.h * 0.22, u * 0.16, box.h * 0.5); }, '#5d6b52', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => { q.beginPath(); q.arc(-u * 0.34, box.h * 0.8, u * 0.06, 0, 7); q.fill(); }, '#e8c8a0', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => { q.fillRect(-u * 0.46, 0, u * 0.06, box.h * 0.22); q.fillRect(-u * 0.3, 0, u * 0.06, box.h * 0.22); }, '#3c4436', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => {
    q.lineWidth = 1.6; q.strokeStyle = '#c8b088'; q.lineCap = 'round';
    q.beginPath(); q.moveTo(-u * 0.26, box.h * 0.66); q.lineTo(u * 0.16, box.h * 0.5); q.stroke();   // the tow rope forward
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  P.marks('rivet', { color: '#4a3a2a', alpha: 0.25, size: 0.02, density: 1 });
}
const TEAM_PTS = [[-1.0, 0], [1.0, 0], [1.0, 1.15], [-1.0, 1.15]];

function paintMillWall(P) {
  const { box } = P;
  P.gradient('#c8bda0', '#a89a7e', 0.3); P.felt(0.5);
  P.layer((q) => { q.fillRect(-box.w * 0.12, 0, box.w * 0.24, box.h * 0.4); }, '#4a3a2c', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => {
    for (const dx of [-0.3, 0.3]) q.fillRect(box.w * dx - box.w * 0.05, box.h * 0.5, box.w * 0.1, box.h * 0.12);
  }, '#ffd9a0', { lip: 0.3, shadow: 0.2 });
  P.marks('rivet', { color: '#8d8270', alpha: 0.3, size: 0.02, density: 1 });
}
function paintMillGable(P) {
  const { box } = P;
  P.gradient('#c8bda0', '#b0a488', 0.3); P.felt(0.5);
  P.marks('rivet', { color: '#8d8270', alpha: 0.3, size: 0.02, density: 1 });
}
function paintThatch(P) {
  const { box } = P;
  P.gradient('#c8a860', '#a88848', 0.35); P.felt(0.55);
  P.layer((q) => {
    q.lineWidth = 1.4; q.strokeStyle = P2.rgba('#8a6c34', 0.55);
    for (let i = 1; i < 5; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.2); q.lineTo(box.w / 2, box.h * i * 0.2 + 2); q.stroke(); }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
}
function paintWheel(P) {   // the waterwheel paddles: dark wet timber with a highlight edge
  const { box } = P;
  P.gradient('#5c4834', '#3e3022', 0.3); P.felt(0.5);
  P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.82, box.w, box.h * 0.18); }, '#2e2418', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.7, box.w, box.h * 0.1); }, '#6e5840', { lip: 0.2, shadow: 0.1 });
}
function paintCloth(colour) {
  return (P) => {
    const { box } = P;
    P.gradient(P2.shade(colour, 0.08), P2.shade(colour, -0.12), 0.3); P.felt(0.55);
    P.layer((q) => { q.fillRect(-box.w / 2, 0, box.w, box.h * 0.1); }, P2.shade(colour, -0.25), { lip: 0.2, shadow: 0.1 });
  };
}
function paintWood(P) {
  const { box } = P;
  P.gradient('#7a5a3c', '#543e28', 0.4); P.felt(0.5);
}
function paintNet(P) {
  const { box } = P;
  P.gradient('rgba(200,190,160,0.25)', 'rgba(180,170,140,0.25)', 0.3); P.felt(0.2);
  P.layer((q) => {
    q.lineWidth = 1; q.strokeStyle = P2.rgba('#8a7a5c', 0.9);
    for (let i = 0; i < 5; i++) {
      q.beginPath(); q.moveTo(-box.w / 2 + i * box.w / 4, 0); q.lineTo(-box.w / 2 + i * box.w / 4 + 2, box.h); q.stroke();
      q.beginPath(); q.moveTo(-box.w / 2, box.h * i / 4); q.lineTo(box.w / 2, box.h * i / 4 + 1); q.stroke();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
}
function paintRace(P) {   // the mill race: a flat ribbon of fast water
  const { box } = P;
  P.gradient('#4a7286', '#3a6070', 0.4); P.felt(0.3);
  P.layer((q) => {
    q.lineWidth = 1.6; q.strokeStyle = P2.rgba('#eee8d6', 0.6); q.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      q.beginPath(); q.moveTo(-box.w / 2, box.h * (0.25 + i * 0.25));
      q.quadraticCurveTo(0, box.h * (0.25 + i * 0.25) - 2, box.w / 2, box.h * (0.25 + i * 0.25)); q.stroke();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
}

// =================================================================================================================
export function buildOutskirtsZone(H, rect, folk, ctx) {
  const rng = P2.rng(6600);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const updaters = [];
  let pieces = 0;

  // ---- the towpath: two mule-and-driver teams working up and down the canal's west bank -------------------------------
  // the path hugs the cut (x 41) on the west side, ducking round the quay warehouse near the mouth
  const TOWPATH = [[40.0, -26], [40.0, -8], [39.6, -3.5], [38.4, 0.5], [39.2, 2.5], [40.0, 4]];
  const TEAM_MATS = H.printed(TEAM_PTS, paintMuleTeam, { res: 1, cross: true });
  for (const [u0] of [[0.05], [0.55]]) {
    const node = crossCard(TEAM_PTS, { materials: TEAM_MATS, angle: 90 });
    const g = new THREE.Group(); g.add(node); H.scene.add(g);
    const fol = follower(TOWPATH, { speed: 0.9, pause: 2.2, u0 });
    updaters.push((dt, t) => {
      fol.advance(dt);
      const p = fol.pose();
      g.position.set(p.x, fol.st.moving ? Math.abs(Math.sin(t * 5 + u0 * 20)) * 0.03 : 0, p.z);
      g.rotation.y = p.yaw;
    });
    pieces += 2;
  }

  // ---- the watermill at (39,-24): the millhouse on the west bank, the big wheel turning in its race ----------------------
  {
    const mx = 38.8, mz = -24.8;
    const mill = boxShared({
      w: 2.8, d: 2.4, wallH: 2.1, roofH: 1.1, paper: H.paper, seed: seed(),
      paints: { front: paintMillWall, gable: paintMillGable, roof: paintThatch },
      print: { ...H.cardOpts(mx, mz), pxPerUnit: 26 }, cacheKey: 'omill',
    });
    const g = new THREE.Group();
    g.add(mill);
    // the wheel: eight paddles on a cross of spokes, turning on the east wall toward the canal, splashing in the race
    const wheel = new THREE.Group();
    const PADDLE = [[-0.55, -0.16], [0.55, -0.16], [0.55, 0.16], [-0.55, 0.16]];
    const PADDLE_MATS = H.printed(PADDLE, paintWheel, { res: 0.7, cross: true });
    for (let i = 0; i < 8; i++) {
      const arm = new THREE.Group();
      const paddle = makeCard(PADDLE, { materials: PADDLE_MATS, thickness: 0.05, edgeWidth: 0.04 });
      paddle.position.y = 0.95;
      arm.add(paddle);
      // the spoke
      const spoke = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.95), new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 1, side: THREE.DoubleSide }));
      spoke.castShadow = false; spoke.receiveShadow = false;
      spoke.position.y = 0.48;
      arm.add(spoke);
      arm.rotation.x = i * PI / 4;
      wheel.add(arm);
    }
    // the axle
    const axle = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.09), new THREE.MeshStandardMaterial({ color: '#3e3022', roughness: 1, side: THREE.DoubleSide }));
    axle.rotation.y = PI / 2;
    wheel.add(axle);
    stripShadows(wheel, 1.4);   // thin paddles and spokes: no shadow cost
    wheel.position.set(1.65, 1.15, 0.3);
    wheel.rotation.y = PI / 2;   // the wheel plane faces the canal, its axle into the mill wall
    g.add(wheel);
    H.popup(null, null, { node: g, x: mx, z: mz, yaw: PI / 2 + 0.06, height: 3.4, level: true });
    H.glowing(g);
    updaters.push((dt) => { wheel.rotation.x += dt * 1.5; });   // faster than the windmills — driven water
    pieces += 4;
    // the mill race: a flat ribbon of fast water running from the mill back to the canal cut
    {
      const race = makeCard([[-0.55, 0], [0.55, 0], [0.4, 4.6], [-0.35, 4.4]], { paint: paintRace, paper: H.paper, seed: seed(), thickness: 0.03, edgeWidth: 0.03, pxPerUnit: 24, effects: 1 });
      race.rotation.x = -PI / 2;
      race.castShadow = false;
      const rg = new THREE.Group(); rg.add(race);
      rg.position.set(40.3, 0.05, -24.4);
      rg.rotation.y = -0.1;
      H.scene.add(rg);
      pieces++;
    }
    // the miller at the door
    folk.add(mx - 0.6, mz + 1.6, { kind: 'town', yaw: 2.8 });
  }

  // ---- the clotheslines near (37,3): posts + lines merged into one mesh each, bright cloth fluttering loose ----------
  const POSTP = [[-0.06, 0], [0.06, 0], [0.05, 1.15], [-0.05, 1.15]];
  const POST_MATS = H.printed(POSTP, paintWood, { res: 0.6, cross: true });
  const CLOTH_PTS = [[-0.35, 0], [0.35, 0], [0.33, 0.62], [-0.33, 0.62]];
  const clothColours = ['#c85c5c', '#e8d8a8', '#5c7ca8', '#e8e2d2', '#7ca86a'];
  const CLOTH_MATS = clothColours.map((c) => H.printed(CLOTH_PTS, paintCloth(c), { res: 0.7, cross: true }));
  const lines = [
    { x0: 35.6, z0: 2.4, x1: 38.2, z1: 3.2 },
    { x0: 34.8, z0: 4.6, x1: 37.4, z1: 5.6 },
    { x0: 36.6, z0: 1.0, x1: 38.8, z1: 1.8 },
  ];
  // posts merge into ONE mesh; the lines themselves one more; the cloth stays loose — it flaps
  const postPl = [];
  const ropeGeos = [];
  const cloths = [];
  lines.forEach((ln, li) => {
    const dx = ln.x1 - ln.x0, dz = ln.z1 - ln.z0, len = Math.hypot(dx, dz);
    const lineYaw = Math.atan2(dx, dz) - PI / 2;
    for (const [px, pz] of [[ln.x0, ln.z0], [ln.x1, ln.z1]]) {
      postPl.push({ x: px, z: pz, yaw: lineYaw });
    }
    // the line itself: a thin box geometry baked in world space
    const lineGeo = new THREE.BoxGeometry(len, 0.025, 0.025);
    const lm = new THREE.Matrix4().compose(
      new THREE.Vector3((ln.x0 + ln.x1) / 2, 1.12, (ln.z0 + ln.z1) / 2),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, lineYaw + PI / 2, 0)),
      new THREE.Vector3(1, 1, 1));
    lineGeo.applyMatrix4(lm);
    ropeGeos.push(lineGeo);
    // the cloth: small cards hung from the line, flapping — pivots at the line so they swing
    const n = 4;
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / (n + 1);
      const pivot = new THREE.Group();
      pivot.position.set(ln.x0 + dx * u, 1.12, ln.z0 + dz * u);
      pivot.rotation.y = lineYaw + PI / 2;
      const cloth = makeCard(CLOTH_PTS, { materials: CLOTH_MATS[(li * 2 + i) % CLOTH_MATS.length], thickness: 0.03, edgeWidth: 0.03 });
      cloth.position.y = -0.62;
      pivot.add(cloth);
      H.scene.add(pivot);
      cloth.castShadow = false;
      cloths.push({ pivot, ph: li * 2 + i * 1.7 });
    }
    pieces += 6;
  });
  batchCards(H, crossCard(POSTP, { materials: POST_MATS, angle: 90 }), POST_MATS, postPl);
  {
    const ropeMesh = new THREE.Mesh(mergeGeoms(ropeGeos), new THREE.MeshStandardMaterial({ color: '#8a7a5c', roughness: 1 }));
    H.scene.add(ropeMesh);
  }
  updaters.push((dt, t) => {
    for (const { pivot, ph } of cloths) {
      pivot.rotation.z = Math.sin(t * 2.6 + ph) * 0.22;
      pivot.rotation.x = Math.sin(t * 2.1 + ph * 1.3) * 0.12;
    }
  });


  // ---- the fisherman's hut and net rack at the inlet mouth -------------------------------------------------------------
  {
    const hx = 34.6, hz = 6.6;
    const hut = boxShared({
      w: 2.0, d: 1.8, wallH: 1.5, roofH: 0.8, paper: H.paper, seed: seed(),
      paints: { front: paintMillWall, gable: paintMillGable, roof: paintThatch },
      print: { ...H.cardOpts(hx, hz), pxPerUnit: 26 }, cacheKey: 'ohut',
    });
    H.popup(null, null, { node: hut, x: hx, z: hz, yaw: 0.5, height: 2.3, level: true });
    pieces += 2;
    // the net rack: two posts and the net draped between them
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const post = makeCard(POSTP, { materials: POST_MATS, thickness: 0.05, edgeWidth: 0.04 });
      post.position.x = s * 0.8;
      g.add(post);
    }
    const net = makeCard([[-0.8, 0], [0.8, 0], [0.75, 0.85], [-0.75, 0.85]], { paint: paintNet, paper: H.paper, seed: seed(), thickness: 0.03, edgeWidth: 0.03, pxPerUnit: 24, effects: 1 });
    net.position.y = 0.15;
    g.add(net);
    const rackH = H.popup(null, null, { node: g, x: hx + 1.8, z: hz - 0.6, yaw: 0.3, height: 1.2, level: true });
    stripShadows(rackH.group);
    updaters.push((dt, t) => { net.rotation.x = Math.sin(t * 1.7 + 0.4) * 0.05; });
    pieces += 3;
    // the fisherman mending by the rack
    folk.add(hx + 1.2, hz - 1.1, { kind: 'sailor', yaw: -2.6 });
  }

  // the washerwoman at the lines and a carter passing on the west road end
  folk.add(36.4, 3.4, { kind: 'town', yaw: 1.1 });
  folk.add(0, 0, { kind: 'town', path: { pts: [[37, 5.5], [38.5, 3.2], [39.4, 0.5], [39.6, -3]], speed: 1.0, pause: 1.8 } });

  function update(dt, t) {
    for (const u of updaters) u(dt, t);
  }

  H.spots.outskirts = [[38, 1, -10], [38, 0.5, -10]];   // capture look target: towpath, mill and lines

  return {
    update,
    reset() {},
    stats: { pieces, folk: 4 },
  };
}

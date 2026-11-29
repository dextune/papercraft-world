// fill2_sky.js — the LAND east+south pack, L8: THE SKY LAYER (world/plan2/LAND_EASTSOUTH.md), the pack's
// signature. The paper world's empty air filled: three goose V-formations riding big loops (east-west along
// the mountains at alt 12-14, pasture-to-sea at 9-11, over the steppe at 10-12), two paper kites — one above
// the orchard at (14,14), one above the market at (-2,-12) — diamond cards with ribbon tails and thin strings
// down to the ground, swaying in the wind, and two pairs of swallows zigzagging fast over the port town and
// the whaling village. The flocks use the fill_shared birds idiom (instanced cross-cards, one draw per kind)
// re-implemented here with a scale parameter: at the tour camera's dist 90-450 a 1-unit bird silhouette is
// under a pixel, so the sky birds fly at 2.6-3.2x paper scale — papercraft oversized-creature licence, and
// the only way the formations read in the wide shot.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const PI = Math.PI;

// ---- the sky-bird paint: a dark-backed goose/gull silhouette, pale underwing — reads against sky and land -------
function paintSkyBird(P) {
  const { box } = P;
  // a warm russet body with a cream wing flash: geese catching the low sun — readable at tour distance against
  // both the green pasture and the dark woods (a charcoal print hazes to invisible grey; red holds its hue)
  P.gradient('#e8e2d2', '#c2bcaa', 0.4); P.felt(0.4);   // light base — the per-instance tint carries the colour
  P.layer((q) => {
    q.beginPath(); q.moveTo(-box.w / 2, box.h * 0.32);
    q.quadraticCurveTo(0, box.h * 0.58, box.w / 2, box.h * 0.32);
    q.lineTo(box.w / 2, box.h * 0.1); q.quadraticCurveTo(0, box.h * 0.34, -box.w / 2, box.h * 0.1);
    q.closePath(); q.fill();
  }, '#f8f4e6', { lip: 0.1, shadow: 0 });
}
function paintKite(diamond, tail) {
  return (P) => {
    const { box } = P;
    P.gradient(diamond, P2.shade(diamond, -0.12), 0.3); P.felt(0.5);
    // the paper fold seams: a cross through the middle
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.shade(diamond, -0.45), 0.8); q.lineWidth = 1.2 * P.px;
      q.beginPath(); q.moveTo(-box.w / 2, box.h / 2); q.lineTo(box.w / 2, box.h / 2); q.stroke();
      q.beginPath(); q.moveTo(0, 0); q.lineTo(0, box.h); q.stroke();
    });
    // the tail half is the ribbon colour — a two-tone kite
    P.layer((q) => { q.beginPath(); q.moveTo(-box.w / 2, box.h / 2); q.lineTo(0, 0); q.lineTo(box.w / 2, box.h / 2); q.closePath(); q.fill(); }, P2.rgba(tail, 0.85), { lip: 0.2, shadow: 0.1 });
  };
}

// ---- instanced flock: the fill_shared birds idiom (cross-card silhouette, rocking wingbeat) with scale ----------
function makeSkyBirds(H) {
  const SHAPE = [[-0.5, 0.16], [-0.28, 0.22], [-0.08, 0.16], [0, 0.2], [0.08, 0.16], [0.28, 0.22], [0.5, 0.16], [0.3, 0.12], [0.1, 0.1], [0.06, 0.02], [-0.06, 0.02], [-0.1, 0.1], [-0.3, 0.12]];
  const flocks = [];
  function flock({ n = 8, center = [0, 0], radius = 30, alt = [8, 12], speed = 6, seed = 1, formation = 'v', stretch = 1.6, scale = 2.8, spacing = 1 }) {
    const rng = P2.rng(seed * 7919 + 31);
    const birds = [];
    for (let i = 0; i < n; i++) birds.push({
      u: rng(), phase: rng(), flank: i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2),
      jx: (rng() - 0.5) * radius * 0.3, jz: (rng() - 0.5) * radius * 0.3, ja: (rng() - 0.5) * 2,
    });
    flocks.push({ center, radius, alt, speed, formation, stretch, scale, spacing, birds });
  }
  const built = [];
  function finish() {
    const total = flocks.reduce((a, f) => a + f.birds.length, 0);
    if (!total) return;
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(SHAPE.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    const g2 = g1.clone(); g2.rotateY(PI / 2);
    // the sky birds fly horizontal: wings spread in the xz plane, read from the high tour camera — the fill_shared
    // cross stands vertical (a ground-level silhouette), fine for low gulls but invisible edge-on from above
    g1.rotateX(-PI / 2); g2.rotateX(-PI / 2);
    for (const g of [g1, g2]) {
      const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
    }
    // merge the two planes of the cross
    const pos = [], norm = [], uvs = [], idx = [];
    let base = 0;
    for (const g of [g1, g2]) {
      const p = g.getAttribute('position'), nn = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); norm.push(nn.getX(i), nn.getY(i), nn.getZ(i)); uvs.push(u.getX(i), u.getY(i)); }
      for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + base);
      base += p.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    const mats = H.printed([[-0.5, 0], [0.5, 0], [0.5, 0.35], [-0.5, 0.35]], paintSkyBird, { res: 0.8, cross: false });
    const mat = Array.isArray(mats) ? mats[0] : mats;
    mat.side = THREE.DoubleSide;
    const mesh = new THREE.InstancedMesh(geo, mat, total);
    mesh.castShadow = false; mesh.frustumCulled = false; mesh.name = 'fill2:skybirds';
    // russet geese with individual variation: the tint multiplies the pale print so the flock reads warm-red
    // (and its cream belly flash stays cream) even through the distance haze
    {
      const tint = new THREE.Color();
      let ti = 0;
      for (const f of flocks) for (const b of f.birds) {
        if (f.formation === 'pairs') tint.setHSL(0.6, 0.25, 0.2 + b.phase * 0.1);   // swallows: dark blue-black
        else tint.setHSL(0.045 + b.phase * 0.02, 0.62, 0.26 + b.phase * 0.12);
        mesh.setColorAt(ti++, tint);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    H.scene.add(mesh);
    let off = 0;
    for (const f of flocks) { built.push({ f, mesh, off }); off += f.birds.length; }
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function update(dt, t) {
    for (const { f, mesh, off } of built) {
      const T = (2 * PI * f.radius * f.stretch) / Math.max(0.1, f.speed);
      f.birds.forEach((b, i) => {
        let x, y, z, yaw;
        if (f.formation === 'v') {
          const u = ((t / T) + b.u * 0.02) % 1, a = u * PI * 2;
          const back = b.flank === 0 ? 0 : Math.abs(b.flank) * 2.6 * f.spacing;
          const side = Math.sign(b.flank) * Math.abs(b.flank) * 2.1 * f.spacing;
          const ua = a - back / (f.radius * f.stretch);
          x = f.center[0] + Math.cos(ua) * f.radius * f.stretch + Math.cos(ua + PI / 2) * side;
          z = f.center[1] + Math.sin(ua) * f.radius + Math.sin(ua + PI / 2) * side;
          yaw = Math.atan2(Math.cos(ua) * f.radius, -Math.sin(ua) * f.radius * f.stretch);
          y = f.alt[0] + (f.alt[1] - f.alt[0]) * (0.5 + 0.5 * Math.sin(t * 0.13 + b.phase * 7));
        } else {
          // pairs: fast erratic swallows
          const u = ((t * f.speed * 0.02) + b.u) % 1, a = u * PI * 2;
          x = f.center[0] + Math.cos(a) * f.radius * 0.5 + Math.sin(t * 1.7 + b.phase * 9) * 3 + b.jx * 0.3;
          z = f.center[1] + Math.sin(a * 1.3) * f.radius * 0.4 + b.jz * 0.3;
          y = f.alt[0] + (f.alt[1] - f.alt[0]) * (0.5 + 0.5 * Math.sin(t * 0.9 + b.phase * 11)) + b.ja * 0.4;
          yaw = a + PI / 2 + Math.sin(t * 1.3 + b.phase * 5) * 0.6;
        }
        const rock = Math.sin(t * 7 + b.phase * 21) * 0.35;
        _p.set(x, y, z);
        _e.set(0, yaw + PI, rock, 'YXZ');
        _q.setFromEuler(_e);
        _s.setScalar(f.scale);
        _m.compose(_p, _q, _s);
        mesh.setMatrixAt(off + i, _m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { flock, finish, update };
}

// =================================================================================================================
export function buildSkyZone(H, rect, folk, ctx) {
  const rng = P2.rng(7300);
  const updaters = [];
  let pieces = 0;

  // ---- the three V-formations ----------------------------------------------------------------------------------
  const sky = makeSkyBirds(H);
  // (a) 9 birds along the mountains east-west: centre (-10,-55), radius 60 stretch 2.2, alt 12-14
  sky.flock({ n: 9, center: [-10, -55], radius: 60, stretch: 2.2, alt: [12, 14], speed: 7, seed: 71, formation: 'v', scale: 3.0, spacing: 1.1 });
  // (b) 7 birds pasture to sea: centre (10,20), radius 45 stretch 1.8, alt 9-11
  sky.flock({ n: 7, center: [10, 20], radius: 45, stretch: 1.8, alt: [9, 11], speed: 6.5, seed: 72, formation: 'v', scale: 2.6, spacing: 1.0 });
  // (c) 7 birds over the steppe: centre (80,-15), radius 35, alt 10-12
  sky.flock({ n: 7, center: [80, -15], radius: 35, stretch: 1.5, alt: [10, 12], speed: 6, seed: 73, formation: 'v', scale: 2.6, spacing: 1.0 });
  pieces += 23;

  // ---- the swallow pairs: fast zigzags over the port town and the whaling village ------------------------------
  sky.flock({ n: 4, center: [52, -2], radius: 16, alt: [5, 9], speed: 9, seed: 74, formation: 'pairs', scale: 1.6 });
  sky.flock({ n: 4, center: [-114, 2], radius: 12, alt: [4, 7], speed: 8.5, seed: 75, formation: 'pairs', scale: 1.6 });
  pieces += 8;
  sky.finish();
  updaters.push((dt, t) => sky.update(dt, t));

  // ---- the paper kites: diamond + ribbon tail + string, static-anchored above the orchard and the market --------
  const KITE_PTS = [[0, 0], [0.75, 0.95], [0, 1.9], [-0.75, 0.95]];

  function makeKite(kx, kz, alt, diamond, tail, anchorYaw, phase) {
    // the kite group hangs at altitude; a thin string runs down to the ground anchor
    const KM = H.printed(KITE_PTS, paintKite(diamond, tail), { res: 1, cross: true });
    // the diamond is cut to its real silhouette (a rectangle card reads as a flag, not a kite)
    const kgeo = new THREE.ShapeGeometry(new THREE.Shape(KITE_PTS.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    {
      const pos = kgeo.getAttribute('position'), uv = kgeo.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
      kgeo.translate(0, -0.92, 0);   // pivot at the kite's belly centre so the sway rocks it naturally
    }
    const km = Array.isArray(KM) ? KM[0] : KM;
    km.side = THREE.DoubleSide;
    const kite = new THREE.Mesh(kgeo, km);
    kite.scale.setScalar(3.0);
    const kg = new THREE.Group();   // the sway pivot at the kite itself
    kite.castShadow = false;
    kg.add(kite);
    // the ribbon tail: three little bow cards stepping down from the diamond's bottom tip
    const bows = [];
    for (let i = 0; i < 3; i++) {
      const bow = new THREE.Mesh(
        new THREE.PlaneGeometry((0.34 - i * 0.06) * 1.8, 0.22),
        new THREE.MeshStandardMaterial({ color: tail, roughness: 1, side: THREE.DoubleSide })
      );
      bow.position.set(Math.sin(i * 1.8) * 0.12, -1.35 - i * 0.5, 0);   // the tail hangs from the scaled diamond's bottom tip
      bow.rotation.z = 0.5 - i * 0.3;
      bow.castShadow = false;
      kg.add(bow);
      bows.push(bow);
    }
    kg.position.set(kx, alt, kz);
    kg.rotation.y = anchorYaw;
    H.scene.add(kg);
    pieces += 4;
    // the string: a thin line card from the kite belly down to the ground anchor, kept taut by aligning to the kite
    const stringLen = Math.hypot(alt, 1.6) + 0.4;
    const string = new THREE.Mesh(
      new THREE.PlaneGeometry(0.016, stringLen),
      new THREE.MeshBasicMaterial({ color: '#8a8474', side: THREE.DoubleSide })
    );
    string.castShadow = false;
    H.scene.add(string);
    pieces++;
    // the ground anchor: the string meets the page a step downwind of the kite
    const ax = kx - Math.sin(anchorYaw) * 1.6, az = kz - Math.cos(anchorYaw) * 1.6;
    const _v = new THREE.Vector3(), _vk = new THREE.Vector3();
    updaters.push((dt, t) => {
      // papery sway: slow yaw wander + pitch bob, the tail bows fluttering faster
      kg.rotation.y = anchorYaw + Math.sin(t * 0.6 + phase) * 0.35;
      kg.rotation.z = Math.sin(t * 0.9 + phase * 2) * 0.14;
      kg.rotation.x = Math.sin(t * 0.45 + phase) * 0.1 - 0.12;
      bows.forEach((b, bi) => {
        b.rotation.z = 0.5 - bi * 0.3 + Math.sin(t * 3.2 + phase + bi * 1.4) * 0.5;
        b.position.x = Math.sin(bi * 1.8 + t * 1.6) * 0.09;
      });
      // keep the string glued: midpoint between kite belly and the ground anchor, tilted along the run
      kite.getWorldPosition(_vk);
      const mx = (_vk.x + ax) / 2, my = (_vk.y + 0.02) / 2, mz = (_vk.z + az) / 2;
      string.position.set(mx, my, mz);
      const dx = _vk.x - ax, dy = _vk.y - 0.02, dz = _vk.z - az;
      const len = Math.hypot(dx, dy, dz) || 1;
      string.scale.y = len / stringLen;
      string.rotation.set(0, Math.atan2(dx, dz), 0);
      string.rotateX(Math.acos(Math.max(-1, Math.min(1, dy / len))) - PI);
    });
    // the child holding the string — small folk at the anchor (orchard child, market child)
    folk.add(ax, az, { kind: 'child', yaw: anchorYaw });
  }
  makeKite(14, 14, 8, '#c8503c', '#e8c04a', 0.35, 0);
  makeKite(-2, -12, 7, '#3e6a92', '#c8503c', -0.25, 2.4);

  return {
    update(dt, t) { for (const u of updaters) u(dt, t); },
    reset() {},
  };
}

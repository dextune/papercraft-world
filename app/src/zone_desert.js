// zone_desert.js — the sand sea NE: layered dune ridges, the camel caravan walking a long looping
// path (rocking hinged camel cards, every 4th with a rider folk aboard), the oasis with palms and a
// pool, a far sandstorm haze wall, a ruined arch. Idioms copied from chapters/10_desert/*.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const C = {
  sand0: '#e8c88a', sand1: '#e0b878', sand2: '#c89968', sand3: '#b8825a',
  sandLight: '#f4dfa8', cream: '#f8ecd0',
  violet: '#8a5a78', violetDeep: '#6a4460',
  teal: '#2e7a74', tealDeep: '#1e5652',
  palm: '#3e7a4a', palmMid: '#2e6238', palmDark: '#244e30', reed: '#6a8a4a',
  rock: '#a8846a', rockLight: '#c4a080', straw: '#c8a45a', rust: '#8a5a34',
  camel: '#b98a58', camelDark: '#8a6240', camelLight: '#d8b078',
  robe1: '#8a4a3a', robe2: '#4a5a7a', robe3: '#c8b090', robe4: '#6a4a68',
  haze: '#e8bc78', hazeDeep: '#c89858',
};
const DK = '#6a3f68';
const TAU = Math.PI * 2;
const rng = P2.rng(7000);

export function buildDesertZone(H, zone, folk, ctx) {
  const X0 = zone.cx - zone.w / 2 + 7, X1 = zone.cx + zone.w / 2 - 7;   // [73, 131]
  const Z0 = zone.cz - zone.h / 2 + 7, Z1 = zone.cz + zone.h / 2 - 7;   // [-79, -41]
  const POOL = { x: 90, z: -50 };

  // ----------------------------------------------------------------------------------------------------------------------
  // dune ridge stacks: nested sails back tall / front low, light side pale / shadow side violet-warm
  // ----------------------------------------------------------------------------------------------------------------------
  const paintDuneLight = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.sandLight, 0.12), P2.shade(C.sand1, -0.04), 0.12); P.felt(0.6);
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.mix('#7a4a24', C.sand3, 0.4), 0.55); q.lineWidth = 1.6 * P.px; q.lineCap = 'round';
      q.beginPath();
      for (let i = 0; i <= 20; i++) { const u = i / 20, x = box.x0 + box.w * u, y = box.y1 - box.h * (0.06 + 0.1 * Math.sin(u * 9 + 2) ** 2); (i ? q.lineTo : q.moveTo).call(q, x, y); }
      q.stroke();
      q.strokeStyle = P2.rgba(P2.mix(C.sand3, '#a07038', 0.5), 0.3); q.lineWidth = 1.1 * P.px;
      for (let i = 0; i < 14; i++) {
        const x = box.x0 + box.w * (0.05 + 0.9 * P.r()), y = box.y0 + box.h * (0.12 + 0.6 * P.r() * P.r());
        const l = box.w * (0.05 + 0.06 * P.r()), bow = l * 0.3 * (P.r() - 0.3);
        q.beginPath(); q.moveTo(x - l / 2, y); q.quadraticCurveTo(x, y - bow, x + l / 2, y - bow * 0.3); q.stroke();
      }
    });
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.14); }, P2.mix(C.sand2, C.sand3, 0.4), { lip: 0, shadow: 0, rim: 0 });
    P.marks('dab', { color: P2.shade(C.sand1, -0.2), alpha: 0.2, size: 0.06, density: 0.8 });
    P.innerShade(DK, { alpha: 0.2, blurPx: 9 });
  };
  const paintDuneShade = (P) => {
    const { box } = P;
    P.gradient(P2.mix(C.sand2, C.violet, 0.22), P2.mix(C.sand3, C.violetDeep, 0.3), 0.25); P.felt(0.6);
    P.draw((q) => {
      q.strokeStyle = P2.rgba(P2.mix(C.violetDeep, '#5a3448', 0.5), 0.5); q.lineWidth = 1.5 * P.px; q.lineCap = 'round';
      q.beginPath();
      for (let i = 0; i <= 20; i++) { const u = i / 20, x = box.x0 + box.w * u, y = box.y1 - box.h * (0.06 + 0.1 * Math.sin(u * 9 + 2) ** 2); (i ? q.lineTo : q.moveTo).call(q, x, y); }
      q.stroke();
    });
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.18); }, P2.mix(C.violetDeep, C.sand3, 0.5), { lip: 0, shadow: 0, rim: 0 });
    P.marks('dab', { color: P2.mix(C.violetDeep, C.sand3, 0.4), alpha: 0.22, size: 0.07, density: 0.9 });
    P.innerShade(P2.mix(C.violetDeep, '#2e1a30', 0.4), { alpha: 0.28, blurPx: 9 });
  };
  const RIDGES = [
    { x: 82, z: -74, w: 24, h: 4.4, yaw: 0.18 }, { x: 112, z: -76, w: 22, h: 4.0, yaw: -0.1 },
    { x: 98, z: -68, w: 26, h: 4.6, yaw: 0.12 }, { x: 78, z: -58, w: 18, h: 3.4, yaw: 0.3 },
    { x: 122, z: -62, w: 16, h: 3.0, yaw: 0.1 }, { x: 104, z: -56, w: 20, h: 3.8, yaw: -0.14 },
    { x: 84, z: -46, w: 17, h: 3.2, yaw: 0.22 }, { x: 118, z: -48, w: 15, h: 2.8, yaw: -0.2 },
  ];
  for (const R of RIDGES) {
    H.stack(R.x, R.z, [
      { pts: P2.shape.hill(rng, { w: R.w, h: R.h, bumps: 3 }), paint: paintDuneShade, d: -R.w * 0.05 },
      { pts: P2.shape.hill(rng, { w: R.w * 0.82, h: R.h * 0.72, bumps: 3 }), paint: paintDuneLight, d: R.w * 0.03 },
      { pts: P2.shape.hill(rng, { w: R.w * 0.6, h: R.h * 0.45, bumps: 2 }), paint: paintDuneLight, d: R.w * 0.1 },
    ], { yaw: R.yaw, res: 0.8 });
  }

  // ----------------------------------------------------------------------------------------------------------------------
  // the camel caravan: drawn camels walking a long closed loop, rocking as they go
  // ----------------------------------------------------------------------------------------------------------------------
  function drawCamel(g, ink, variant) {
    const body = ink(C.camel), dark = ink(C.camelDark), light = ink(C.camelLight);
    const packC = ink(variant % 3 === 0 ? C.robe1 : variant % 3 === 1 ? C.robe2 : '#a04838');
    g.fillStyle = dark;
    for (const [lx, sw] of [[-0.78, -0.16], [0.5, 0.14]]) {
      g.beginPath(); g.moveTo(lx - 0.04, 0.9); g.lineTo(lx + 0.05, 0.9);
      g.lineTo(lx + 0.05 + sw, 0.03); g.lineTo(lx - 0.01 + sw, 0.03); g.closePath(); g.fill();
    }
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-0.98, 1.02);
    g.quadraticCurveTo(-1.08, 1.28, -0.72, 1.36);
    g.quadraticCurveTo(-0.52, 1.52, -0.32, 1.5);
    g.quadraticCurveTo(-0.2, 1.86, 0.02, 1.84);
    g.quadraticCurveTo(0.26, 1.8, 0.38, 1.46);
    g.quadraticCurveTo(0.56, 1.36, 0.62, 1.18);
    g.quadraticCurveTo(0.68, 1.0, 0.45, 0.94);
    g.quadraticCurveTo(0.0, 0.82, -0.5, 0.86);
    g.quadraticCurveTo(-0.88, 0.88, -0.98, 1.02);
    g.closePath(); g.fill();
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(0.42, 1.28);
    g.quadraticCurveTo(0.62, 1.5, 0.7, 1.86);
    g.quadraticCurveTo(0.74, 2.08, 0.85, 2.18);
    g.lineTo(1.0, 2.22);
    g.lineTo(1.16, 2.12);
    g.lineTo(1.13, 2.02);
    g.quadraticCurveTo(1.0, 2.02, 0.94, 1.94);
    g.quadraticCurveTo(0.88, 1.7, 0.8, 1.44);
    g.quadraticCurveTo(0.74, 1.24, 0.64, 1.14);
    g.closePath(); g.fill();
    g.fillStyle = dark;
    g.beginPath(); g.moveTo(0.93, 2.2); g.lineTo(0.97, 2.3); g.lineTo(1.02, 2.2); g.closePath(); g.fill();
    if (variant % 4 === 2) {
      g.fillStyle = ink(variant % 8 === 2 ? C.robe2 : C.robe4);
      g.beginPath();
      g.moveTo(-0.22, 1.78); g.quadraticCurveTo(-0.26, 2.04, -0.16, 2.1);
      g.quadraticCurveTo(-0.1, 2.3, -0.02, 2.12);
      g.quadraticCurveTo(0.08, 1.98, 0.04, 1.76);
      g.closePath(); g.fill();
      g.fillStyle = ink(C.cream);
      g.beginPath(); g.arc(-0.08, 2.2, 0.09, 0, 7); g.fill();
      g.fillStyle = ink(P2.shade(C.robe4, -0.2));
      g.beginPath(); g.moveTo(-0.1, 1.8); g.lineTo(-0.02, 1.8); g.lineTo(-0.04, 1.5); g.lineTo(-0.12, 1.5); g.closePath(); g.fill();
    } else {
      g.fillStyle = packC;
      g.beginPath();
      g.moveTo(-0.36, 1.7); g.lineTo(0.16, 1.7); g.lineTo(0.12, 1.2); g.lineTo(-0.32, 1.2);
      g.closePath(); g.fill();
      g.strokeStyle = ink(P2.shade('#a04838', -0.3), 'print'); g.lineWidth = 0.025;
      for (let i = 0; i < 6; i++) { const x = -0.3 + i * 0.08; g.beginPath(); q_moveTo(g, x, 1.2); g.lineTo(x, 1.1); g.stroke(); }
      g.fillStyle = ink(C.cream);
      g.beginPath(); g.ellipse(-0.1, 1.74, 0.22, 0.06, 0, 0, 7); g.fill();
      g.strokeStyle = ink('#6a4428', 'print'); g.lineWidth = 0.02;
      g.beginPath(); g.moveTo(-0.36, 1.42); g.lineTo(0.14, 1.42); g.stroke();
    }
    g.fillStyle = light;
    for (const [lx, sw] of [[-0.62, 0.2], [0.6, -0.17]]) {
      g.beginPath(); g.moveTo(lx - 0.045, 0.88); g.lineTo(lx + 0.05, 0.88);
      g.lineTo(lx + 0.06 + sw, 0.03); g.lineTo(lx - 0.01 + sw, 0.03); g.closePath(); g.fill();
    }
    g.strokeStyle = ink(C.camelDark, 'print'); g.lineWidth = 0.032;
    g.beginPath(); g.moveTo(-1.0, 1.15); g.quadraticCurveTo(-1.12, 0.85, -1.06, 0.55); g.stroke();
    g.strokeStyle = ink('#5a3820', 'print'); g.lineWidth = 0.02;
    g.beginPath(); g.moveTo(0.4, 1.35); g.lineTo(0.7, 1.05); g.stroke();
    g.fillStyle = ink('#3a2010', 'print');
    g.beginPath(); g.arc(0.98, 2.1, 0.026, 0, 7); g.fill();
    g.strokeStyle = ink(P2.rgba(C.camelDark, 0.5), 'print'); g.lineWidth = 0.022;
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(-0.5 + i * 0.2, 1.05 + 0.05 * Math.sin(i * 2.4)); g.quadraticCurveTo(-0.42 + i * 0.2, 0.98, -0.32 + i * 0.2, 1.04); g.stroke();
    }
  }
  function q_moveTo(g, x, y) { g.moveTo(x, y); }

  // shared prints: pack and rider variants
  const camelPieces = [0, 2].map((v) => P2.drawnPiece((g, ink) => drawCamel(g, ink, v), { w: 2.9, h: 2.42, res: 60, simplify: 0.7 }));
  const CAMEL_MATS = camelPieces.map(([pts, paint]) => ({ pts, mats: H.printed(pts, paint, { res: 0.95, cross: true }) }));

  // the loop: a long closed circuit round the dunes, swinging wide past the oasis pool
  const ctrl = [
    [76, -70], [90, -74], [108, -72], [124, -66], [128, -56], [120, -48],
    [106, -44], [95, -46], [86, -47], [78, -52], [74, -60],
  ];
  const line = P2.pathLine(ctrl, { step: 0.4 });
  // close the loop: append the return arc points (pathLine is open; wrap by sampling indices modulo)
  const pts = line.pts;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  // closing segment back to the start
  const closeLen = Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  const totalLen = cum[cum.length - 1] + closeLen;
  function atLen(s) {
    s = ((s % totalLen) + totalLen) % totalLen;
    if (s > cum[cum.length - 1]) {
      const k = (s - cum[cum.length - 1]) / closeLen;
      return [lerp(pts[pts.length - 1][0], pts[0][0], k), lerp(pts[pts.length - 1][1], pts[0][1], k)];
    }
    let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const k = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
  }
  function tanAt(s) {
    const a = atLen(s - 0.6), b = atLen(s + 0.6);
    const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
    return [dx / n, dz / n];
  }

  const camels = [];
  const NCAMEL = 12;
  const offsets = [];
  let along = 0;
  for (let i = 0; i < NCAMEL; i++) { if (i) along += 4.2 + rng() * 1.6; offsets.push(along); }
  const SPAN = along;
  for (let i = 0; i < NCAMEL; i++) {
    const rider = i % 4 === 2;
    const cm = CAMEL_MATS[rider ? 1 : 0];
    const h = H.popup(cm.pts, null, {
      x: ctrl[0][0], z: ctrl[0][1], materials: cm.mats, cross: true, self: true,
      scale: 1.35 + rng() * 0.18, level: true,
    });
    camels.push({ h, back: offsets[i], lat: (rng() - 0.5) * 1.6, phase: (i % 2) * Math.PI + rng() * 0.4, rider });
  }
  // riders on the camels that carry one: robed folk matching each camel's slot (y above the hump)
  const riders = camels.filter((c) => c.rider).map((c) => {
    const it = folk.add(ctrl[0][0], ctrl[0][1], { y: 2.0, yaw: 0, kind: 'robed' });
    return { it, c };
  });
  // robed walkers alongside the string
  const walkers = [];
  for (let i = 0; i < 5; i++) {
    const tm = null;
    walkers.push({ back: (i + 0.5) / 5 * SPAN + (rng() - 0.5) * 1.2, lat: (rng() < 0.5 ? -1 : 1) * (1.2 + rng() * 0.8) });
  }
  walkers.forEach((w) => { w.it = folk.add(ctrl[0][0], ctrl[0][1], { yaw: 0, kind: 'robed' }); });

  const STEP_F = 2.1;
  const SPEED = 1.05;   // units per second round the loop
  function pose(unit, lead, t, isCamel) {
    const s = lead - unit.back;
    const [x, z] = atLen(s);
    const [tx, tz] = tanAt(s);
    const px = x - tz * unit.lat, pz = z + tx * unit.lat;
    const yaw = Math.atan2(tz, tx) + Math.PI / 2;
    const rock = 3.4 * Math.PI / 180 * Math.sin(t * STEP_F * Math.PI * 2 + unit.phase);
    const bob = 0.03 * Math.abs(Math.sin(t * STEP_F * Math.PI * 2 + unit.phase));
    if (unit.h) {
      unit.h.group.position.set(px, 0.02, pz);
      unit.h.group.rotation.y = yaw;
      unit.h.pivot.rotation.z = rock;
      unit.h.pivot.position.y = bob;
    }
    return [px, pz, yaw];
  }

  // ----------------------------------------------------------------------------------------------------------------------
  // the oasis: palms round a printed pool decal, reed tufts, sparkles
  // ----------------------------------------------------------------------------------------------------------------------
  // the pool: a flat printed decal lying on the page (the ground print is scene-owned; this is a card laid flat)
  const paintPool = (P) => {
    const { box } = P;
    P.gradient(C.teal, C.tealDeep, 0.4); P.felt(0.5);
    P.draw((q) => {
      q.strokeStyle = P2.rgba('#cfe8d8', 0.55); q.lineWidth = 1.0 * P.px; q.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = P.r() * TAU, r0 = box.w * 0.14 + P.r() * box.w * 0.3;
        const x = box.x0 + box.w / 2 + Math.cos(a) * r0, y = box.y0 + box.h / 2 + Math.sin(a) * r0 * 0.62;
        q.beginPath(); q.moveTo(x - box.w * 0.03, y); q.quadraticCurveTo(x, y - box.h * 0.012, x + box.w * 0.03, y); q.stroke();
      }
      // palm reflections: dark green strokes radiating inward at the rim
      q.strokeStyle = P2.rgba(P2.mix(C.palmDark, C.tealDeep, 0.5), 0.4); q.lineWidth = 1.4 * P.px;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        const x = box.x0 + box.w / 2 + Math.cos(a) * box.w * 0.42, y = box.y0 + box.h / 2 + Math.sin(a) * box.h * 0.4;
        q.beginPath(); q.moveTo(x, y); q.lineTo(x - Math.cos(a) * box.w * 0.07, y - Math.sin(a) * box.h * 0.07); q.stroke();
      }
    });
    P.innerShade(C.tealDeep, { alpha: 0.25, blurPx: 8 });
  };
  const POOL_PTS = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU;
    POOL_PTS.push([Math.cos(a) * 5.2 * (0.85 + 0.15 * Math.sin(a * 3 + 1)), Math.sin(a) * 3.6 * (0.85 + 0.15 * Math.sin(a * 2))]);
  }
  {
    const [poolMat] = H.printed(POOL_PTS, paintPool, { res: 0.9 });
    const geo = new THREE.ShapeGeometry(new THREE.Shape(POOL_PTS.map(([x, y]) => new THREE.Vector2(x, -y))));
    // map uvs from shape coords so the print lands right
    const mesh = new THREE.Mesh(geo, poolMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(POOL.x, 0.04, POOL.z);
    H.scene.add(mesh);
    // UV fix: ShapeGeometry uvs are shape-space xy — matches paperkit expectations loosely; good enough at this scale
  }

  // palms: one shared print, crosses round the pool
  function palmShape() {
    const pts2 = [];
    const tw = 0.09, th = 1.02, cx = 0.04, cy = th + 0.1;
    pts2.push([-tw, 0], [tw, 0], [cx + tw * 0.7, cy - 0.06]);
    const blades = [];
    for (let i = 0; i < 7; i++) {
      const u = i / 6, a = Math.PI * (0.06 + 0.88 * u);
      const L = 0.62 + 0.22 * Math.sin(u * Math.PI);
      blades.push({ a, L, w: 0.085 });
    }
    for (const b of blades) {
      const dx = Math.cos(b.a), dy = Math.sin(b.a), px = -dy, py = dx;
      const droop = b.L * 0.34;
      const tx = cx + dx * b.L, ty = cy + dy * b.L * 0.72 - droop * (Math.abs(dx) > 0.3 ? 1 : 0.2);
      pts2.push([cx + dx * 0.1 + px * b.w, cy + dy * 0.1 + py * b.w]);
      pts2.push([cx + dx * b.L * 0.55 + px * b.w * 0.62, cy + dy * b.L * 0.55 * 0.72 + py * b.w * 0.62 - droop * 0.3]);
      pts2.push([tx, ty]);
      pts2.push([cx + dx * b.L * 0.55 - px * b.w * 0.62, cy + dy * b.L * 0.55 * 0.72 - py * b.w * 0.62 - droop * 0.3]);
      pts2.push([cx + dx * 0.1 - px * b.w, cy + dy * 0.1 - py * b.w]);
    }
    pts2.push([cx - tw * 0.7, cy - 0.06]);
    return pts2;
  }
  function paintPalm(P) {
    const { box } = P;
    P.gradient(P2.shade(C.palmMid, 0.15), P2.shade(C.palmDark, 0.05), 0.3); P.felt(0.55);
    P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0 - 1, box.w * 0.16, box.h * 0.34); }, '#8a6238', { lip: 0.4, shadow: 0.5, rim: 0 });
    const crx = box.x0 + box.w * 0.5 + 0.04, cry = box.y0 + 1.12;
    for (const [k, col, lift] of [[0, C.palmDark, 0], [1, C.palmMid, 0.015], [2, C.palm, 0.03], [3, '#5a9455', 0.05]]) {
      P.layer((q) => {
        for (let i = 0; i < 7; i++) {
          const u = i / 6, a = Math.PI * (0.06 + 0.88 * u) + k * 0.03;
          const L = 0.62 + 0.22 * Math.sin(u * Math.PI) - k * 0.05;
          const dx = Math.cos(a), dy = Math.sin(a);
          const w0 = 0.05 - k * 0.006;
          const droop = L * 0.34 * (Math.abs(dx) > 0.3 ? 1 : 0.2);
          const tx = crx + dx * L, ty = cry + lift + dy * L * 0.72 - droop;
          const mx = crx + dx * L * 0.5, my = cry + lift + dy * L * 0.4 - droop * 0.3;
          q.beginPath();
          q.moveTo(crx - dy * w0, cry + lift + dx * w0);
          q.quadraticCurveTo(mx - dy * w0 * 0.5, my, tx, ty);
          q.quadraticCurveTo(mx + dy * w0 * 0.5, my, crx + dy * w0, cry + lift - dx * w0);
          q.closePath(); q.fill();
        }
      }, col, { lip: 0.7, shadow: 0.8, rim: 0.3, depth: 0.8 });
    }
    P.draw((q) => {
      q.fillStyle = P2.rgba('#c87830', 0.9);
      for (const [ox, oy] of [[-0.04, 0], [0.05, -0.02], [0, 0.03]]) {
        for (let i = 0; i < 5; i++) { q.beginPath(); q.arc(box.x0 + box.w * (0.5 + ox) + (P.r() - 0.5) * box.w * 0.05, box.y0 + box.h * (0.4 + oy) + P.r() * box.h * 0.04, box.w * 0.013, 0, 7); q.fill(); }
      }
    });
    P.marks('dab', { color: P2.mix(C.palmDark, C.palmMid, 0.5), alpha: 0.25, size: 0.06, density: 0.8 });
    P.innerShade(P2.mix(C.palmDark, '#1a2e1a', 0.4), { alpha: 0.22, blurPx: 7 });
  }
  const palmPts = palmShape();
  const PALM_MATS = H.printed(palmPts, paintPalm, { res: 0.9, cross: true });
  const PALMS = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rng() * 0.3;
    PALMS.push([POOL.x + Math.cos(a) * (6.2 + rng() * 1.4), POOL.z + Math.sin(a) * (4.8 + rng() * 1.2)]);
  }
  PALMS.forEach(([px, pz], i) => {
    H.popup(palmPts, null, {
      x: px, z: pz, cross: true, materials: PALM_MATS, scale: 1.5 + (i % 4) * 0.28 + rng() * 0.1,
      sway: 0.35, res: 0.9,
    });
  });

  // reed tufts round the shore
  const reedPts = [[-0.16, 0], [-0.13, 0.8], [-0.06, 0.3], [-0.02, 1.05], [0.02, 0.34], [0.08, 0.9], [0.12, 0.25], [0.16, 0]];
  const paintReed = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.reed, 0.15), P2.shade(C.palmMid, -0.05), 0.4); P.felt(0.5);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.25); }, C.palmMid, { lip: 0.2, shadow: 0.4, rim: 0 });
    P.innerShade(P2.mix(C.palmDark, '#1a2e1a', 0.3), { alpha: 0.2, blurPx: 4 });
  };
  const REED_MATS = H.printed(reedPts, paintReed, { res: 0.8, cross: true });
  for (let i = 0; i < 18; i++) {
    const a = rng() * TAU, rr = 5.0 + rng() * 2.2;
    const x = POOL.x + Math.cos(a) * rr * 1.15, z = POOL.z + Math.sin(a) * rr * 0.85;
    H.popup(reedPts, null, { x, z, cross: rng() < 0.5, materials: REED_MATS, scale: 0.8 + rng() * 0.5, sway: 0.5, res: 0.8 });
  }

  // dry grass tufts scattered in the dunes
  const tuftPts = [[-0.3, 0], [-0.24, 0.42], [-0.12, 0.18], [-0.05, 0.62], [0.02, 0.3], [0.1, 0.72], [0.16, 0.26], [0.26, 0.5], [0.3, 0]];
  const paintTuft = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.straw, 0.2), P2.shade(C.straw, -0.2), 0.3); P.felt(0.5);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, P2.mix(C.straw, C.rust, 0.5), { lip: 0.3, shadow: 0.4, rim: 0 });
    P.innerShade(P2.shade(C.sand3, -0.4), { alpha: 0.25, blurPx: 4 });
  };
  const TUFT_MATS = H.printed(tuftPts, paintTuft, { res: 0.8, cross: true });
  const inOasis = (x, z) => ((x - POOL.x) / 8.5) ** 2 + ((z - POOL.z) / 6.5) ** 2 < 1;
  let tufts = 0;
  for (let tries = 0; tries < 400 && tufts < 60; tries++) {
    const x = X0 + rng() * (X1 - X0), z = Z0 + rng() * (Z1 - Z0);
    if (inOasis(x, z) && rng() < 0.7) continue;
    if (Math.sin(x * 0.11 + z * 0.07) * Math.sin(z * 0.13 - x * 0.05) < 0.05 && rng() < 0.8) continue;
    H.popup(tuftPts, null, { x, z, cross: rng() < 0.4, materials: TUFT_MATS, scale: 0.7 + rng() * 0.6, sway: 0.4, res: 0.75 });
    tufts++;
  }

  // ---- the ruined arch: two piers and a broken span, cross-cards of warm rock
  const paintRuin = (P) => {
    const { box } = P;
    P.gradient(C.rockLight, P2.mix(C.rock, C.violet, 0.25), 0.35); P.felt(0.6);
    P.layer((q) => {
      q.beginPath(); q.moveTo(box.x0, box.y0); q.lineTo(box.x0 + box.w * 0.34, box.y0 + box.h * 0.52); q.lineTo(box.x0 + box.w * 0.58, box.y0 + box.h * 0.3);
      q.lineTo(box.x0 + box.w * 0.78, box.y0 + box.h * 0.6); q.lineTo(box.x1, box.y0 + box.h * 0.22); q.lineTo(box.x1, box.y0); q.closePath(); q.fill();
    }, P2.mix(C.rock, C.violetDeep, 0.3), { lip: 0.3, shadow: 0.5, rim: 0 });
    P.marks('hatch', { color: P2.mix(C.rock, C.violetDeep, 0.5), alpha: 0.4, size: 0.1, angle: 1.1, width: 1.2 });
    P.draw((q) => {   // block courses
      q.strokeStyle = P2.rgba(P2.mix(C.rock, C.violetDeep, 0.6), 0.5); q.lineWidth = 0.9 * P.px;
      for (let i = 1; i < 5; i++) { const y = box.y0 + box.h * (i / 5); q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y + box.h * 0.02); q.stroke(); }
    });
    P.innerShade(DK, { alpha: 0.3, blurPx: 7 });
  };
  const pierPts = [[-0.5, 0], [0.5, 0], [0.42, 3.4], [-0.38, 3.6]];
  const RUIN_MATS = H.printed(pierPts, paintRuin, { res: 0.9, cross: true });
  const archX = 113, archZ = -52;
  H.popup(pierPts, null, { x: archX - 2.2, z: archZ, cross: true, materials: RUIN_MATS, scale: 1.1, yaw: 0.3, sway: 0 });
  H.popup(pierPts, null, { x: archX + 2.2, z: archZ + 0.4, cross: true, materials: RUIN_MATS, scale: 0.95, yaw: 0.3, sway: 0 });
  // the fallen lintel: a long broken slab leaning against the nearer pier
  const spanPts = [[-2.6, 0], [2.4, 0.3], [2.5, 1.0], [-2.5, 0.8]];
  H.popup(spanPts, paintRuin, { x: archX + 0.4, z: archZ - 1.6, yaw: 0.9, sway: 0, res: 0.9 });

  // ---- the far sandstorm haze wall: big translucent amber sheets standing at the east rim, slowly breathing
  const paintHaze = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.haze, 0.42), P2.mix(C.hazeDeep, C.sand2, 0.3), 0.5); P.felt(0.55);
    P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.35); }, P2.mix(C.hazeDeep, C.sand3, 0.4), { lip: 0, shadow: 0, rim: 0, alpha: 0.7 });
    P.layer((q) => {
      for (let i = 0; i < 5; i++) {
        const y = box.y0 + box.h * (0.3 + i * 0.14);
        q.beginPath(); q.moveTo(box.x0 - 1, y);
        for (let k = 0; k <= 8; k++) q.lineTo(box.x0 + box.w * (k / 8), y + Math.sin(k * 1.7 + i * 2.2) * box.h * 0.05);
        q.lineTo(box.x1 + 1, y - box.h * 0.09); q.lineTo(box.x0 - 1, y - box.h * 0.09); q.closePath(); q.fill();
      }
    }, P2.shade(C.haze, 0.42), { lip: 0, shadow: 0, rim: 0, alpha: 0.6 });
    P.marks('dab', { color: P2.mix(C.hazeDeep, C.violet, 0.3), alpha: 0.2, size: 0.12, density: 1.1 });
    P.innerShade(P2.mix(C.hazeDeep, C.violetDeep, 0.4), { alpha: 0.2, blurPx: 14 });
  };
  const hazeSheets = [];
  for (let i = 0; i < 4; i++) {
    const pts2 = P2.shape.cloud(rng, { w: 20 + i * 4, h: 7 + i * 1.5, puffs: 7 });
    const mats = H.printed(pts2, paintHaze, { res: 0.5, cross: true }).map((mat) => {
      const veil = mat.clone();
      veil.transparent = true; veil.opacity = 0.45; veil.depthWrite = false;
      return veil;
    });
    const hh = H.popup(pts2, null, {
      x: X1 - 2 - i * 2.5, z: Z0 + 10 + i * 9, materials: mats, self: true, level: true,
      scale: 0.9 + rng() * 0.4, res: 0.5, yaw: 0.5,
    });
    hazeSheets.push({ h: hh, ph: rng() * 6, x: X1 - 2 - i * 2.5 });
  }

  // ---- folk at the oasis: townsfolk and a child by the water, a cameleer at the arch
  folk.add(POOL.x + 5.5, POOL.z + 1, { yaw: -1.4, kind: 'town' });
  folk.add(POOL.x - 4.5, POOL.z + 3, { yaw: 0.8, kind: 'town', path: { pts: [[POOL.x - 4.5, POOL.z + 3], [POOL.x + 3, POOL.z + 4.5], [POOL.x + 5, POOL.z - 2]], speed: 0.8 } });
  folk.add(POOL.x + 1, POOL.z - 4, { yaw: 2.4, kind: 'town' });
  folk.add(POOL.x - 2, POOL.z + 4.6, { yaw: -0.4, kind: 'child', path: { pts: [[POOL.x - 2, POOL.z + 4.6], [POOL.x + 2.5, POOL.z + 4.2]], speed: 1.2 } });
  folk.add(archX + 3.4, archZ + 1.2, { yaw: -0.8, kind: 'robed' });

  // ---- per-frame drive
  function apply(t) {
    const lead = t * SPEED;
    const poses = [];
    for (const c of camels) poses.push([c, pose(c, lead, t, true)]);
    // riders ride their camel's slot: same path arithmetic, lifted above the hump
    for (const r of riders) {
      const s = lead - r.c.back;
      const [x, z] = atLen(s);
      const [tx, tz] = tanAt(s);
      r.it.x = x - tz * r.c.lat;
      r.it.z = z + tx * r.c.lat;
      r.it.y = 2.35 + 0.06 * Math.abs(Math.sin(t * STEP_F * Math.PI * 2 + r.c.phase));
      r.it.yaw = Math.atan2(tz, tx) + Math.PI / 2;
    }
    for (const w of walkers) {
      const s = lead - w.back;
      const [x, z] = atLen(s);
      const [tx, tz] = tanAt(s);
      w.it.x = x - tz * w.lat;
      w.it.z = z + tx * w.lat;
      w.it.yaw = Math.atan2(tz, tx) + Math.PI / 2;
    }
    // the haze wall breathes
    for (const hz of hazeSheets) {
      const pulse = 0.85 + 0.15 * Math.sin(t * 0.5 + hz.ph);
      hz.h.group.position.x = hz.x + Math.sin(t * 0.07 + hz.ph) * 1.5;
      hz.h.group.scale.setScalar(Math.max(0.001, pulse));
    }
  }
  apply(0);
  return {
    update(dt, t) { apply(t); },
    reset() { apply(0); },
  };
}

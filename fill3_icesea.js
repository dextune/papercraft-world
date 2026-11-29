// fill3_icesea.js — plan3 NORTH_FRINGE V1 (world/plan3/NORTH_FRINGE.md): the NW drift-ice sea x -140..-70,
// z -18..12, north of the whale zone and off the shelf edge. 80 ice floes in ONE instanced draw (flat print
// card + low upright rim, varied scale, dense at z -10, sparse south, ultra-slow drift + tiny rock), seal
// pods lounging on floes plus three slow swimmers, two dark printed water channels zigzagging south from the
// shelf, one small icebreaker inching down the west channel scattering tiny ice chunks astern, seabirds
// standing on floes and one cloud flock. Never inside the whale zone (x -130..-60 z 15..45) or the shelf.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna, makeBirds } from './fill_shared.js';
import { follower } from './fill_traffic.js';
import { coastAt, ROADS, ROADS_EXT } from './map.js';


// alphaMat: paint a translucent wash DIRECTLY onto a canvas — printCard floods cream 'bleed' behind semi-transparent
// ink (destination-over), so washes come out as opaque cream blobs through H.printed. Pattern from fill3_pilgrimhills.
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

const PI = Math.PI;

// ---- geometry merge (fill2_sea idiom): indexed concat, material groups preserved --------------------------------
function mergeG(geos) {
  let vCount = 0, iCount = 0;
  for (const g of geos) { vCount += g.getAttribute('position').count; iCount += g.getIndex() ? g.getIndex().count : g.getAttribute('position').count; }
  const pos = new Float32Array(vCount * 3), norm = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), idx = new Uint32Array(iCount);
  const out = new THREE.BufferGeometry();
  let vo = 0, io = 0;
  for (const g of geos) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    pos.set(p.array, vo * 3); norm.set(n.array, vo * 3); uv.set(u.array, vo * 2);
    const ni = ix ? ix.count : p.count;
    for (let i = 0; i < ni; i++) idx[io + i] = (ix ? ix.getX(i) : i) + vo;
    if (g.groups.length) for (const gr of g.groups) out.addGroup(gr.start + io, gr.count, gr.materialIndex);
    else out.addGroup(io, ni, 0);
    vo += p.count; io += ni;
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
function shapeUVs(geo) {
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
}
const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;

// ---- paints ------------------------------------------------------------------------------------------------------
function paintFloe(P) {   // drift-ice: snow top grading to a cold blue rim, melt ponds, blue edge glow
  const { box } = P;
  P.gradient('#f4f8fa', '#bcd2de', 0.5); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3); }, P2.rgba('#8fb2c6', 0.7), { lip: 0.3, shadow: 0.2, rim: 0 });
  P.layer((q) => {   // the rim shadow round the ice edge: cold blue wash
    q.beginPath();
    q.moveTo(box.x0 - 1, box.y1);
    q.lineTo(box.x1 + 1, box.y1);
    q.lineTo(box.x1 + 1, box.y1 - box.h * 0.22);
    for (let i = 5; i >= 0; i--) q.lineTo(box.x0 + box.w * (i / 5), box.y1 - box.h * (0.15 + (i % 2) * 0.07));
    q.lineTo(box.x0 - 1, box.y1 - box.h * 0.22);
    q.closePath(); q.fill();
  }, P2.rgba('#7aa2ba', 0.6), { lip: 0.2, shadow: 0.15, rim: 0 });
  P.layer((q) => {   // a melt pond or two
    for (const [fx, fy, fr] of [[0.3, 0.42, 0.09], [0.68, 0.55, 0.07]]) {
      q.beginPath(); q.ellipse(box.x0 + box.w * fx, box.y0 + box.h * fy, box.w * fr, box.h * fr * 0.7, 0.3, 0, 7); q.fill();
    }
  }, P2.rgba('#a8cede', 0.6), { lip: 0.25, shadow: 0.1, rim: 0 });
  P.marks('hatch', { color: '#b8d0dc', alpha: 0.35, size: 0.09, angle: 1.2, width: 1.0, density: 0.7 });
  P.innerShade('#5a7c8e', { alpha: 0.2, blurPx: 5 });
}
function paintChannel(P) {   // the dark open water lead cutting the floes: deep blue-black, faint foam edge
  const { box } = P;
  P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
  P.layer((q) => {
    q.beginPath();
    q.moveTo(box.x0, box.y0 + box.h * 0.25);
    q.lineTo(box.x1, box.y0 + box.h * 0.05);
    q.lineTo(box.x1, box.y0 + box.h * 0.75);
    q.lineTo(box.x0, box.y0 + box.h * 0.95);
    q.closePath(); q.fill();
  }, P2.rgba('#1d3a4c', 0.72), { lip: 0, shadow: 0 });
  P.layer((q) => {   // slush at the lead edges: broken pale bits
    for (let i = 0; i < 9; i++) {
      const fx = box.x0 + box.w * (0.06 + i * 0.11);
      q.beginPath(); q.ellipse(fx, box.y0 + box.h * (0.24 - i * 0.02), box.w * 0.03, box.h * 0.05, 0, 0, 7); q.fill();
    }
  }, P2.rgba('#d8e4ea', 0.4), { lip: 0.1, shadow: 0 });
}
function paintHullIce(P) {   // small red icebreaking cutter hull: red above, black waterline, cream stripe
  const { box } = P;
  P.gradient('#a83c2e', '#6e241c', 0.15); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3 + 1); }, '#1c2830', { lip: 0.4, shadow: 0.5, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.72, box.w + 2, box.h * 0.12); }, '#e8dcc2', { lip: 0.5, shadow: 0.5, rim: 0 });
  P.innerShade('#180c08', { alpha: 0.28, blurPx: 5 });
}
function paintIceCabin(P) {   // white superstructure with window band
  const { box } = P;
  P.gradient('#eef2f4', '#c2d2da', 0.2); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.08, box.y0 + box.h * 0.2, box.w * 0.84, box.h * 0.22); }, '#26333c', { lip: 0.3, shadow: 0.3 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.85, box.w + 2, box.h * 0.15 + 1); }, '#a83c2e', { lip: 0.4, shadow: 0.3, rim: 0 });
  P.innerShade('#141c22', { alpha: 0.22, blurPx: 4 });
}
function paintDeckIce(P) {
  const { box } = P;
  P.gradient('#c8b89a', '#9a8a6c', 0.3); P.felt(0.5);
  P.innerShade('#3a3020', { alpha: 0.2, blurPx: 4 });
}
function paintIceChunk(P) {   // a small brash-ice chunk in the ship's wake
  P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
  P.layer((q) => {
    q.beginPath();
    q.moveTo(-0.4, -0.1); q.lineTo(-0.15, -0.34); q.lineTo(0.22, -0.3); q.lineTo(0.42, -0.02);
    q.lineTo(0.28, 0.28); q.lineTo(-0.1, 0.34); q.lineTo(-0.38, 0.18); q.closePath(); q.fill();
  }, P2.rgba('#eef4f6', 0.92), { lip: 0.3, shadow: 0.1 });
  P.layer((q) => { q.beginPath(); q.ellipse(0.05, 0.05, 0.2, 0.12, 0.4, 0, 7); q.fill(); }, P2.rgba('#b8d0dc', 0.5), { lip: 0.2, shadow: 0 });
}
function paintCave(P) {   // the glacier cave mouth print: deep blue opening in the ice
  const { box } = P;
  P.gradient('#dfe8ec', '#b0c8d4', 0.3); P.felt(0.5);
  P.layer((q) => {
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.2, box.y1);
    q.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 - box.h * 0.25, box.x0 + box.w * 0.8, box.y1);
    q.closePath(); q.fill();
  }, '#16303e', { lip: 0.5, shadow: 0.3, rim: 0 });
  P.layer((q) => {
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.32, box.y1);
    q.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.18, box.x0 + box.w * 0.68, box.y1);
    q.closePath(); q.fill();
  }, '#2e5a72', { lip: 0.3, shadow: 0.2, rim: 0 });
  P.marks('hatch', { color: '#9db4c2', alpha: 0.4, size: 0.1, angle: 1.0, width: 1.1, density: 0.8, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.45 } });
  P.innerShade('#263c48', { alpha: 0.25, blurPx: 5 });
}

// =====================================================================================================================
export function buildIceseaZone(H, rect, folk, ctx) {
  const scene = H.scene;
  const rng = P2.rng(11300);
  let pieces = 0;

  const X0 = -140, X1 = -78, Z0 = -18, Z1 = 8;   // east of -78 the coastline crosses the band
  const inWhaleEllipse = (x, z) => inEllipse(x, z, -102, 32, 29, 26);
  const inWater = (x, z) => z > coastAt(x) - 0.5;

  // ---- the two open-water leads: dark printed ribbons zigzagging south from the shelf edge --------------------------
  // channel polylines (also the ship's course); floes keep 2.2u clear of them
  function roadDist(x, z) {
    let best = 1e9;
    for (const road of [...ROADS, ...ROADS_EXT]) {
      for (let i = 0; i < road.length - 1; i++) {
        best = Math.min(best, segDist(x, z, ...road[i], ...road[i + 1]));
      }
    }
    return best;
  }
  const LEAD_A = [[-128, -17], [-119, -12], [-112, -8], [-106, -1], [-100, 8]];   // crosses the whaling road near-orthogonal, ends in open water
  const LEAD_B = [[-99, -17], [-95, -12], [-90, -7], [-85, -1], [-80, 4]];
  const segDist = (x, z, ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
    return Math.hypot(x - (ax + dx * u), z - (az + dz * u));
  };
  const leadDist = (x, z) => {
    let best = 1e9;
    for (const lead of [LEAD_A, LEAD_B]) for (let i = 0; i < lead.length - 1; i++) best = Math.min(best, segDist(x, z, ...lead[i], ...lead[i + 1]));
    return best;
  };
  // ---- the frozen sheet wash: big ragged flat print cards icing over the ground where the floes drift --------------
  function paintIceSheet(P) {   // frozen sea surface: cracked ice wash, snow patches, dark slush veins
    const { box } = P;
    P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
    P.layer((q) => {
      q.beginPath();
      q.ellipse(box.x0 + box.w / 2, box.y0 + box.h / 2, box.w * 0.5, box.h * 0.46, 0, 0, 7);
      q.fill();
    }, P2.rgba('#cfe0e8', 0.88), { lip: 0.2, shadow: 0.1 });
    P.layer((q) => {   // inner snow crust
      q.beginPath(); q.ellipse(box.x0 + box.w * 0.42, box.y0 + box.h * 0.44, box.w * 0.33, box.h * 0.3, 0.2, 0, 7); q.fill();
    }, P2.rgba('#eef4f6', 0.75), { lip: 0.15, shadow: 0.08 });
    P.layer((q) => {   // dark slush veins crossing the sheet
      q.strokeStyle = q.fillStyle; q.lineWidth = box.h * 0.04; q.lineCap = 'round';
      q.beginPath();
      q.moveTo(box.x0 + box.w * 0.15, box.y0 + box.h * 0.3);
      q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.55);
      q.lineTo(box.x0 + box.w * 0.85, box.y0 + box.h * 0.4);
      q.stroke();
      q.beginPath();
      q.moveTo(box.x0 + box.w * 0.3, box.y0 + box.h * 0.75);
      q.lineTo(box.x0 + box.w * 0.62, box.y0 + box.h * 0.5);
      q.stroke();
    }, P2.rgba('#7a9eb4', 0.4), { lip: 0, shadow: 0 });
    P.marks('dab', { color: '#ffffff', alpha: 0.3, size: 0.05, density: 0.8 });
  }
  {
    const SHEET_PTS = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    const sheetMat = alphaMat(SHEET_PTS, (q, bb) => {
      q.fillStyle = 'rgba(207,224,232,0.9)';
      q.beginPath(); q.ellipse(bb.x0 + bb.w / 2, bb.y0 + bb.h / 2, bb.w * 0.5, bb.h * 0.46, 0, 0, 7); q.fill();
      q.fillStyle = 'rgba(238,244,246,0.7)';
      q.beginPath(); q.ellipse(bb.x0 + bb.w * 0.42, bb.y0 + bb.h * 0.44, bb.w * 0.33, bb.h * 0.3, 0.2, 0, 7); q.fill();
      q.strokeStyle = 'rgba(122,158,180,0.45)'; q.lineWidth = bb.h * 0.05; q.lineCap = 'round';
      q.beginPath();
      q.moveTo(bb.x0 + bb.w * 0.15, bb.y0 + bb.h * 0.3);
      q.lineTo(bb.x0 + bb.w * 0.5, bb.y0 + bb.h * 0.55);
      q.lineTo(bb.x0 + bb.w * 0.85, bb.y0 + bb.h * 0.4);
      q.stroke();
      q.beginPath(); q.moveTo(bb.x0 + bb.w * 0.3, bb.y0 + bb.h * 0.75); q.lineTo(bb.x0 + bb.w * 0.62, bb.y0 + bb.h * 0.5); q.stroke();
    }, 30);
    const geos = [];
    // overlapping big sheets along the band, densest at the shelf edge, thinning toward the shore waterline
    for (let row = 0; row < 5; row++) {
      const zBase = -16 + row * 5.6;
      for (let col = 0; col < 9; col++) {
        const x = -138 + col * 6.2 + (row % 2) * 3.1;
        if (inWater(x, zBase) || roadDist(x, zBase) < 3.2) continue;
        const w = 11.5 + rng() * 3, d = 9.5 + rng() * 2.5;
        const g = new THREE.PlaneGeometry(w, d);
        shapeUVs(g);
        g.rotateX(-PI / 2);
        g.rotateY((rng() - 0.5) * 0.5);
        g.translate(x, 0.028 + row * 0.001, zBase);
        geos.push(g);
      }
    }
    const mesh = new THREE.Mesh(mergeG(geos), sheetMat);
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 1;
    scene.add(mesh);
    pieces += geos.length;
  }

  // ribbons: one flat card per segment, merged into ONE mesh. First a wide frozen-sheet wash print under the whole
  // field: the printed ground here is green plain, but the region IS the frozen sea edge — the wash makes the floes sit on ice.
  const CHAN_PTS = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];
  const chanMat = alphaMat(CHAN_PTS, (q, bb) => {
    q.fillStyle = 'rgba(24,50,66,0.85)';
    q.beginPath();
    q.moveTo(bb.x0, bb.y0 + bb.h * 0.25);
    q.lineTo(bb.x1, bb.y0 + bb.h * 0.05);
    q.lineTo(bb.x1, bb.y0 + bb.h * 0.75);
    q.lineTo(bb.x0, bb.y0 + bb.h * 0.95);
    q.closePath(); q.fill();
    q.fillStyle = 'rgba(216,228,234,0.55)';
    for (let i = 0; i < 9; i++) {
      q.beginPath(); q.ellipse(bb.x0 + bb.w * (0.06 + i * 0.11), bb.y0 + bb.h * (0.24 - i * 0.02), bb.w * 0.03, bb.h * 0.05, 0, 0, 7); q.fill();
    }
  }, 30);
  {
    const geos = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const lead of [LEAD_A, LEAD_B]) {
      for (let i = 0; i < lead.length - 1; i++) {
        const [ax, az] = lead[i], [bx, bz] = lead[i + 1];
        const len = Math.hypot(bx - ax, bz - az) + 0.8, wid = 2.6;
        const g = new THREE.PlaneGeometry(len, wid);
        shapeUVs(g);
        g.rotateX(-PI / 2);
        const yaw = Math.atan2(bz - az, bx - ax);
        e.set(0, -yaw, 0); q.setFromEuler(e);
        m4.compose(new THREE.Vector3((ax + bx) / 2, 0.035, (az + bz) / 2), q, new THREE.Vector3(1, 1, 1));
        geos.push(g.applyMatrix4(m4));
      }
    }
    const mesh = new THREE.Mesh(mergeG(geos), chanMat);
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
    scene.add(mesh);
    pieces += geos.length;
  }

  // ---- the floe field: ONE instanced draw. Geometry = flat print plate + a low upright rim card, irregular ----------
  const FLOE_SHAPE = P2.roughen(P2.shape.mound(rng, { w: 2.0, h: 1.15, lobes: 5, depth: 0.2 }), rng, { amp: 0.08, tear: 0 });
  const FLOE_BBOX = [[-1.1, 0], [1.1, 0], [1.1, 1.15], [-1.1, 1.15]];
  const floeMats = H.printed(FLOE_BBOX, paintFloe, { res: 0.9, cross: true });
  const floeMat = Array.isArray(floeMats) ? floeMats[0] : floeMats;
  floeMat.side = THREE.DoubleSide;
  const floeGeo = (() => {
    const base = new THREE.ShapeGeometry(new THREE.Shape(FLOE_SHAPE.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    shapeUVs(base);
    base.rotateX(-PI / 2);   // flat plate, y up
    // the low rim: the same mound upright at two angles — reads as icy relief from the tour pitch
    const rim1 = new THREE.ShapeGeometry(new THREE.Shape(FLOE_SHAPE.map(([x, y]) => new THREE.Vector2(x * 0.5, y * 0.22))), 1);
    shapeUVs(rim1);
    rim1.translate(0, 0.015, 0);
    const rim2 = rim1.clone(); rim2.rotateY(PI / 2);
    return mergeG([base, rim1, rim2]);
  })();

  const FLOE_N = 80;
  const floes = [];
  {
    let guard = 0;
    while (floes.length < FLOE_N && guard++ < 6000) {
      const x = X0 + rng() * (X1 - X0);
      const z = Z0 + rng() * (Z1 - Z0);
      const pack = (z - Z0) / (Z1 - Z0);            // 0 at the shelf edge, 1 far south
      if (rng() < 0.12 + pack * 0.82) continue;     // dense at z -10ish, sparse south
      if (inWater(x, z)) continue;                  // never on the shore strip
      if (inWhaleEllipse(x, z)) continue;           // the whale zone
      if (roadDist(x, z) < 2.6) continue;           // never on the whaling road
      if (leadDist(x, z) < 2.2) continue;           // the open leads stay clear
      const sc = (0.9 + rng() * 1.0) * (pack < 0.3 ? 1.2 : 1) / 0.5;   // varied 0.8-4u plates
      floes.push({ x, z, sc, yaw: rng() * PI * 2, ph: rng() * 20, dx: (rng() - 0.5) * 0.5, dz: (rng() - 0.5) * 0.5 });
    }
  }
  const floeMesh = new THREE.InstancedMesh(floeGeo, floeMat, floes.length);
  floeMesh.frustumCulled = false; floeMesh.castShadow = false; floeMesh.receiveShadow = true;
  scene.add(floeMesh);
  pieces += floes.length;

  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function updateFloes(dt, t) {
    for (let i = 0; i < floes.length; i++) {
      const f = floes[i];
      // ultra-slow drift: a tight sinusoidal wander round the anchor + a tiny rock
      const x = f.x + Math.sin(t * 0.014 + f.ph) * 0.5 + Math.sin(t * 0.006 + f.ph * 2) * f.dx;
      const z = f.z + Math.cos(t * 0.011 + f.ph * 1.3) * 0.45 + Math.sin(t * 0.005 + f.ph) * f.dz;
      const y = 0.04 + Math.sin(t * 0.4 + f.ph * 3) * 0.012;
      _p.set(x, y, z);
      _e.set(Math.sin(t * 0.3 + f.ph) * 0.015, f.yaw + Math.sin(t * 0.008 + f.ph) * 0.06, Math.cos(t * 0.24 + f.ph * 2) * 0.015, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(f.sc, f.sc, f.sc);
      _m.compose(_p, _q, _s);
      floeMesh.setMatrixAt(i, _m);
    }
    floeMesh.instanceMatrix.needsUpdate = true;
  }

  // ---- seals: pods lounging on floes + three slow swimmers in the leads ---------------------------------------------
  const fauna = makeFauna(H);
  // big floes make good haul-outs: sort by size, take spread-out ones
  const hauls = floes.filter((f) => f.sc > 2.4).sort((a, b) => b.sc - a.sc);
  const picked = [];
  for (const f of hauls) {
    if (picked.length >= 3) break;
    if (picked.every((p) => Math.hypot(p.x - f.x, p.z - f.z) > 14)) picked.push(f);
  }
  while (picked.length < 3 && hauls.length) picked.push(hauls[picked.length]);
  for (const f of picked.slice(0, 3)) {
    fauna.add('seal', f.x, f.z, { n: 2 + Math.floor(rng() * 2), radius: 3.2, speed: 0.06, y: 0.22, seed: 40 + Math.floor(f.x), grazeRatio: 1 });
  }
  // swimmers: small wandering pods inside the open leads
  fauna.add('seal', -112, -7, { n: 2, radius: 7, speed: 0.35, y: -0.18, seed: 51, grazeRatio: 0 });
  fauna.add('seal', -88, -8, { n: 1, radius: 5, speed: 0.3, y: -0.18, seed: 52, grazeRatio: 0 });
  fauna.finish();
  pieces += 9;

  // ---- the icebreaker: a small red cutter inching south along lead A -------------------------------------------------
  const SHIP_PATH = [...LEAD_A];
  const ship = (() => {
    const len = 5.4, wid = 1.7, hullH = 0.85;
    const c = len / 2 - len * 0.09;
    const fp = [[-c, wid / 2], [c, wid / 2], [len / 2 + len * 0.08, 0], [c, -wid / 2], [-c, -wid / 2]];
    const g = new THREE.Group();
    const rocker = new THREE.Group();
    g.add(rocker);
    // hull walls
    const hullPrint = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintHullIce, { res: 0.9 });
    const hullParts = [];
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    let cx = 0, cz = 0; for (const [x, z] of fp) { cx += x / fp.length; cz += z / fp.length; }
    for (let i = 0; i < fp.length; i++) {
      const [ax, az] = fp[i], [bx, bz] = fp[(i + 1) % fp.length];
      const L = Math.hypot(bx - ax, bz - az);
      const wall = makeCard([[-L / 2, 0], [L / 2, 0], [L / 2, hullH], [-L / 2, hullH]], { materials: hullPrint, thickness: 0.07, edgeWidth: 0.05 });
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      let yaw = Math.atan2(dz, dx);
      const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz;
      if (Math.sin(yaw) * mx + Math.cos(yaw) * mz < 0) yaw += PI;
      E.set(0, yaw, 0); Q.setFromEuler(E); V.set((ax + bx) / 2 - cx, 0, (az + bz) / 2 - cz);
      M.compose(V, Q, S);
      hullParts.push(wall.geometry.clone().applyMatrix4(M));
    }
    const hullMesh = new THREE.Mesh(mergeG(hullParts), hullPrint);
    hullMesh.castShadow = true;
    rocker.add(hullMesh);
    // deck
    const deckPrint = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintDeckIce, { res: 0.8 });
    const deckMat = Array.isArray(deckPrint) ? deckPrint[0] : deckPrint;
    const dg = new THREE.ShapeGeometry(new THREE.Shape(fp.map(([x, z]) => new THREE.Vector2(x - cx, -(z - cz)))), 1);
    shapeUVs(dg);
    dg.rotateX(-PI / 2);
    dg.translate(0, hullH, 0);
    const dm = new THREE.Mesh(dg, deckMat);
    dm.castShadow = false; dm.receiveShadow = true;
    rocker.add(dm);
    // superstructure: a white cabin box card pair + funnel
    const cabPrint = H.printed([[-1, 0], [1, 0], [1, 1], [-1, 1]], paintIceCabin, { res: 0.9, cross: true });
    const cab1 = makeCard([[-0.7, 0], [0.7, 0], [0.7, 0.8], [-0.7, 0.8]], { materials: cabPrint, thickness: 0.06, edgeWidth: 0.04 });
    cab1.position.set(-0.7, hullH, 0); cab1.castShadow = false;
    rocker.add(cab1);
    const cab2 = makeCard([[-0.5, 0], [0.5, 0], [0.5, 0.62], [-0.5, 0.62]], { materials: cabPrint, thickness: 0.06, edgeWidth: 0.04 });
    cab2.rotation.y = PI / 2;
    cab2.position.set(-0.7, hullH, 0); cab2.castShadow = false;
    rocker.add(cab2);
    const funnel = makeCard([[-0.2, 0], [0.2, 0], [0.14, 0.75], [-0.16, 0.75]], { materials: cabPrint, thickness: 0.05, edgeWidth: 0.04 });
    funnel.position.set(-1.7, hullH, 0); funnel.castShadow = false;
    rocker.add(funnel);
    g.scale.setScalar(0.9);
    scene.add(g);
    const fw = follower(SHIP_PATH, { speed: 0.42, pause: 2.5, u0: 0.1 });
    pieces++;
    return { g, rocker, fw, yawS: 0, acc: 0 };
  })();

  // brash-ice chunks in the wake: one instanced pool, receding slowly
  const CHUNK_PTS = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const chunkPrint = alphaMat(CHUNK_PTS, (q, bb) => {
    q.fillStyle = 'rgba(238,244,246,0.95)';
    q.beginPath();
    q.moveTo(bb.x0 + bb.w * 0.1, bb.y0 + bb.h * 0.45);
    q.lineTo(bb.x0 + bb.w * 0.35, bb.y0 + bb.h * 0.15);
    q.lineTo(bb.x0 + bb.w * 0.72, bb.y0 + bb.h * 0.2);
    q.lineTo(bb.x0 + bb.w * 0.92, bb.y0 + bb.h * 0.5);
    q.lineTo(bb.x0 + bb.w * 0.78, bb.y0 + bb.h * 0.8);
    q.lineTo(bb.x0 + bb.w * 0.4, bb.y0 + bb.h * 0.85);
    q.lineTo(bb.x0 + bb.w * 0.12, bb.y0 + bb.h * 0.68);
    q.closePath(); q.fill();
    q.fillStyle = 'rgba(184,208,220,0.6)';
    q.beginPath(); q.ellipse(bb.x0 + bb.w * 0.52, bb.y0 + bb.h * 0.55, bb.w * 0.18, bb.h * 0.1, 0.4, 0, 7); q.fill();
  }, 40);
  const chunkMat = Array.isArray(chunkPrint) ? chunkPrint[0] : chunkPrint;
  chunkMat.side = THREE.DoubleSide; chunkMat.transparent = true; chunkMat.depthWrite = false;
  const CHUNK_N = 26;
  const chunkGeo = new THREE.PlaneGeometry(1, 1);
  shapeUVs(chunkGeo);
  chunkGeo.rotateX(-PI / 2);
  const chunkMesh = new THREE.InstancedMesh(chunkGeo, chunkMat, CHUNK_N);
  chunkMesh.frustumCulled = false; chunkMesh.castShadow = false; chunkMesh.renderOrder = 3;
  scene.add(chunkMesh);
  const chunks = [];
  for (let i = 0; i < CHUNK_N; i++) chunks.push({ live: false, x: 0, z: 0, age: 0, life: 1, s0: 1, seed: rng() * 7 });
  let chunkNext = 0;
  function spawnChunk(x, z) {
    const s = chunks[chunkNext]; chunkNext = (chunkNext + 1) % CHUNK_N;
    s.live = true; s.x = x + (rng() - 0.5) * 1.4; s.z = z + (rng() - 0.5) * 1.4; s.age = 0; s.life = 7 + rng() * 4; s.s0 = 0.4 + rng() * 0.55;
  }
  function updateChunks(dt) {
    for (let i = 0; i < CHUNK_N; i++) {
      const s = chunks[i];
      if (!s.live) { _p.set(0, -10, 0); _s.set(0, 0, 0); }
      else {
        s.age += dt;
        if (s.age >= s.life) { s.live = false; _p.set(0, -10, 0); _s.set(0, 0, 0); }
        else {
          const u = s.age / s.life;
          const sc = s.s0 * (1 - u * u * 0.3);
          _s.set(sc, 1, sc);
          _p.set(s.x + u * 0.6, 0.05, s.z + u * 0.3);
        }
      }
      _e.set(0, s.seed * 2 + i, 0); _q.setFromEuler(_e);
      _m.compose(_p, _q, _s);
      chunkMesh.setMatrixAt(i, _m);
    }
    chunkMesh.instanceMatrix.needsUpdate = true;
  }

  // ---- the glacier cave mouth print on the shelf edge (decor, per spec option) --------------------------------------
  {
    const cavePts = [[-2.2, 0], [2.2, 0], [2.2, 1.6], [-2.2, 1.6]];
    H.popup(cavePts, paintCave, { x: -122, z: -18.5, yaw: 0.15, scale: 1, height: 1.7, res: 0.8 });
    pieces++;
  }

  // ---- seabirds: standing on floes + one cloud flock over the leads ---------------------------------------------------
  const birds = makeBirds(H);
  // perched birds would join the fauna batch, but it is already finished — the low slow flock reads as scatter
  birds.flock({ kind: 'seabird', n: 8, center: [-105, -6], radius: 18, alt: [3, 5], speed: 5, seed: 61, formation: 'cloud' });
  // 'pairs' formation with near-zero radius reads as perched scatter — instead use a tiny slow cloud low over floes
  birds.flock({ kind: 'seabird', n: 5, center: [-95, -11], radius: 7, alt: [0.5, 1.2], speed: 1.2, seed: 62, formation: 'cloud' });
  birds.finish();
  pieces += 13;

  // ---- the ambient update --------------------------------------------------------------------------------------------
  function update(dt, t) {
    updateFloes(dt, t);
    fauna.update(dt, t);
    birds.update(dt, t);
    // the icebreaker: follower pose, small bob/roll, brash chunks astern
    const sh = ship;
    sh.fw.advance(dt);
    const pose = sh.fw.pose();
    sh.g.position.x = pose.x;
    sh.g.position.z = pose.z;
    sh.g.position.y = 0.06 + Math.sin(t * 1.1 + pose.x * 0.3) * 0.02;
    sh.yawS += (pose.yaw - sh.yawS) * Math.min(1, dt * 2);
    if (Math.abs(pose.yaw - sh.yawS) > PI) sh.yawS = pose.yaw;
    sh.g.rotation.y = sh.yawS;
    sh.rocker.rotation.z = Math.sin(t * 1.2 + pose.x * 0.2) * 0.02;
    sh.rocker.rotation.x = Math.sin(t * 0.8 + pose.z * 0.25) * 0.015;
    if (pose.moving) {
      sh.acc += dt;
      if (sh.acc > 0.7) {
        sh.acc = 0;
        const back = 2.4;
        spawnChunk(pose.x - Math.cos(sh.yawS) * back, pose.z + Math.sin(sh.yawS) * back);
      }
    }
    updateChunks(dt);
  }

  H.spots.icesea = [[-108, 1, -6], [-108, 1, -6]];

  return {
    update,
    reset() {},
    stats: { pieces, floes: floes.length, seals: 9, birds: 13 },
  };
}

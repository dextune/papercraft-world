// fill3_highmeadow.js — plan3 NORTH_FRINGE M1 (world/plan3/NORTH_FRINGE.md): the alpine meadow x -80..-30,
// z -75..-55 on the west slope below the snow-peak line (z -80..-84). Wildflower patch prints in bands along
// the slope (cost-free flat alpha cards, white/yellow/violet dot clusters), mossy grey rock outcrops in ONE
// instanced draw, an ibex cluster west of the fill2 herd, a circling eagle and three crows, zigzag low
// dry-stone walls (the shrunken hedgerow idiom), a sod-roof shepherd hut at (-52,-62) with thin smoke, dog
// and shepherd, and snow-patch prints on the shaded ridge shoulders. Taiga stays south of z -55, the peaks
// north of z -75; the train-valley exclusion is respected east.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna, makeBirds, smokePlume } from './fill_shared.js';
import { ROADS, ROADS_EXT, coastAt } from './map.js';


// alphaMat: translucent washes painted directly on canvas — printCard floods cream bleed behind semi-transparent ink
// (destination-over compositing), which is why the flower/snow patches came out as cream blobs. Pattern: fill3_pilgrimhills.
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

function shapeUVs(geo) {
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
}
function mergeG(geos) {   // indexed concat (fill2_sea idiom)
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
const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;

// ---- paints -------------------------------------------------------------------------------------------------------
function paintFlowers(colors) {   // a wildflower patch: transparent ground, clustered dots in drifts
  return (P) => {
    const { box } = P;
    P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
    // faint meadow wash so the patch reads as a denser sward
    P.layer((q) => { q.beginPath(); q.ellipse(box.x0 + box.w / 2, box.y0 + box.h / 2, box.w * 0.48, box.h * 0.42, 0, 0, 7); q.fill(); }, P2.rgba('#93a860', 0.42), { lip: 0, shadow: 0 });
    let s = 7 + box.w * 13;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s % 10000) / 10000; };
    for (let i = 0; i < 34; i++) {
      const cx = box.x0 + box.w * (0.12 + rnd() * 0.76), cy = box.y0 + box.h * (0.15 + rnd() * 0.7);
      const col = colors[Math.floor(rnd() * colors.length)];
      const n = 4 + Math.floor(rnd() * 4);
      P.layer((q) => {
        for (let k = 0; k < n; k++) {
          q.beginPath();
          q.arc(cx + (rnd() - 0.5) * box.w * 0.14, cy + (rnd() - 0.5) * box.h * 0.18, box.w * (0.016 + rnd() * 0.012), 0, 7);
          q.fill();
        }
      }, col, { lip: 0.15, shadow: 0.05 });
    }
  };
}
function paintRock(P) {   // mossy grey outcrop: stone grading, lichen dabs, moss foot
  const { box } = P;
  P.gradient('#a8a498', '#7a786c', 0.25); P.felt(0.5);
  P.marks('dab', { color: '#4c4a42', alpha: 0.3, size: 0.07, density: 0.8 });
  P.layer((q) => {   // moss creeping up the base
    q.beginPath();
    q.moveTo(box.x0 - 1, box.y1);
    q.lineTo(box.x1 + 1, box.y1);
    q.lineTo(box.x1 + 1, box.y1 - box.h * 0.2);
    for (let i = 4; i >= 0; i--) q.lineTo(box.x0 + box.w * (i / 4), box.y1 - box.h * (0.14 + (i % 2) * 0.1));
    q.lineTo(box.x0 - 1, box.y1 - box.h * 0.2);
    q.closePath(); q.fill();
  }, P2.rgba('#6e8a50', 0.55), { lip: 0.2, shadow: 0.15, rim: 0 });
  P.layer((q) => {   // lichen dots
    for (const [fx, fy] of [[0.3, 0.35], [0.62, 0.5], [0.48, 0.22]]) {
      q.beginPath(); q.arc(box.x0 + box.w * fx, box.y0 + box.h * fy, box.w * 0.045, 0, 7); q.fill();
    }
  }, P2.rgba('#c8c8a8', 0.5), { lip: 0.15, shadow: 0.05 });
  P.innerShade('#2e2c26', { alpha: 0.28, blurPx: 5 });
}
function paintStoneWallLow(P) {   // dry-stone wall, shrunken hedgerow idiom
  const { box } = P;
  P.gradient('#8d8a7e', '#6c6a60', 0.2); P.felt(0.55);
  P.marks('brick', { color: '#4c4a42', alpha: 0.45, size: 0.09, width: 1.1, density: 1.1 });
  P.draw((q) => {
    q.fillStyle = P2.rgba('#a8a496', 0.5);
    for (let i = 0; i < 7; i++) q.fillRect(box.x0 + (i / 7) * box.w + box.w * 0.02, box.y0, box.w / 9, box.h * 0.16);
  });
  P.innerShade('#34322c', { alpha: 0.26, blurPx: 4 });
}
function paintSnowPatch(P) {   // an old snow drift on the shaded ridge: white sheet, blue shadow lip
  const { box } = P;
  P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
  P.layer((q) => {
    q.beginPath();
    q.ellipse(box.x0 + box.w / 2, box.y0 + box.h / 2, box.w * 0.46, box.h * 0.38, 0, 0, 7);
    q.fill();
  }, P2.rgba('#eef4f6', 0.92), { lip: 0.3, shadow: 0.15 });
  P.layer((q) => {
    q.beginPath();
    q.ellipse(box.x0 + box.w * 0.4, box.y0 + box.h * 0.62, box.w * 0.3, box.h * 0.2, 0.2, 0, 7);
    q.fill();
  }, P2.rgba('#c2d4de', 0.5), { lip: 0.15, shadow: 0.1 });
  P.marks('dab', { color: '#dce8ee', alpha: 0.4, size: 0.05, density: 0.6 });
}
function paintHutWall(P) {   // the shepherd hut: rough stone walls, tiny door slit
  const { box } = P;
  P.gradient('#7e7a6e', '#5c584c', 0.2); P.felt(0.55);
  P.marks('brick', { color: '#46443c', alpha: 0.4, size: 0.1, width: 1.1, density: 1.0 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.4, box.y0 + box.h * 0.4, box.w * 0.2, box.h * 0.6); }, '#241c12', { lip: 0.4, shadow: 0.4 });
  P.innerShade('#201c14', { alpha: 0.26, blurPx: 4 });
}
function paintHutGable(P) {   // sod-roof hut gable: stone below, the grass roof cap with a darker ridge
  const { box } = P;
  P.gradient('#7e7a6e', '#5c584c', 0.2); P.felt(0.55);
  P.marks('brick', { color: '#46443c', alpha: 0.4, size: 0.1, width: 1.1, density: 1.0 });
  P.layer((q) => {   // the sod: a grass-green triangle cap over the gable peak
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.06, box.y0 + box.h * 0.52);
    q.lineTo(box.x0 + box.w * 0.5, box.y0 - 1);
    q.lineTo(box.x0 + box.w * 0.94, box.y0 + box.h * 0.52);
    q.lineTo(box.x0 + box.w * 0.86, box.y0 + box.h * 0.46);
    q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.1);
    q.lineTo(box.x0 + box.w * 0.14, box.y0 + box.h * 0.46);
    q.closePath(); q.fill();
  }, '#6d8a4e', { lip: 0.35, shadow: 0.25, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.42, box.y0, box.w * 0.16, box.h * 0.14); }, '#556e3e', { lip: 0.2, shadow: 0.15, rim: 0 });
  P.innerShade('#201c14', { alpha: 0.24, blurPx: 4 });
}

// =====================================================================================================================
export function buildHighmeadowZone(H, rect, folk, ctx) {
  const rng = P2.rng(12100);
  const scene = H.scene;
  let pieces = 0;

  const X0 = -80, X1 = -30, Z0 = -75, Z1 = -55;
  function blocked(x, z) {
    if (inEllipse(x, z, -98, -62, 46, 30)) return true;    // the ice shelf
    if (inEllipse(x, z, -8, -68, 46, 26)) return true;     // the train valley
    if (z > coastAt(x) - 1.5) return true;
    return false;
  }
  function roadDist(x, z) {
    let best = 1e9;
    for (const road of [...ROADS, ...ROADS_EXT]) {
      for (let i = 0; i < road.length - 1; i++) {
        const [ax, az] = road[i], [bx, bz] = road[i + 1];
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
        best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)));
      }
    }
    return best;
  }
  const HX = -52, HZ = -62;   // the shepherd hut anchor
  const nearHut = (x, z) => Math.hypot(x - HX, z - HZ) < 5;

  // ---- wildflower patches: flat alpha prints in bands along the slope, ONE merged mesh per colourway ------------------
  // bands: flower drifts run along the contour lines (constant-z ribbons with wandering x)
  const flowerGeoms = { white: [], yellow: [], violet: [] };
  const FLOWER_PTS = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const drawFlower = (colors) => (q, bb) => {
    // faint meadow wash so the patch reads as a denser swath
    q.fillStyle = 'rgba(147,168,96,0.28)';
    q.beginPath(); q.ellipse(bb.x0 + bb.w / 2, bb.y0 + bb.h / 2, bb.w * 0.48, bb.h * 0.42, 0, 0, 7); q.fill();
    let s = 7 + bb.w * 13;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s % 10000) / 10000; };
    for (let i = 0; i < 26; i++) {
      q.fillStyle = colors[Math.floor(rnd() * colors.length)];
      const cx = bb.x0 + bb.w * (0.12 + rnd() * 0.76), cy = bb.y0 + bb.h * (0.15 + rnd() * 0.7);
      const n = 4 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) {
        q.beginPath();
        q.arc(cx + (rnd() - 0.5) * bb.w * 0.14, cy + (rnd() - 0.5) * bb.h * 0.18, bb.w * (0.016 + rnd() * 0.014), 0, 7);
        q.fill();
      }
    }
  };
  const flowerPrints = {
    white: alphaMat(FLOWER_PTS, drawFlower(['#f4f2e8', '#e8e4d2', '#ffffff'])),
    yellow: alphaMat(FLOWER_PTS, drawFlower(['#e8cc4a', '#d8b83a', '#f0d868'])),
    violet: alphaMat(FLOWER_PTS, drawFlower(['#9a7ab8', '#8a68a8', '#b090cc'])),
  };
  {
    const ways = ['white', 'yellow', 'violet'];
    let guard = 0, placed = 0;
    while (placed < 30 && guard++ < 1200) {
      // banding: pick a contour band (z row) then scatter along x inside it
      const band = Math.floor(rng() * 5);                        // five contour bands across the slope
      const z = Z0 + 2 + band * 3.6 + (rng() - 0.5) * 2.4;
      const x = X0 + 3 + rng() * (X1 - X0 - 6);
      if (blocked(x, z)) continue;
      if (roadDist(x, z) < 2.2) continue;
      if (nearHut(x, z)) continue;
      const way = ways[Math.floor(rng() * 3)];
      const w = 2.2 + rng() * 1.8, d = 1.3 + rng() * 0.9;
      const g = new THREE.PlaneGeometry(w, d);
      shapeUVs(g);
      g.rotateX(-PI / 2);
      g.rotateY(rng() * PI);
      g.translate(x, 0.04 + placed * 0.0004, z);
      flowerGeoms[way].push(g);
      placed++;
    }
    for (const way of ways) {
      if (!flowerGeoms[way].length) continue;
      const mat = flowerPrints[way];
      const mesh = new THREE.Mesh(mergeG(flowerGeoms[way]), mat);
      mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 1;
      scene.add(mesh);
    }
    pieces += placed;
  }

  // ---- snow patches on the shaded ridge shoulders (z -72 and up): flat prints, one merged mesh -------------------------
  {
    const snowMat = alphaMat(FLOWER_PTS, (q, bb) => {
      q.fillStyle = 'rgba(242,246,248,0.9)';
      q.beginPath(); q.ellipse(bb.x0 + bb.w / 2, bb.y0 + bb.h / 2, bb.w * 0.46, bb.h * 0.4, 0.1, 0, 7); q.fill();
      q.fillStyle = 'rgba(196,214,226,0.45)';
      q.beginPath(); q.ellipse(bb.x0 + bb.w * 0.38, bb.y0 + bb.h * 0.3, bb.w * 0.3, bb.h * 0.14, 0, 0, 7); q.fill();
    });
    const geos = [];
    const SPOTS = [[-74, -72.5], [-63, -73.5], [-44, -71.5], [-35, -73]];
    for (const [x, z] of SPOTS) {
      if (blocked(x, z)) continue;
      const g = new THREE.PlaneGeometry(2.6, 1.6);
      shapeUVs(g);
      g.rotateX(-PI / 2);
      g.rotateY(rng() * PI);
      g.translate(x, 0.05, z);
      geos.push(g);
    }
    const mesh = new THREE.Mesh(mergeG(geos), snowMat);
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 1;
    scene.add(mesh);
    pieces += geos.length;
  }

  // ---- rock outcrops: mossy grey cross-cards, ONE instanced draw ------------------------------------------------------
  const ROCK_SHAPE = P2.roughen(P2.shape.mound(rng, { w: 1.6, h: 1.0, lobes: 4, depth: 0.16 }), rng, { amp: 0.06 });
  const ROCK_BBOX = [[-0.9, 0], [0.9, 0], [0.9, 1.05], [-0.9, 1.05]];
  const rockMats = H.printed(ROCK_BBOX, paintRock, { res: 0.9, cross: true });
  const rockMat = Array.isArray(rockMats) ? rockMats[0] : rockMats;
  rockMat.side = THREE.DoubleSide;
  const rockGeo = (() => {
    const g1 = new THREE.ShapeGeometry(new THREE.Shape(ROCK_SHAPE.map(([x, y]) => new THREE.Vector2(x, y))), 1);
    const g2 = g1.clone(); g2.rotateY(PI / 2);
    for (const g of [g1, g2]) shapeUVs(g);
    return mergeG([g1, g2]);
  })();
  const ROCK_N = 16;
  const rocks = [];
  {
    let guard = 0;
    while (rocks.length < ROCK_N && guard++ < 800) {
      const x = X0 + 2 + rng() * (X1 - X0 - 4);
      // outcrops cluster toward the upper slope (the transition to the peaks)
      const z = Z0 + rng() * (Z1 - Z0) * 0.8;
      if (blocked(x, z)) continue;
      if (roadDist(x, z) < 2.2) continue;
      if (nearHut(x, z)) continue;
      if (rocks.some((r) => Math.hypot(r.x - x, r.z - z) < 5.5)) continue;   // outcrops stand apart
      rocks.push({ x, z, sc: 0.45 + rng() * 0.7, yaw: rng() * PI, ph: rng() * 9 });
    }
  }
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  rockMesh.frustumCulled = false; rockMesh.castShadow = true;
  scene.add(rockMesh);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    rocks.forEach((r, i) => {
      p.set(r.x, 0, r.z);
      e.set(0, r.yaw, (rng() - 0.5) * 0.1); q.setFromEuler(e);
      s.set(r.sc, r.sc, r.sc);
      m.compose(p, q, s);
      rockMesh.setMatrixAt(i, m);
    });
    rockMesh.instanceMatrix.needsUpdate = true;
  }
  pieces += rocks.length;

  // ---- dry-stone walls: 3 zigzag low runs, merged into ONE mesh -------------------------------------------------------
  {
    const WALL_PTS = [[-0.95, 0], [0.95, 0], [0.95, 0.55], [-0.95, 0.55]];
    const wallMats = H.printed(WALL_PTS, paintStoneWallLow, { res: 0.7 });
    const wallMat = Array.isArray(wallMats) ? wallMats[0] : wallMats;
    wallMat.side = THREE.DoubleSide;
    const geos = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    const zigzag = (pts) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const len = Math.hypot(bx - ax, bz - az), segs = Math.max(1, Math.round(len / 1.9));
        const yaw = Math.atan2(bz - az, bx - ax);
        for (let k = 0; k < segs; k++) {
          const u = (k + 0.5) / segs;
          const x = ax + (bx - ax) * u, z = az + (bz - az) * u;
          const g = new THREE.PlaneGeometry(1.9, 0.55);
          // wall UVs are horizontal card coords (x right, y up): translate so feet at y 0
          const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
          for (let vi = 0; vi < pos.count; vi++) uv.setXY(vi, pos.getX(vi), pos.getY(vi) + 0.275);
          g.translate(0, 0.275, 0);
          e.set(0, -yaw, 0); q.setFromEuler(e);
          p.set(x, 0, z);
          m.compose(p, q, s);
          geos.push(g.applyMatrix4(m));
          pieces++;
        }
      }
    };
    zigzag([[-66, -66.5], [-63, -64.8], [-60, -66.2], [-57.5, -64.6]]);
    zigzag([[-47, -59.5], [-44.5, -58], [-42, -59.4], [-39.5, -57.8]]);
    zigzag([[-58, -71], [-55.5, -69.4], [-53, -70.8]]);
    zigzag([[-72, -60], [-69.5, -58.4], [-67, -59.8], [-64.5, -58.2], [-62, -59.6]]);
    const mesh = new THREE.Mesh(mergeG(geos), wallMat);
    mesh.castShadow = false; mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // ---- ibex cluster + the birds ---------------------------------------------------------------------------------------
  const fauna = makeFauna(H);
  fauna.add('ibex', -64, -66, { n: 3, radius: 5, speed: 0.3, seed: 81, grazeRatio: 0.5 });
  fauna.add('ibex', -49, -70, { n: 2, radius: 4, speed: 0.28, seed: 82, grazeRatio: 0.5 });
  // the shepherd's dog, pottering round the hut
  fauna.add('dog', HX + 1.5, HZ + 1.5, { n: 1, radius: 2.5, speed: 0.5, seed: 83, grazeRatio: 0 });
  fauna.finish();
  pieces += 6;

  const birds = makeBirds(H);
  birds.flock({ kind: 'eagle', n: 1, center: [-55, -68], radius: 24, alt: [10, 13], speed: 3.4, seed: 91, formation: 'cloud', stretch: 1.5 });
  birds.flock({ kind: 'crow', n: 3, center: [-45, -62], radius: 10, alt: [10, 12.5], speed: 4.5, seed: 92, formation: 'cloud' });
  birds.finish();
  pieces += 4;

  // ---- the shepherd hut at (-52,-62): stone walls, sod roof, thin smoke, the shepherd on a short loop -------------------
  let plume = null;
  {
    const g = new THREE.Group();
    const FW = 2.0, FH = 0.95, RH = 0.7;
    const frontPts = [[-FW / 2, 0], [FW / 2, 0], [FW / 2, FH], [0, FH + RH], [-FW / 2, FH]];
    const FMATS = H.printed(frontPts, paintHutGable, { res: 0.9, cross: true });
    const front = crossCard(frontPts, { materials: FMATS, angle: 90 });
    g.add(front);
    // side walls: stone-print cross pair so the hut reads solid from the flank
    const sidePts = [[-0.8, 0], [0.8, 0], [0.8, FH], [-0.8, FH]];
    const SMATS = H.printed(sidePts, paintHutWall, { res: 0.9, cross: true });
    const side = crossCard(sidePts, { materials: SMATS, angle: 90 });
    side.rotation.y = PI / 2;
    g.add(side);
    H.popup(null, null, { node: g, x: HX, z: HZ, yaw: 0.45, height: FH + RH, level: true });
    plume = smokePlume(H, HX + 0.4, FH + RH + 0.55, HZ + 0.2, { scale: 0.45, count: 3, period: 4.6, tint: '#dcd8cc' });
    pieces += 5;
  }
  // the shepherd: a short loop between the hut and the nearest wall run
  folk.add(HX + 2, HZ + 2.5, {
    kind: 'herder',
    path: { pts: [[HX + 2, HZ + 2.5], [HX + 5, HZ + 4], [HX + 4, HZ - 2], [HX - 1, HZ - 1]], speed: 0.55, pause: 2.5 },
  });
  pieces++;

  function update(dt, t) {
    fauna.update(dt, t);
    birds.update(dt, t);
    if (plume) plume.update(dt, t);
  }

  H.spots.highmeadow = [[-52, 1.5, -62], [-52, 1, -62]];

  return {
    update,
    reset() { if (plume) plume.reset(); },
    stats: { pieces, flowers: 30, rocks: rocks.length, ibex: 5 },
  };
}

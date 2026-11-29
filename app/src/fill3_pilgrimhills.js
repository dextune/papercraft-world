// fill3_pilgrimhills.js — plan3 NE_GAP N1 (world/plan3/NE_GAP.md): the pilgrim-road hill country filling the
// big green gap between the train valley and the desert, x 28..64 z -78..-28. Red sandstone mesas and a butte,
// a dry wadi with a small stone arch bridge, a ruined aqueduct marching downhill, wayside statuette shrines,
// guide stones and wells along the pilgrim road, a roofed rest shelter, 7 robed pilgrims actually walking the
// pilgrim path (ping-pong, staggered), 70+ dry shrubs and 30 rock piles in single merged draws, ibex on the
// mesa slopes, a circling eagle, crows at the shelter, and warm yellow-green ground print patches.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { ROADS, ROADS_EXT, PILGRIM_PATH } from './map.js';
import { makeFauna, makeBirds } from './fill_shared.js';
import { landBlocked, batchCards, stripShadows, mergeGeoms, cardGeometry , triGeometry } from './fill_traffic.js';

const PI = Math.PI;

// ---- road clearance: every printed track ±2u (roads are printed on the page — never cover them) --------------
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}
function pathDist(pts, x, z) {
  let d = 1e9;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, z, pts[i], pts[i + 1]));
  return d;
}
const ALL_TRACKS = [...ROADS, ...ROADS_EXT];
function nearRoad(x, z, r = 2) {
  for (const t of ALL_TRACKS) if (pathDist(t, x, z) < r) return true;
  return false;
}
const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
// placement guard: the sea/other zones (landBlocked) + the train valley with margin + all roads
function blocked(x, z) {
  if (landBlocked(x, z)) return true;
  if (inEllipse(x, z, -8, -68, 48, 28)) return true;   // train valley, marginal extra
  if (nearRoad(x, z)) return true;
  return false;
}

// ---- flat ground-card helper (fill2_shore idiom): a silhouette card lying ON the ground -----------------------
function flatGeo(pts) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  g.rotateX(-PI / 2);
  return g;
}
// UV-normalised variant for direct-canvas alpha prints: the flatGeo above keeps shape-coordinate UVs (the printed()
// pipeline's convention); the alpha washes below bypass that pipeline entirely, so their UVs run 0..1 across the bbox.
function flatGeoUV(pts) {
  const bb = P2.bbox(pts);
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.x0) / (bb.w || 1), (pos.getY(i) - bb.y0) / (bb.h || 1));
  g.rotateX(-PI / 2);
  return g;
}
// alphaMat: paint a ground wash DIRECTLY onto a canvas — no printCard pipeline. printCard is the wrong tool for
// translucent ground washes: it floods a cream 'bleed' fill behind every pixel (destination-over), so any ink
// below ~80% alpha renders as opaque cream. Draw in shape coordinates (y up) like the P.* painters.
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

// ---- paints ----------------------------------------------------------------------------------------------------
function paintMesa(P) {   // red sandstone: stacked sediment bands, a pale cap rock, talus pooling at the foot
  const { box } = P;
  P.gradient('#c07a4e', '#8a4a30', 0.3); P.felt(0.5);
  // sediment bands: wavy strata in alternating red tones, thickness varying along x, pinching out at the
  // silhouette edges — reads as rock bedding, not sawn planks (straight fillRect bands read as wood grain)
  const bands = ['#b06a44', '#b87648', '#a86038', '#bd7f52', '#a65e38'];   // close tones: beds read as one rock mass, not planks
  for (let i = 0; i < 5; i++) {
    const y0 = box.h * (0.1 + i * 0.17), th = box.h * (0.045 + (i % 2) * 0.02);
    const col = bands[i], ph = i * 2.3;
    P.layer((q) => {
      q.beginPath();
      const x0 = -box.w / 2, x1 = box.w / 2, N2 = 24;
      for (let k = 0; k <= N2; k++) {
        const x = x0 + (x1 - x0) * (k / N2);
        const y = y0 + Math.sin(x * 2.1 + ph) * box.h * 0.012 + Math.sin(x * 5.3 + ph * 1.7) * box.h * 0.006;
        k ? q.lineTo(x, y) : q.moveTo(x, y);
      }
      for (let k = N2; k >= 0; k--) {
        const x = x0 + (x1 - x0) * (k / N2);
        const pinch = 0.55 + 0.45 * Math.sin(x * 1.4 + ph * 0.8);   // the bed swells and thins along its run
        const y = y0 + Math.sin(x * 2.1 + ph) * box.h * 0.012 + Math.sin(x * 5.3 + ph * 1.7) * box.h * 0.006 + th * pinch;
        q.lineTo(x, y);
      }
      q.closePath(); q.fill();
    }, col, { lip: 0.2, shadow: 0.25 });
  }
  // the pale cap rock along the flat top
  P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.88, box.w, box.h * 0.12); }, '#d8b088', { lip: 0.3, shadow: 0.2 });
  // vertical crack streaks
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e3520', 0.3); q.lineWidth = 1.1 * P.px; q.lineCap = 'round';
    for (const fx of [-0.32, -0.08, 0.18, 0.4]) {
      q.beginPath();
      q.moveTo(box.w * fx, box.h * 0.86);
      q.lineTo(box.w * fx - box.w * 0.03, box.h * 0.2);
      q.stroke();
    }
  });
  // talus: lighter scree pooling at the base
  P.layer((q) => {
    q.beginPath(); q.moveTo(-box.w / 2, 0);
    q.quadraticCurveTo(0, box.h * 0.16, box.w / 2, box.h * 0.03);
    q.lineTo(box.w / 2, 0); q.closePath(); q.fill();
  }, '#d0a074', { lip: 0.2, shadow: 0.15 });
  P.marks('hatch', { color: '#7a3c24', alpha: 0.22, size: 0.07, angle: 0.3, width: 1.0 });
}
function drawWash(q, box) {   // the dry wadi bed: pale silt with a meandering darker channel and a faint sky glint
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  q.beginPath(); q.ellipse(cx, cy, box.w * 0.46, box.h * 0.4, 0, 0, 7);
  q.fillStyle = P2.rgba('#c8ad76', 0.5); q.fill();
  q.lineCap = 'round';
  q.strokeStyle = P2.rgba('#a8895e', 0.75); q.lineWidth = 0.05;
  q.beginPath(); q.moveTo(box.x0 + box.w * 0.06, cy - box.h * 0.05);
  q.quadraticCurveTo(cx - box.w * 0.1, cy - box.h * 0.28, cx + box.w * 0.1, cy + box.h * 0.04);
  q.quadraticCurveTo(cx + box.w * 0.28, cy + box.h * 0.32, box.x1 - box.w * 0.06, cy);
  q.stroke();
  // the rare rain's glint: one pale reflective thread
  q.strokeStyle = P2.rgba('#c8d8dc', 0.55); q.lineWidth = 0.024;
  q.beginPath(); q.moveTo(cx - box.w * 0.3, cy - box.h * 0.08);
  q.quadraticCurveTo(cx, cy - box.h * 0.2, cx + box.w * 0.28, cy);
  q.stroke();
  // pebble dots
  q.fillStyle = P2.rgba('#9a8468', 0.6);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    q.beginPath(); q.arc(cx + Math.cos(a) * box.w * 0.3, cy - box.h * 0.2 + box.h * ((i * 0.37) % 0.4), box.h * 0.03, 0, 7); q.fill();
  }
}
function paintBridgeStone(P) {   // warm grey cobble masonry with voussoir wedges round the arch
  const { box } = P;
  P.gradient('#a89a84', '#7e7260', 0.3); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5e544a', 0.6); q.lineWidth = 1.1 * P.px;
    for (let i = 1; i < 4; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.22); q.lineTo(box.w / 2, box.h * i * 0.22 + 1); q.stroke(); }
    for (let i = 0; i < 6; i++) {
      const x0 = -box.w / 2 + (i + 0.5) * box.w / 6;
      q.beginPath(); q.moveTo(x0, box.h * (i % 2 ? 0.44 : 0.22)); q.lineTo(x0, box.h * (i % 2 ? 0.66 : 0.44)); q.stroke();
    }
  });
  // the arch ring: voussoir wedges fanning round the hole
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5e544a', 0.7); q.lineWidth = 1.3 * P.px;
    const cx = 0, cy = box.h * 0.18, r = box.w * 0.22;
    for (let i = 0; i <= 6; i++) {
      const a = PI * (i / 6);
      q.beginPath();
      q.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
      q.lineTo(cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 1.1);
      q.stroke();
    }
  });
  P.marks('rivet', { color: '#6e6455', alpha: 0.3, size: 0.025, density: 1 });
}
function paintAqueduct(P) {   // older, more weathered than the bridge: red-tinted sandstone ashlar, moss streaks
  const { box } = P;
  P.gradient('#b08a62', '#8a6544', 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e4e32', 0.55); q.lineWidth = 1.1 * P.px;
    for (let i = 1; i < 5; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.18); q.lineTo(box.w / 2, box.h * i * 0.18); q.stroke(); }
  });
  // the channel course along the top where the water ran
  P.layer((q) => { q.fillRect(-box.w / 2, box.h * 0.86, box.w, box.h * 0.1); }, '#96714c', { lip: 0.3, shadow: 0.25 });
  // dry moss and mineral streaks under the arch
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6a7040', 0.5); q.lineWidth = 1.6 * P.px; q.lineCap = 'round';
    for (const fx of [-0.28, 0.24]) {
      q.beginPath(); q.moveTo(box.w * fx, box.h * 0.62); q.lineTo(box.w * fx + box.w * 0.02, box.h * 0.3); q.stroke();
    }
  });
  P.marks('rivet', { color: '#7a5a3c', alpha: 0.3, size: 0.025, density: 1 });
}
function paintStatueShrine(P) {   // a wayside statuette shrine: the robed figure standing in its niche
  const { box } = P;
  P.gradient('#b49a74', '#8a6e4e', 0.35); P.felt(0.5);
  // the niche: a dark arched recess with the pale figure inside
  P.layer((q) => {
    q.beginPath();
    q.moveTo(-box.w * 0.26, box.h * 0.08); q.lineTo(box.w * 0.26, box.h * 0.08);
    q.lineTo(box.w * 0.26, box.h * 0.55); q.arc(0, box.h * 0.55, box.w * 0.26, 0, PI, true);
    q.closePath(); q.fill();
  }, '#4a3826', { lip: 0.4, shadow: 0.35 });
  P.layer((q) => {   // the statuette: robed, arms folded — a simple pale silhouette
    q.beginPath();
    q.arc(0, box.h * 0.52, box.w * 0.075, 0, 7); q.fill();                       // head
    q.moveTo(-box.w * 0.1, box.h * 0.46);
    q.quadraticCurveTo(0, box.h * 0.5, box.w * 0.1, box.h * 0.46);
    q.lineTo(box.w * 0.13, box.h * 0.12); q.lineTo(-box.w * 0.13, box.h * 0.12);
    q.closePath(); q.fill();
  }, '#d8c8a8', { lip: 0.3, shadow: 0.2 });
  // offering shelf with two tiny bowls
  P.layer((q) => { q.fillRect(-box.w * 0.3, box.h * 0.04, box.w * 0.6, box.h * 0.05); }, '#6e5638', { lip: 0.3, shadow: 0.2 });
  P.marks('rivet', { color: '#7a5f42', alpha: 0.3, size: 0.02, density: 1 });
}
function paintGuideStone(P) {   // a tall carved waymarker: chevron cuts pointing along the road, a small cross mark
  const { box } = P;
  P.gradient('#9a9186', '#6e685e', 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#4e4a42', 0.75); q.lineWidth = 1.6 * P.px; q.lineCap = 'round';
    // chevrons pointing up-road
    for (const fy of [0.42, 0.58]) {
      q.beginPath();
      q.moveTo(-box.w * 0.2, box.h * fy); q.lineTo(0, box.h * (fy + 0.1)); q.lineTo(box.w * 0.2, box.h * fy);
      q.stroke();
    }
    // the pilgrim cross mark near the top
    q.lineWidth = 1.3 * P.px;
    q.beginPath(); q.moveTo(0, box.h * 0.78); q.lineTo(0, box.h * 0.92); q.stroke();
    q.beginPath(); q.moveTo(-box.w * 0.09, box.h * 0.85); q.lineTo(box.w * 0.09, box.h * 0.85); q.stroke();
  });
  P.marks('rivet', { color: '#5e5a50', alpha: 0.35, size: 0.02, density: 1 });
}
function paintWellHouse(P) {   // the well's roof: a little gabled shelter on two posts, the dark mouth below
  const { box } = P;
  P.gradient('#8a6a48', '#644832', 0.4); P.felt(0.5);
  // shingle courses on the roof band
  P.layer((q) => {
    q.strokeStyle = P2.rgba('#543e28', 0.7); q.lineWidth = 1.2 * P.px;
    for (let i = 0; i < 3; i++) {
      const y = box.h * (0.72 + i * 0.09);
      q.beginPath(); q.moveTo(-box.w * (0.5 - i * 0.1), y); q.lineTo(box.w * (0.5 - i * 0.1), y); q.stroke();
    }
  }, 'rgba(0,0,0,0)', { lip: 0, shadow: 0 });
  // the posts
  P.layer((q) => {
    for (const s of [-1, 1]) q.fillRect(s * box.w * 0.3 - box.w * 0.04, box.h * 0.18, box.w * 0.08, box.h * 0.55);
  }, '#543e28', { lip: 0.3, shadow: 0.2 });
  // the rope and bucket hanging from the roof beam
  P.layer((q) => {
    q.strokeStyle = P2.rgba('#3e2e1e', 0.9); q.lineWidth = 1.1 * P.px;
    q.beginPath(); q.moveTo(0, box.h * 0.7); q.lineTo(0, box.h * 0.38); q.stroke();
    q.fillRect(-box.w * 0.07, box.h * 0.3, box.w * 0.14, box.h * 0.1);
  }, '#3e2e1e', { lip: 0.3, shadow: 0.2 });
}
function paintWellRing(P) {   // the stone ring mouth, a pale water glint inside — a working well, not a dry one
  const { box } = P;
  P.gradient('#9a9186', '#6e685e', 0.3); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5e5a50', 0.6); q.lineWidth = 1.1 * P.px;
    for (let i = 1; i < 3; i++) { q.beginPath(); q.moveTo(-box.w / 2, box.h * i * 0.33); q.lineTo(box.w / 2, box.h * i * 0.33); q.stroke(); }
  });
  P.layer((q) => { q.beginPath(); q.ellipse(0, box.h * 0.85, box.w * 0.32, box.h * 0.16, 0, 0, 7); q.fill(); }, '#26343c', { lip: 0.2, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.ellipse(-box.w * 0.06, box.h * 0.85, box.w * 0.12, box.h * 0.06, -0.2, 0, 7); q.fill(); }, P2.rgba('#a8c8cc', 0.7), { lip: 0, shadow: 0 });
}
function paintDryShrub(P) {   // a dense dry scrub mound: the papery mass reads first, twig tips second
  const { box } = P;
  P.gradient('#a3824e', '#77603a', 0.35); P.felt(0.5);
  // the scrub mass: overlapping dry-leaf dabs filling the mound so it reads as a bush, not bare sticks
  P.marks('dab', { color: '#8a6c40', alpha: 0.55, size: 0.09, density: 1.5 });
  P.marks('dab', { color: '#c0a06a', alpha: 0.4, size: 0.06, density: 1.1 });
  // twiggy bare branches poking out of the mound crown (kept inside the silhouette)
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#54402a', 0.85); q.lineWidth = 0.9 * P.px; q.lineCap = 'round';
    for (const [x0, x1, y1] of [[-0.18, -0.3, 0.82], [-0.04, 0.02, 0.95], [0.12, 0.26, 0.86], [0.26, 0.38, 0.7]]) {
      q.beginPath(); q.moveTo(x0 * box.w, box.h * 0.3); q.lineTo(x1 * box.w, box.h * y1); q.stroke();
      q.beginPath(); q.moveTo(x1 * box.w, box.h * y1); q.lineTo((x1 + 0.08) * box.w, box.h * (y1 - 0.12)); q.stroke();
    }
  });
  P.marks('rivet', { color: '#5a4630', alpha: 0.3, size: 0.03, density: 1 });
}
function paintRockPile(P) {   // a heap of warm hill stones
  const { box } = P;
  P.gradient('#a09482', '#786e5e', 0.35); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#5e5648', 0.65); q.lineWidth = 1.2 * P.px;
    // a few stone outlines inside the heap
    for (const [fx, fy, fw] of [[-0.28, 0.22, 0.2], [0.05, 0.3, 0.24], [0.3, 0.18, 0.16], [-0.05, 0.52, 0.18]]) {
      q.beginPath(); q.ellipse(box.w * fx, box.h * fy, box.w * fw, box.h * 0.2, 0.2, 0, 7); q.stroke();
    }
  });
  P.marks('rivet', { color: '#6e6455', alpha: 0.3, size: 0.02, density: 1 });
}
function drawGrassPatch(q, box) {   // the warm yellow-green dry grass scribble, flat on the ground
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  q.beginPath(); q.ellipse(cx, cy, box.w * 0.44, box.h * 0.4, 0, 0, 7);
  q.fillStyle = P2.rgba('#a8a85e', 0.4); q.fill();
  q.strokeStyle = P2.rgba('#8a8a4e', 0.55); q.lineWidth = 0.018; q.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = cx - box.w * 0.36 + (i / 14) * box.w * 0.72, y = cy - box.h * 0.2 + box.h * ((i * 0.43) % 0.4);
    q.beginPath(); q.moveTo(x, y); q.lineTo(x + box.w * 0.04, y + box.h * 0.12); q.stroke();
  }
  // gravel scribble
  q.fillStyle = P2.rgba('#a8946e', 0.5);
  for (let i = 0; i < 8; i++) {
    q.beginPath(); q.arc(cx + Math.sin(i * 2.7) * box.w * 0.3, cy - box.h * 0.25 + box.h * ((i * 0.29) % 0.5), box.h * 0.03, 0, 7); q.fill();
  }
}
function paintShelterRoof(P) {   // the rest-shelter roof: weathered planks with a pale cloth patch
  const { box } = P;
  P.gradient('#8a6f4c', '#5e4a32', 0.4); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#4e3c28', 0.6); q.lineWidth = 1.1 * P.px;
    for (const fx of [-0.3, 0, 0.3]) { q.beginPath(); q.moveTo(box.w * fx, 0); q.lineTo(box.w * fx + 1, box.h); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(-box.w * 0.18, box.h * 0.2, box.w * 0.24, box.h * 0.3); }, '#c8bc9e', { lip: 0.2, shadow: 0.1 });
}
function paintWood(P) {
  const { box } = P;
  P.gradient('#7a5a3c', '#543e28', 0.4); P.felt(0.5);
  P.marks('rivet', { color: '#543e28', alpha: 0.3, size: 0.03, density: 1 });
}

// =================================================================================================================
export function buildPilgrimhillsZone(H, rect, folk, ctx) {
  const rng = P2.rng(9100);
  const updaters = [];
  let pieces = 0;
  const keepClear = [];   // structure positions to keep the scatter off

  // ---- the mesas and the butte: red sandstone terrace silhouettes, flat tops, sediment band prints --------------
  // two shared shapes/prints stamped five times at varied scale and yaw. (38,-62) replaces the spec's (36,-64):
  // that spot sits inside the train valley's exclusion ellipse.
  const MESA1_PTS = [[-4.4, 0], [4.4, 0], [4.15, 1.3], [3.5, 1.45], [3.4, 2.6], [2.7, 2.75], [2.65, 3.9], [-2.65, 3.9], [-2.75, 2.75], [-3.4, 2.6], [-3.5, 1.45], [-4.15, 1.3]];
  const MESA2_PTS = [[-3.4, 0], [3.4, 0], [3.2, 1.1], [2.6, 1.2], [2.5, 2.3], [1.9, 2.4], [1.85, 3.6], [-1.85, 3.6], [-1.95, 2.4], [-2.55, 2.3], [-2.65, 1.2], [-3.2, 1.1]];
  const MESA1_MATS = H.printed(MESA1_PTS, paintMesa, { res: 0.7, cross: true });
  const MESA2_MATS = H.printed(MESA2_PTS, paintMesa, { res: 0.7, cross: true });
  const MESAS = [
    [52, -66, 0.4, 1.55, 0], [44, -52, -0.3, 1.3, 1], [58, -44, 0.9, 1.1, 0], [38.5, -61.5, 0.15, 1.2, 1], [56, -70, -0.5, 0.85, 1],
  ];
  for (const [mx, mz, myaw, ms, shape] of MESAS) {
    if (landBlocked(mx, mz)) continue;
    const pts = shape ? MESA2_PTS : MESA1_PTS, mats = shape ? MESA2_MATS : MESA1_MATS;
    const mesa = crossCard(pts, { materials: mats, angle: 78, halves: 'front' });   // half cross: T-form, one fewer mesh per mesa
    H.popup(null, null, { node: mesa, x: mx, z: mz, yaw: myaw, height: 3.9 * ms, scale: ms, sway: 0 });
    keepClear.push([mx, mz, 6.5 * ms]);
    pieces += 2;
  }

  // ---- the dry wadi: a zigzag chain of flat wash cards (38,-52)→(50,-40), pale silt with a glint thread ---------
  {
    const WADI_PTS = P2.shape.radial(P2.rng(913), { rx: 2.6, ry: 0.85, lobes: 7, depth: 0.12, n: 60 });
    const WADI_MATS = alphaMat(WADI_PTS, drawWash);
    const CHAIN = [[38, -52], [41, -49], [44, -46], [47, -43], [50, -40]];
    const pl = [];
    for (let i = 0; i < CHAIN.length; i++) {
      const [wx, wz] = CHAIN[i];
      const nx = CHAIN[Math.min(i + 1, CHAIN.length - 1)][0] - CHAIN[Math.max(i - 1, 0)][0];
      const nz = CHAIN[Math.min(i + 1, CHAIN.length - 1)][1] - CHAIN[Math.max(i - 1, 0)][1];
      if (blocked(wx, wz)) continue;
      pl.push({ x: wx, z: wz, y: 0.04, yaw: Math.atan2(nx, nz) + PI / 2, scale: 0.72 + (i % 2) * 0.18 });
      pieces++;
    }
    batchCards(H, flatGeoUV(WADI_PTS), [WADI_MATS], pl);
  }

  // ---- the stone arch bridge where the wadi passes under the pilgrim country, at (44,-46) ------------------------
  {
    const BW = 3.4, BH = 1.15;
    const BRIDGE_PTS = [[-BW / 2, 0], [BW / 2, 0], [BW / 2, BH * 0.72], [BW * 0.3, BH], [-BW * 0.3, BH], [-BW / 2, BH * 0.72]];
    const archHole = [[-0.55, 0], [0.55, 0], [0.55, 0.3], [0.3, 0.52], [0, 0.6], [-0.3, 0.52], [-0.55, 0.3]];
    const BRIDGE_MATS = H.printed(BRIDGE_PTS, paintBridgeStone, { res: 0.9, cross: true, holes: [archHole] });
    const bridge = makeCard(BRIDGE_PTS, { materials: BRIDGE_MATS, holes: [archHole], thickness: 0.16, edgeWidth: 0.07 });
    // spanning the wadi: the wash runs NE there, so the bridge deck rides across it NW-SE
    H.popup(null, null, { node: bridge, x: 44, z: -46, yaw: -PI / 4, height: BH, level: true });
    pieces++;
  }

  // ---- the aqueduct ruin: five arches marching (56,-58)→(62,-50) plus one half-collapsed stump -------------------
  {
    const AW = 2.05, AH = 2.3;
    const ARCH_PTS = [[-AW / 2, 0], [AW / 2, 0], [AW / 2, AH], [-AW / 2, AH]];
    const archHole = [[-0.42, 0], [0.42, 0], [0.42, 0.95], [0.22, 1.3], [0, 1.42], [-0.22, 1.3], [-0.42, 0.95]];
    const ARCH_MATS = H.printed(ARCH_PTS, paintAqueduct, { res: 0.8, cross: true, holes: [archHole] });
    const template = makeCard(ARCH_PTS, { materials: ARCH_MATS, holes: [archHole], thickness: 0.14, edgeWidth: 0.06 });
    // the arcade direction
    const x0 = 56, z0 = -58, x1 = 62, z1 = -50;
    const yaw = Math.atan2(-(z1 - z0), x1 - x0);
    const pl = [];
    for (let i = 0; i < 5; i++) {
      const u = i / 5.4;
      const ax = x0 + (x1 - x0) * u, az = z0 + (z1 - z0) * u;
      if (blocked(ax, az)) continue;
      pl.push({ x: ax, z: az, yaw, scale: 1 - i * 0.04 });
      pieces++;
    }
    batchCards(H, template, ARCH_MATS, pl);
    keepClear.push([59, -54, 4.5]);
    // the broken stump: a jagged half-arch at the downhill end
    const STUMP_PTS = [[-AW / 2, 0], [AW / 2, 0], [AW * 0.4, 1.1], [AW * 0.1, 0.85], [-AW * 0.2, 1.35], [-AW / 2, 1.0]];
    const STUMP_MATS = H.printed(STUMP_PTS, paintAqueduct, { res: 0.8, cross: true });
    const stump = makeCard(STUMP_PTS, { materials: STUMP_MATS, thickness: 0.14, edgeWidth: 0.06 });
    const sx = x0 + (x1 - x0) * 0.93, sz = z0 + (z1 - z0) * 0.93;
    H.popup(null, null, { node: stump, x: sx, z: sz, yaw, height: 1.35 });
    pieces++;
    // two fallen voussoir blocks at its foot
    const BLK_PTS = [[-0.5, 0], [0.5, 0], [0.45, 0.45], [-0.42, 0.5]];
    const BLK_MATS = H.printed(BLK_PTS, paintAqueduct, { res: 0.6, cross: true });
    const bpl = [];
    for (const [dx, dz] of [[1.4, 0.8], [-0.9, 1.5]]) {
      const bx = sx + dx, bz = sz + dz;
      if (blocked(bx, bz)) continue;
      bpl.push({ x: bx, z: bz, yaw: rng() * 2, scale: 0.8 + rng() * 0.3 });
      pieces++;
    }
    if (bpl.length) batchCards(H, crossCard(BLK_PTS, { materials: BLK_MATS, angle: 90 }), BLK_MATS, bpl);
  }

  // ---- roadside furniture along the pilgrim way -------------------------------------------------------------------
  // guide stones at every path vertex, offset to alternating sides 3u off the track — one merged draw
  {
    const GS_PTS = [[-0.32, 0], [0.32, 0], [0.26, 1.15], [0.1, 1.45], [-0.14, 1.4], [-0.28, 1.1]];
    const GS_MATS = H.printed(GS_PTS, paintGuideStone, { res: 0.7, cross: true });
    const pl = [];
    for (let i = 1; i < PILGRIM_PATH.length - 1 && pl.length < 9; i++) {
      const [vx, vz] = PILGRIM_PATH[i];
      if (vz < -62 || vz > 6) continue;   // only within the hills reach (and a little past the south end)
      const [px, pz] = PILGRIM_PATH[i - 1], [nx, nz] = PILGRIM_PATH[i + 1];
      let dx = nx - px, dz = nz - pz;
      const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const side = i % 2 ? 1 : -1;
      const gx = vx + (-dz) * 3.0 * side, gz = vz + dx * 3.0 * side;
      if (blocked(gx, gz)) continue;
      pl.push({ x: gx, z: gz, yaw: rng() * 0.6 + side * 0.4, scale: 0.85 + rng() * 0.35 });
      pieces++;
    }
    batchCards(H, crossCard(GS_PTS, { materials: GS_MATS, angle: 88 }), GS_MATS, pl);
  }

  // wayside statuette shrines, three — the pilgrim identity pieces, offset the other side of the track
  {
    const SHR_PTS = [[-0.55, 0], [0.55, 0], [0.55, 0.85], [0, 1.3], [-0.55, 0.85]];
    const SHR_MATS = H.printed(SHR_PTS, paintStatueShrine, { res: 0.9, cross: true });
    const pl = [];
    for (const [sx, sz, syaw] of [[29.5, -41, 0.8], [36.5, -25.5, -0.7], [46, -13.5, 0.5]]) {
      if (blocked(sx, sz)) continue;
      if (pathDist(PILGRIM_PATH, sx, sz) < 2.4) continue;
      pl.push({ x: sx, z: sz, yaw: syaw, scale: 1 + rng() * 0.15 });
      pieces += 2;
    }
    batchCards(H, crossCard(SHR_PTS, { materials: SHR_MATS, angle: 85 }), SHR_MATS, pl);
  }

  // the two working wells: ring mouths in one merged draw + little gabled well-houses (popups, they rise)
  {
    const RING_PTS = [[-0.8, 0], [0.8, 0], [0.75, 0.55], [-0.75, 0.55]];
    const RING_MATS = H.printed(RING_PTS, paintWellRing, { res: 0.8, cross: true });
    const WH_PTS = [[-0.95, 0], [0.95, 0], [0.8, 1.0], [0, 1.45], [-0.8, 1.0]];
    const WH_MATS = H.printed(WH_PTS, paintWellHouse, { res: 0.8, cross: true });
    const WELLS = [[30.5, -30, 0.5], [52.5, -11, -0.4]];
    const rings = [], houses = [];
    for (const [wx, wz, wyaw] of WELLS) {
      if (landBlocked(wx, wz)) continue;
      rings.push({ x: wx, z: wz, yaw: wyaw });
      houses.push({ x: wx, z: wz, yaw: wyaw });
      keepClear.push([wx, wz, 2.6]);
      pieces += 3;
    }
    // both well houses merge into ONE mesh and both rings into ONE (the batching mandate for repeated props)
    if (houses.length) batchCards(H, crossCard(WH_PTS, { materials: WH_MATS, angle: 84 }), WH_MATS, houses);
    if (rings.length) batchCards(H, crossCard(RING_PTS, { materials: RING_MATS, angle: 90 }), RING_MATS, rings);
  }

  // the rest shelter at (47,-19): a plank roof on four posts, a bench, water jar — the pilgrims' midday shade
  {
    const SX = 47, SZ = -19, SYAW = 0.35;
    const POST_PTS = [[-0.08, 0], [0.08, 0], [0.07, 1.5], [-0.07, 1.5]];
    const POST_MATS = H.printed(POST_PTS, paintWood, { res: 0.6, cross: true });
    const posts = [];
    for (const [dx, dz] of [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]]) {
      const c = Math.cos(SYAW), s = Math.sin(SYAW);
      const px = SX + dx * c + dz * s, pz = SZ - dx * s + dz * c;
      posts.push({ x: px, z: pz, yaw: SYAW });
    }
    batchCards(H, crossCard(POST_PTS, { materials: POST_MATS, angle: 90 }), POST_MATS, posts);
    pieces += 4;
    // the roof: a flat plank card slightly tilted, riding on the posts
    const ROOF_PTS = [[-1.5, 0], [1.5, 0], [1.5, 1.7], [-1.5, 1.7]];
    const ROOF_MATS = H.printed(ROOF_PTS, paintShelterRoof, { res: 0.7, cross: false });
    const roofM = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.7), Array.isArray(ROOF_MATS) ? ROOF_MATS[0] : ROOF_MATS);
    {
      const pos = roofM.geometry.getAttribute('position'), uv = roofM.geometry.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 1.5, pos.getY(i) + 0.85);
    }
    roofM.rotation.x = -PI / 2 + 0.12;
    roofM.position.y = 1.52;
    const rg = new THREE.Group(); rg.add(roofM);
    H.popup(null, null, { node: rg, x: SX, z: SZ, yaw: SYAW, height: 1.6, level: true, self: true });
    pieces++;
    // the bench and the water jar
    const BENCH_PTS = [[-0.85, 0], [0.85, 0], [0.8, 0.42], [-0.8, 0.42]];
    const BENCH_MATS = H.printed(BENCH_PTS, paintWood, { res: 0.6, cross: true });
    const bench = crossCard(BENCH_PTS, { materials: BENCH_MATS, angle: 90 });
    H.popup(null, null, { node: bench, x: SX - 0.2, z: SZ + 0.15, yaw: SYAW, height: 0.42, level: true });
    pieces += 2;
    keepClear.push([SX, SZ, 3]);
  }

  // ---- the pilgrim procession: 7 walkers on the pilgrim road through the hills, staggered phases -----------------
  // sub-paths of the full pilgrim road so walkers stay in the hill country; folk ping-pong with phase u = index*0.37.
  const SEGMENTS = [
    PILGRIM_PATH.slice(0, 5),    // [20,-60] → [40,-16]
    PILGRIM_PATH.slice(1, 6),    // [28,-44] → [50,-8]
    PILGRIM_PATH.slice(2, 6),    // [34,-28] → [50,-8]
  ];
  const KINDS = ['robed', 'robed', 'herder', 'robed', 'monk', 'robed', 'herder'];
  for (let i = 0; i < 7; i++) {
    const base = SEGMENTS[i % SEGMENTS.length];
    const pts = base.map(([x, z]) => [x + (rng() - 0.5) * 1.1, z + (rng() - 0.5) * 1.1]);
    folk.add(0, 0, { kind: KINDS[i], path: { pts, speed: 0.5 + rng() * 0.4, pause: 1.2 + rng() * 2.5 } });
  }
  pieces += 7;

  // ---- the dry shrub and rock-pile scatter: the density layer, two merged draws -----------------------------------
  {
    const SHRUB_PTS = P2.shape.mound(P2.rng(917), { w: 0.9, h: 0.75, lobes: 6 });
    const SHRUB_MATS = H.printed(SHRUB_PTS, paintDryShrub, { res: 0.55, cross: true });
    const pl = [];
    let n = 0, guard = 0;
    while (n < 80 && guard++ < 1100) {
      const x = 28 + rng() * 36, z = -78 + rng() * 50;
      if (blocked(x, z)) continue;
      if (keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
      if (pl.some((p) => Math.hypot(p.x - x, p.z - z) < 1.7)) continue;
      pl.push({ x, z, yaw: rng() * 2, scale: 0.85 + rng() * 0.75 });
      n++; pieces++;
    }
    batchCards(H, triGeometry(SHRUB_PTS, SHRUB_MATS), SHRUB_MATS, pl);

    const ROCK_PTS = P2.shape.mound(P2.rng(919), { w: 0.85, h: 0.5, lobes: 5 });
    const ROCK_MATS = H.printed(ROCK_PTS, paintRockPile, { res: 0.5, cross: true });
    const rpl = [];
    n = 0; guard = 0;
    while (n < 32 && guard++ < 600) {
      const x = 28 + rng() * 36, z = -78 + rng() * 50;
      if (blocked(x, z)) continue;
      if (keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
      if (rpl.some((p) => Math.hypot(p.x - x, p.z - z) < 2.2)) continue;
      rpl.push({ x, z, yaw: rng() * 2, scale: 0.7 + rng() * 0.7 });
      n++; pieces++;
    }
    batchCards(H, triGeometry(ROCK_PTS, ROCK_MATS), ROCK_MATS, rpl);
  }

  // ---- the warm yellow-green ground patches: flat print cards carrying the dry-hill tone --------------------------
  {
    const GP_PTS = P2.shape.radial(P2.rng(921), { rx: 2.8, ry: 2.0, lobes: 8, depth: 0.14, n: 70 });
    const GP_MATS = alphaMat(GP_PTS, drawGrassPatch);
    const pl = [];
    let n = 0, guard = 0;
    while (n < 13 && guard++ < 400) {
      const x = 29 + rng() * 34, z = -76 + rng() * 46;
      if (landBlocked(x, z)) continue;
      if (nearRoad(x, z, 2.8)) continue;
      if (keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
      pl.push({ x, z, y: 0.03, yaw: rng() * PI, scale: 0.62 + rng() * 0.55 });
      n++; pieces++;
    }
    batchCards(H, flatGeoUV(GP_PTS), [GP_MATS], pl);
  }

  // ---- fauna: ibex on the mesa slopes, the circling eagle, crows at the shelter -----------------------------------
  const fauna = makeFauna(H);
  fauna.add('ibex', 46, -55, { n: 2, radius: 6, speed: 0.32, seed: 93, grazeRatio: 0.5 });
  fauna.add('ibex', 54, -63, { n: 2, radius: 6, speed: 0.3, seed: 94, grazeRatio: 0.5 });
  fauna.add('crow', 47.5, -19.5, { n: 5, radius: 5, speed: 0.75, seed: 95, grazeRatio: 0.45 });
  fauna.finish();
  pieces += 9;
  const birds = makeBirds(H);
  birds.flock({ kind: 'eagle', n: 1, center: [48, -50], radius: 21, alt: [10, 14], speed: 2.6, seed: 33, formation: 'cloud', stretch: 1.5 });
  birds.finish();
  pieces++;

  function update(dt, t) {
    fauna.update(dt, t);
    birds.update(dt, t);
    for (const u of updaters) u(dt, t);
  }

  H.spots.pilgrimhills = [[46, 2, -46], [46, 0.5, -46]];

  return {
    update,
    reset() {},
    stats: { pieces, mesas: MESAS.length, pilgrims: 7 },
  };
}

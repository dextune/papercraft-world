import { legacyBoxReference } from '../../assets/buildings/legacy-home-reservation.js';
import { batchUnfoldedShadows } from '../../shared/rendering/folded-shadow-batch.js';
import { PORT_HOME_TYPES, portHomeMasses } from '../../assets/buildings/legacy-home-masses.js';
import { assignLegacyRoofs } from '../../assets/buildings/legacy-roof-profiles.js';
import { createCardFactory } from '../../shared/materials/card-cache.js';
import { createFoldedBox } from '../../assets/buildings/folded-box.js';
// zone_port.js — the port city, heart of the wide world: the stepped canal locks with their narrowboat descending
// and climbing forever, the gabled town with lit windows around the quays, the crowded harbour bay with moored
// ships and a little steamer crossing on a loop, fireworks bursting over the water in gold and red — and, built in
// the same module, the connective sea traffic: five little ships at anchor out on the open sea lanes between the
// zones. Idioms copied (and re-tinted for warm afternoon) from chapters/08_canal/{canal,boat,town}.js and
// chapters/03_fireworks/fireworks.js — prismShared/boxShared mechanics verbatim from canal.js.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard } from 'papercraft/lib/paperkit-3d.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---- the port palette: warm afternoon stone, brick and slate (the canal chapter's night set re-lit for day) ----
const CW = {
  stone: '#9a9484', stoneDark: '#6e685c', stoneDeep: '#524e44', coping: '#b0aa98',
  algae: '#4a6248', algaeDark: '#354a36', moss: '#6a7a52',
  water: '#3a6070', waterDeep: '#2a4a58', foam: '#eee8d6',
  timber: '#7a5a3c', timberDark: '#543e28', iron: '#3a3d42',
  lampGlow: '#ffd9a0', ink: '#2a2b30',
};

// ---- shared-print construction mechanics, verbatim from chapters/08_canal/canal.js -------------------------------
const cardM = createCardFactory();

function prismShared(footprint, opts) {
  const { h = 3, roof = 'flat', paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, holes = {}, rimLight, print = {}, cacheKey = 'p' } = opts;
  const [p0, p1] = footprint, ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), ca = Math.cos(-ang), sa = Math.sin(-ang);
  let fp = footprint.map(([x, z]) => [(x - p0[0]) * ca - (z - p0[1]) * sa, (x - p0[0]) * sa + (z - p0[1]) * ca]);
  const L0 = fp[1][0];
  fp = fp.map(([x, z]) => [x - L0 / 2, z]);
  if (fp.reduce((s2, [, z]) => s2 + z, 0) > 0) fp = fp.map(([x, z]) => [x, -z]);
  const n = fp.length, base = { paper, thickness, edgeWidth, back: 'kraft', ...(rimLight ? { rimLight } : {}), pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const pick = (v, i) => (Array.isArray(v) ? v[i % v.length] : v);
  const len = (i) => Math.hypot(fp[(i + 1) % n][0] - fp[i][0], fp[(i + 1) % n][1] - fp[i][1]);
  const head = (i) => Math.atan2(-(fp[(i + 1) % n][1] - fp[i][1]), fp[(i + 1) % n][0] - fp[i][0]);
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const g = new THREE.Group(), body = new THREE.Group(), joints = [];
  g.add(body);
  let per = 0; for (let i = 0; i < n; i++) per += len(i);
  let fold = n - 2; for (let i = 0, acc = 0; i < n - 1; i++) { acc += len(i); if (acc >= per / 2 - 1e-6) { fold = i; break; } }
  let cx = 0, cz = 0; for (const [x, z] of fp) { cx += x / n; cz += z / n; }
  let frame = body;
  for (let i = 0; i < n; i++) {
    const Li = len(i);
    const wallPts = P2.shape.rect(Li, h).map(([x, y]) => [x + Li / 2, y]);
    const wall = cardM(wallPts, `${cacheKey}:wall${i}`, { ...base, seed: seed + i * 7, paint: pick(paints.wall, i), holes: holes[i] || null,
      folds: (x0, y0, x1, y1) => (Math.abs(y0) < 1e-6 && Math.abs(y1) < 1e-6) || (Math.abs(x0 - x1) < 1e-6 && (Math.abs(x0) < 1e-6 || Math.abs(x0 - Li) < 1e-6)) });
    const holder = new THREE.Group();
    if (i === 0) holder.position.x = -Li / 2;
    holder.add(wall); frame.add(holder);
    if (i < n - 1) {
      const j = new THREE.Group(); j.position.x = Li; holder.add(j);
      joints.push([j, wrapA(head(i + 1) - head(i)), i === fold ? Math.PI : 0]); frame = j;
    }
  }
  let lid = null;
  if (roof === 'flat') {
    lid = new THREE.Group(); lid.position.set(0, h, thickness * 0.6);
    const pts = fp.map(([x, z]) => [x, -z]);
    lid.add(cardM(pts, `${cacheKey}:lid`, { ...base, seed: seed + 97, paint: pick(paints.roof, 0), folds: ['bottom'] }));
    const top = new THREE.Group(); top.rotation.x = Math.PI / 2; top.position.set(cx, -cz, thickness * 0.6);
    lid.add(top); g.userData.top = top;
    body.add(lid);
  }
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.userData.follow = (p) => {
    const e = sm(0.15, 0.75, p), e2 = sm(0.55, 0.95, p);
    for (const [j, d, f] of joints) { j.rotation.y = f + (d - f) * e; if (f) j.position.z = -thickness * 1.3 * (1 - e); }
    if (lid) lid.rotation.x = -(Math.PI / 2) * e2;
  };
  g.userData.follow(1);
  g.userData.footprint = fp;
  g.userData.centroid = [cx, cz];
  return g;
}
const boxShared = createFoldedBox(cardM, { exposeParts: true });

// -----------------------------------------------------------------------------------------------------------------
// paints (canal chapter idioms, re-lit for afternoon)
// -----------------------------------------------------------------------------------------------------------------
function paintWallWet(P) {   // the canal chamber wall: masonry courses, a dark wet waterline band, a scum tide line
  const { box } = P;
  P.gradient(CW.stone, CW.stoneDark, 0.05); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(CW.stoneDeep, 0.55); q.lineWidth = 1.1 * P.px;
    for (let y = box.y0 + 0.5; y < box.y1 - 0.2; y += 0.5) { q.beginPath(); q.moveTo(box.x0 - 1, y); q.lineTo(box.x1 + 1, y); q.stroke(); }
    for (let row = 0, y = box.y0; y < box.y1 - 0.3; y += 0.5, row++)
      for (let x = box.x0 + ((row % 2) ? 0.5 : 0.1); x < box.x1; x += 1.0) { q.beginPath(); q.moveTo(x, y); q.lineTo(x, Math.min(y + 0.5, box.y1)); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, 1.0 + 1); }, CW.algae, { lip: 0.15, shadow: 0.3, rim: 0, alpha: 0.5 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, 0.5 + 1); }, CW.algaeDark, { lip: 0.1, shadow: 0.25, rim: 0, alpha: 0.55 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba(CW.foam, 0.45); q.lineWidth = 1.4 * P.px; q.beginPath(); q.moveTo(box.x0 - 1, box.y0 + 0.8); q.lineTo(box.x1 + 1, box.y0 + 0.8); q.stroke();
  });
  P.marks('dab', { color: CW.moss, alpha: 0.35, size: 0.09, density: 0.9 });
  P.innerShade(CW.ink, { alpha: 0.26, blurPx: 7 });
}
function paintWater(P) {   // lock-chamber water: teal, warm glints stretched, cool ripple dashes
  const { box } = P;
  P.gradient('#38606e', CW.waterDeep, 0.15); P.felt(0.45);
  P.layer((q) => {
    for (let i = 0; i < 9; i++) {
      const x = box.x0 + box.w * (0.06 + 0.11 * i), y = box.y0 + box.h * (0.14 + 0.72 * ((i * 5) % 9) / 8);
      q.beginPath(); q.moveTo(x, y); q.lineTo(x + box.w * 0.055, y - box.h * 0.012); q.lineWidth = 2.2 * P.px; q.stroke();
    }
  }, P2.rgba('#ffe9b8', 0.4), { lip: 0, shadow: 0, rim: 0, alpha: 0.4 });
  P.marks('wave', { color: '#4a7284', alpha: 0.3, size: 0.07, density: 0.9 });
  P.marks('dab', { color: P2.rgba(CW.foam, 0.7), alpha: 0.14, size: 0.05, density: 0.6 });
  P.innerShade(CW.waterDeep, { alpha: 0.28, blurPx: 9 });
}
function paintGateLeaf(P) {   // the mitre gate leaf: green-black tarred timber, iron bands, a balance beam stripe
  const { box } = P;
  P.gradient('#4e3a26', '#33241a', 0.1); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#1e140c', 0.6); q.lineWidth = 1.1 * P.px;
    for (let y = box.y0 + box.h / 4; y < box.y1 - 0.05; y += box.h / 4) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  for (const fy of [0.2, 0.72]) P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.09); }, CW.iron, { lip: 0.4, shadow: 0.5, rim: 0 });
  P.marks('dab', { color: CW.algaeDark, alpha: 0.3, size: 0.06, density: 0.8, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.35 } });
  P.innerShade('#14100a', { alpha: 0.3, blurPx: 5 });
}
function paintBridgeStone(P) {   // the bridge parapet: pale stone, the arch ring painted on the face
  const { box } = P;
  P.gradient('#a8a090', '#7a7264', 0.1); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(CW.stoneDeep, 0.5); q.lineWidth = 1.0 * P.px;
    for (let x = box.x0 + 0.9; x < box.x1; x += 0.9) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
    q.beginPath(); q.moveTo(box.x0, box.y0 + box.h * 0.3); q.lineTo(box.x1, box.y0 + box.h * 0.3); q.stroke();
  });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.86, box.w + 2, box.h * 0.14 + 1); }, '#c0b8a4', { lip: 0.5, shadow: 0.4, rim: 0 });
  P.marks('dab', { color: CW.moss, alpha: 0.3, size: 0.06, density: 0.7 });
  P.innerShade(CW.ink, { alpha: 0.24, blurPx: 5 });
}
function paintBridgeDeck(P) {
  const { box } = P;
  P.gradient('#8f8878', '#6a6456', 0.3); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(CW.stoneDeep, 0.4); q.lineWidth = 1.0 * P.px;
    for (let x = box.x0 + 0.7; x < box.x1; x += 0.7) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
  });
  P.innerShade(CW.ink, { alpha: 0.2, blurPx: 5 });
}
// hull / deck / cabin, from boat.js
function paintHullBoat(P) {
  const { box } = P;
  P.gradient('#4a5a52', '#2e3d38', 0.1); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.3 + 1); }, '#20303a', { lip: 0.3, shadow: 0.5, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.78, box.w + 2, box.h * 0.12); }, '#c8b8a0', { lip: 0.5, shadow: 0.5, rim: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#1c2624', 0.5); q.lineWidth = 1.0 * P.px;
    for (let x = box.x0 + 0.75; x < box.x1; x += 0.75) { q.beginPath(); q.moveTo(x, box.y0 + box.h * 0.3); q.lineTo(x, box.y0 + box.h * 0.78); q.stroke(); }
  });
  P.marks('dab', { color: CW.moss, alpha: 0.25, size: 0.06, density: 0.6, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.3 } });
  P.innerShade('#16202a', { alpha: 0.28, blurPx: 6 });
}
function paintHullShip(P) {   // deep-sea hull: dark walnut with a cream sheer stripe and gunport dashes
  const { box } = P;
  P.gradient('#4e3a2c', '#2e2018', 0.1); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.34 + 1); }, '#1e2c34', { lip: 0.3, shadow: 0.5, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.74, box.w + 2, box.h * 0.13); }, '#d8c8a8', { lip: 0.5, shadow: 0.5, rim: 0 });
  P.draw((q) => {
    q.fillStyle = '#14100c';
    for (let x = box.x0 + box.w * 0.12; x < box.x1 - box.w * 0.06; x += box.w * 0.13) q.fillRect(x, box.y0 + box.h * 0.48, box.w * 0.05, box.h * 0.1);
  });
  P.marks('dab', { color: '#1a1410', alpha: 0.3, size: 0.06, density: 0.7 });
  P.innerShade('#14100c', { alpha: 0.3, blurPx: 6 });
}
function paintHullSmack(P) {   // the little sea-lane boats: ochre-brown fisher hulls
  const { box } = P;
  P.gradient('#6e4e30', '#46301e', 0.1); P.felt(0.5);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.36 + 1); }, '#22333c', { lip: 0.3, shadow: 0.5, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.76, box.w + 2, box.h * 0.12); }, '#c8b8a0', { lip: 0.5, shadow: 0.5, rim: 0 });
  P.innerShade('#181008', { alpha: 0.3, blurPx: 6 });
}
function paintDeckBoat(P) {
  const { box, pts } = P;
  P.gradient('#8a6b44', '#5f4a30', 0.25); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3e2f1e', 0.6); q.lineWidth = 1.0 * P.px;
    for (let x = box.x0 + 0.4; x < box.x1; x += 0.4) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
    q.lineWidth = 0.6 * P.px; q.strokeStyle = P2.rgba('#e8dcc2', 0.65);
    q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.stroke();
  });
  P.marks('dab', { color: '#3e2f1e', alpha: 0.2, size: 0.05, density: 0.7 });
  P.innerShade('#2a1f14', { alpha: 0.22, blurPx: 6 });
}
function paintSail(P) {   // cream canvas with seam lines and a tan patch — one print for every sail in the zone
  const { box } = P;
  P.gradient('#f2e8d0', '#d8c8a8', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#b09a72', 0.6); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + box.h / 5; y < box.y1 - 0.05; y += box.h / 5) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.3, box.w * 0.2, box.h * 0.16); }, '#c8a878', { lip: 0.2, shadow: 0.3, rim: 0, alpha: 0.7 });
  P.innerShade('#8a744e', { alpha: 0.24, blurPx: 6 });
}
function paintSailLateen(P) {   // the dhow's rust-red lateen
  const { box } = P;
  P.gradient('#c88a5a', '#96603a', 0.2); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#6e4426', 0.55); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + box.h / 4; y < box.y1 - 0.05; y += box.h / 4) { q.beginPath(); q.moveTo(box.x0, y); q.lineTo(box.x1, y); q.stroke(); }
  });
  P.innerShade('#5e3a20', { alpha: 0.26, blurPx: 6 });
}
// town paints, from town.js (day-lit brick)
const housePaint = (tone, litShare) => (P) => {
  const { box } = P;
  P.gradient(P2.mix('#7e5a48', tone, 0.35), P2.mix('#553c30', tone, 0.35), 0.08); P.felt(0.5);
  P.marks('brick', { color: '#3e2c22', alpha: 0.35, size: 0.055, width: 1.0, density: 1.1 });
  for (const fy of [0.36, 0.66]) P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.045); }, '#38281c', { lip: 0.3, shadow: 0.4, rim: 0 });
  P.draw((q) => {
    const cols = Math.max(2, Math.round(box.w / 1.3));
    for (const [fy, hh] of [[0.12, 0.17], [0.44, 0.17], [0.74, 0.15]]) {
      for (let i = 0; i < cols; i++) {
        const x = box.x0 + box.w * (0.12 + 0.76 * (i + 0.5) / cols), y = box.y0 + box.h * fy, w = box.w * 0.11, h2 = box.h * hh;
        q.fillStyle = '#2a1e14'; q.fillRect(x - w / 2 - 0.03, y - 0.03, w + 0.06, h2 + 0.06);
      }
    }
  });
  const cols = Math.max(2, Math.round(box.w / 1.3));
  const dark = (q) => {
    for (const [fy, hh] of [[0.12, 0.17], [0.44, 0.17], [0.74, 0.15]]) for (let i = 0; i < cols; i++) {
      if (((i * 7 + Math.round(fy * 10)) % 10) / 10 < litShare) continue;
      const x = box.x0 + box.w * (0.12 + 0.76 * (i + 0.5) / cols), y = box.y0 + box.h * fy, w = box.w * 0.11, h2 = box.h * hh;
      q.fillRect(x - w / 2, y, w, h2);
    }
  };
  const lit = (q) => {
    for (const [fy, hh] of [[0.12, 0.17], [0.44, 0.17], [0.74, 0.15]]) for (let i = 0; i < cols; i++) {
      if (((i * 7 + Math.round(fy * 10)) % 10) / 10 >= litShare) continue;
      const x = box.x0 + box.w * (0.12 + 0.76 * (i + 0.5) / cols), y = box.y0 + box.h * fy, w = box.w * 0.11, h2 = box.h * hh;
      q.fillRect(x - w / 2, y, w, h2);
    }
  };
  P.layer(dark, '#26323e', { lip: 0.3, shadow: 0.4 });
  P.layer(lit, '#ffd9a0', { lip: 0.3, shadow: 0.4 });
  P.glow(lit);
  P.marks('dab', { color: '#2a1e16', alpha: 0.22, size: 0.06, density: 0.6 });
  P.innerShade('#241a12', { alpha: 0.26, blurPx: 6 });
};
// Story layout, entrance and shutters are authored independently of roof/colour.
function portResidencePaint(kind,floors,tone) { return P=>{
  const {box}=P, x=box.x0,y=box.y0,w=box.w,h=box.h;
  const plaster=kind==='cottage'||kind==='terrace';
  P.gradient(plaster?'#cbb999':P2.mix('#a07859',tone,.5),plaster?'#93816a':'#654636',.12);
  P.felt(.5);
  P.marks(plaster?'dab':'brick',{color:'#554032',alpha:.24,size:.06,width:1,density:.9});
  const door=(q)=>q.fillRect(x+w*(kind==='merchant'?.42:.09),y+h*.04,w*.20,h/floors*.70);
  const windows=(q)=>{
    for(let f=0;f<floors;f++){
      const bottom=y+h*(f+.24)/floors;
      const cols=kind==='merchant'?2:kind==='terrace'?3:2;
      for(let i=0;i<cols;i++){
        if(f===0&&((kind==='merchant'&&i===0)||(kind!=='merchant'&&i===0)))continue;
        const cx=x+w*(i+.5)/cols,ww=w*(kind==='shop'&&f===0?.34:.16);
        q.fillRect(cx-ww/2,bottom,ww,h/floors*.38);
      }
    }
  };
  P.layer(door,'#50382a',{lip:.3,shadow:.4});
  P.layer(windows,'#e5c798',{lip:.3,shadow:.4});
  P.glow(windows);
  P.draw(q=>{
    q.fillStyle='#594737';
    for(let f=1;f<floors;f++)q.fillRect(x,y+h*f/floors,w,h*.026);
    if(kind==='terrace'||kind==='cottage'){
      q.fillRect(x+w*.02,y,w*.055,h);q.fillRect(x+w*.925,y,w*.055,h);
    }
    if(kind==='shop')q.fillRect(x+w*.05,y+h*.84/floors,w*.9,h*.045);
  });
  P.innerShade('#302418',{alpha:.24,blurPx:5});
};}
function paintGable(P) {
  const { box } = P;
  P.gradient('#6a4c3e', '#46322a', 0.1); P.felt(0.5);
  P.marks('brick', { color: '#34241c', alpha: 0.35, size: 0.06, width: 1.0, density: 1.0 });
  P.layer((q) => { q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.72, box.w * 0.09, 0, 7); q.fill(); }, '#26323e', { lip: 0.4, shadow: 0.4 });
  P.innerShade('#241a12', { alpha: 0.26, blurPx: 5 });
}
function paintRoof(P) {
  const { box } = P;
  P.gradient('#4a5258', '#323a40', 0.25); P.felt(0.5);
  P.marks('scallop', { color: '#262e34', alpha: 0.45, size: 0.07, width: 1.0, density: 1.2 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.1); }, '#c8b8a0', { lip: 0.4, shadow: 0.3, rim: 0, alpha: 0.5 });
  P.innerShade('#1a2024', { alpha: 0.26, blurPx: 5 });
}
// Material grammar follows the authored structure; these are not extra archetypes.
const portRoofPrints = {
  'quay-cottage': paintRoof,
  'merchant-tower': residenceRoofPrint('#697d79','#405b57','#293f3d','hatch'),
  'artisan-house': residenceRoofPrint('#a76a48','#694333','#542f23','scallop'),
  'canal-terrace': residenceRoofPrint('#8a8880','#5a5e5b','#424946','brick'),
  'stepped-annex': residenceRoofPrint('#95664f','#5f4035','#442e27','scallop'),
  'paired-wharf': residenceRoofPrint('#647a83','#3b525d','#293f48','hatch'),
};
function residenceRoofPrint(top,bottom,seam,pattern){
  return P=>{
    const {box}=P;
    P.gradient(top,bottom,.25);P.felt(.5);
    P.marks(pattern,{color:seam,alpha:.46,size:.07,width:1,density:1.1});
    P.layer(q=>q.fillRect(box.x0-1,box.y0-1,box.w+2,box.h*.10),
      '#c8b8a0',{lip:.4,shadow:.3,rim:0,alpha:.45});
    P.innerShade(seam,{alpha:.26,blurPx:5});
  };
}
function paintCottage(P) {
  const { box } = P;
  P.gradient('#93816a', '#6a5c4a', 0.08); P.felt(0.5);
  P.marks('brick', { color: '#4e4436', alpha: 0.3, size: 0.07, width: 1.0, density: 0.9 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.12, box.y0 + box.h * 0.18, box.w * 0.24, box.h * 0.5); }, '#342818', { lip: 0.4, shadow: 0.5 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.52, box.y0 + box.h * 0.3, box.w * 0.32, box.h * 0.4); }, '#2a1e14', { lip: 0.4, shadow: 0.5 });
  P.draw((q) => {
    q.fillStyle = '#ffd9a0'; q.fillRect(box.x0 + box.w * 0.55, box.y0 + box.h * 0.33, box.w * 0.26, box.h * 0.34);
    q.strokeStyle = '#2a1e14'; q.lineWidth = 1.4 * P.px;
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.68, box.y0 + box.h * 0.33); q.lineTo(box.x0 + box.w * 0.68, box.y0 + box.h * 0.67); q.stroke();
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.55, box.y0 + box.h * 0.5); q.lineTo(box.x0 + box.w * 0.81, box.y0 + box.h * 0.5); q.stroke();
  });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.55, box.y0 + box.h * 0.33, box.w * 0.26, box.h * 0.34); });
  P.marks('dab', { color: CW.moss, alpha: 0.3, size: 0.06, density: 0.6 });
  P.innerShade('#2a2014', { alpha: 0.26, blurPx: 5 });
}
function paintThatchSlate(P) {
  const { box } = P;
  P.gradient('#5e5442', '#3e362a', 0.25); P.felt(0.6);
  P.marks('hatch', { color: '#2e281c', alpha: 0.45, size: 0.09, angle: 0.5, width: 1.1, density: 1.1 });
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.12); }, '#c8b8a0', { lip: 0.4, shadow: 0.3, rim: 0, alpha: 0.4 });
  P.innerShade('#221c12', { alpha: 0.26, blurPx: 5 });
}
function paintLampPost(P) {
  const { box } = P;
  P.gradient('#3d4046', '#26282e', 0.15); P.felt(0.45);
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.72, box.w * 0.64, box.h * 0.2); }, '#1e2026', { lip: 0.5, shadow: 0.5, rim: 0.2 });
  P.draw((q) => {
    q.fillStyle = '#ffd9a0';
    q.fillRect(box.x0 + box.w * 0.28, box.y0 + box.h * 0.75, box.w * 0.44, box.h * 0.14);
    q.strokeStyle = '#1e2026'; q.lineWidth = 1.4 * P.px;
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.75); q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.89); q.stroke();
  });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.28, box.y0 + box.h * 0.75, box.w * 0.44, box.h * 0.14); });
  P.layer((q) => { q.beginPath(); q.moveTo(box.x0 + box.w * 0.1, box.y0 + box.h * 0.72); q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.62); q.lineTo(box.x0 + box.w * 0.9, box.y0 + box.h * 0.72); q.closePath(); q.fill(); }, '#1e2026', { lip: 0.4, shadow: 0.4, rim: 0 });
  P.innerShade('#101218', { alpha: 0.28, blurPx: 4 });
}
function paintCrate(P) {
  const { box } = P;
  P.gradient('#8a6a46', '#61482e', 0.15); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#46341e', 0.7); q.lineWidth = 1.4 * P.px;
    q.strokeRect(box.x0 + 0.04, box.y0 + 0.04, box.w - 0.08, box.h - 0.08);
    q.beginPath(); q.moveTo(box.x0 + 0.04, box.y0 + 0.04); q.lineTo(box.x1 - 0.04, box.y1 - 0.04); q.stroke();
    q.beginPath(); q.moveTo(box.x1 - 0.04, box.y0 + 0.04); q.lineTo(box.x0 + 0.04, box.y1 - 0.04); q.stroke();
  });
  P.innerShade('#2a1c10', { alpha: 0.26, blurPx: 4 });
}
function paintBarrel(P) {
  const { box } = P;
  P.gradient('#7a583a', '#4e3822', 0.15); P.felt(0.5);
  for (const fy of [0.22, 0.72]) P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.08); }, '#3a3d42', { lip: 0.4, shadow: 0.5, rim: 0 });
  P.draw((q) => {
    q.strokeStyle = P2.rgba('#3a2a18', 0.55); q.lineWidth = 1.0 * P.px;
    for (let x = box.x0 + box.w * 0.2; x < box.x1; x += box.w * 0.2) { q.beginPath(); q.moveTo(x, box.y0); q.lineTo(x, box.y1); q.stroke(); }
  });
  P.innerShade('#241a0c', { alpha: 0.28, blurPx: 4 });
}
function paintCanopy(stripes) {
  return (P) => {
    const { box } = P;
    P.gradient(stripes[0], P2.shade(stripes[0], -0.15), 0.2); P.felt(0.5);
    P.draw((q) => {
      q.fillStyle = P2.rgba(stripes[1], 0.85);
      for (let x = box.x0; x < box.x1; x += box.w / 4) q.fillRect(x, box.y0 - 1, box.w / 8, box.h + 2);
    });
    P.innerShade('#3a2c1c', { alpha: 0.2, blurPx: 5 });
  };
}
function paintTowerStone(P) {   // the church tower: pale ashlar, one tall arched belfry light, a clock roundel
  const { box } = P;
  P.gradient('#b0a894', '#847c6a', 0.08); P.felt(0.5);
  P.draw((q) => {
    q.strokeStyle = P2.rgba(CW.stoneDeep, 0.45); q.lineWidth = 1.0 * P.px;
    for (let y = box.y0 + 0.6; y < box.y1 - 0.2; y += 0.6) { q.beginPath(); q.moveTo(box.x0 - 1, y); q.lineTo(box.x1 + 1, y); q.stroke(); }
  });
  P.layer((q) => {   // the belfry arch, warm-lit
    q.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.62, box.w * 0.4, box.h * 0.26);
  }, '#ffd9a0', { lip: 0.5, shadow: 0.5 });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.62, box.w * 0.4, box.h * 0.26); });
  P.draw((q) => {   // the clock
    q.fillStyle = '#efe6cc'; q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.45, box.w * 0.16, 0, 7); q.fill();
    q.strokeStyle = '#2a2b30'; q.lineWidth = 1.4 * P.px; q.stroke();
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.45); q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.35); q.stroke();
    q.beginPath(); q.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.45); q.lineTo(box.x0 + box.w * 0.58, box.y0 + box.h * 0.47); q.stroke();
  });
  P.innerShade(CW.ink, { alpha: 0.24, blurPx: 6 });
}
function paintSpireDark(P) {
  const { box } = P;
  P.gradient('#3e4a50', '#262e34', 0.3); P.felt(0.5);
  P.innerShade('#141a1e', { alpha: 0.3, blurPx: 5 });
}
function paintCrane(P) {   // timber dock crane: dark post and jib silhouette with iron bands
  const { box } = P;
  P.gradient('#5e4630', '#3e2e1e', 0.2); P.felt(0.5);
  for (const fy of [0.3, 0.7]) P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.07); }, CW.iron, { lip: 0.4, shadow: 0.4, rim: 0 });
  P.marks('hatch', { color: '#2a1e12', alpha: 0.3, size: 0.08, angle: 0.5, width: 1.0, density: 0.8 });
  P.innerShade('#1e140a', { alpha: 0.28, blurPx: 5 });
}
function paintWake(P) {   // the small wake ribbon: pale foam streaks on glassy water
  const { box } = P;
  P.gradient(P2.rgba('#4a707e', 0.85), P2.rgba('#33525e', 0.85), 0.2); P.felt(0.4);
  P.marks('wave', { color: P2.rgba(CW.foam, 0.8), alpha: 0.4, size: 0.06, density: 1.2 });
  P.marks('dab', { color: P2.rgba(CW.foam, 0.9), alpha: 0.3, size: 0.05, density: 0.9 });
}
function paintFleck(P) {   // a firework glow reflection fleck on the harbour water
  const { box } = P;
  P.gradient(P2.rgba('#ffd27a', 0.9), P2.rgba('#e8a03c', 0.55), 0.3); P.felt(0.3);
  P.glow((q) => { q.fillStyle = 'rgba(255,220,150,0.95)'; q.fillRect(box.x0, box.y0, box.w, box.h); });
}
function paintChimney(P) {
  const { box } = P;
  P.gradient('#3a3d42', '#24262c', 0.2); P.felt(0.4);
  P.layer((q) => { q.fillRect(box.x0 - 1, box.y0 + box.h * 0.72, box.w + 2, box.h * 0.14); }, '#b8884a', { lip: 0.4, shadow: 0.4, rim: 0 });
  P.innerShade('#14161c', { alpha: 0.3, blurPx: 4 });
}
function paintBoatman(P) {
  const { box } = P;
  P.gradient('#3a4452', '#232c38', 0.15); P.felt(0.5);
  P.layer((q) => { q.beginPath(); q.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.82, box.w * 0.2, 0, 7); q.fill(); }, '#d8b894', { lip: 0.4, shadow: 0.4 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.2, box.y0 + box.h * 0.88, box.w * 0.6, box.h * 0.12 + 1); }, '#4e3424', { lip: 0.3, shadow: 0.4, rim: 0 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.42, box.w * 0.4, box.h * 0.1); }, '#8a3e30', { lip: 0.2, shadow: 0.3, rim: 0 });
  P.innerShade('#141c26', { alpha: 0.3, blurPx: 5 });
}

// -----------------------------------------------------------------------------------------------------------------
// small builders
// -----------------------------------------------------------------------------------------------------------------
/** flatCard: a printed card lying horizontal on the water/ground at height y (water planes, decks, wake ribbons). */
function flatCard(pts, paint, x, y, z, yaw = 0, opts = {}) {
  const m = makeCard(pts, { paint, paper: opts.paper, seed: opts.seed ?? 1, thickness: 0.05, edgeWidth: 0.05, pxPerUnit: opts.pxPerUnit ?? 26, effects: 1, ...(opts.materials ? { materials: opts.materials } : {}) });
  const g = new THREE.Group();
  m.rotation.x = -Math.PI / 2;
  g.add(m);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  opts.scene.add(g);
  return g;
}
/** makeShip: a sailing hull (prismShared) + triangle sail cards on a mast line, inside a rocker group. rig:
 *  'square' (two cream triangles), 'lateen' (one big rust triangle), 'steam' (no sails: a chimney). */
function makeShip(H, { len = 10, wid = 2.4, hullH = 1.2, mastH = 4.5, rig = 'square', cacheKey = 'ship', seed = 1, hullPaint = paintHullShip }) {
  const out = new THREE.Group(), rocker = new THREE.Group();
  out.add(rocker);
  const c = len / 2 - len * 0.09;
  const fp = [[-c, 0], [c, 0], [len / 2 + len * 0.08, -wid / 2], [c, -wid], [-c, -wid]];
  const hull = prismShared(fp, {
    h: hullH, roof: 'flat', paper: H.paper, seed, thickness: 0.08, edgeWidth: 0.06,
    paints: { wall: hullPaint, roof: paintDeckBoat },
    print: { ...H.cardOpts(0, 0), pxPerUnit: 30 }, cacheKey,
  });
  rocker.add(hull);
  const [cx, cz] = hull.userData.centroid;
  const opts0 = { paper: H.paper, seed: seed + 40, thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 26, effects: 1 };
  if (rig !== 'steam') {
    const paint = rig === 'lateen' ? paintSailLateen : paintSail;
    const sailPts = rig === 'lateen'
      ? [[0, 0], [len * 0.52, mastH * 0.16], [len * 0.06, mastH]]
      : [[0, 0], [len * 0.24, mastH * 0.1], [len * 0.04, mastH * 0.94]];
    const SAIL_M = cardM(sailPts, `${cacheKey}:sail`, { ...opts0, paint });
    const masts = rig === 'lateen' ? [cx] : [cx - len * 0.18, cx + len * 0.16];
    masts.forEach((mx, mi) => {
      const mastG = new THREE.Group();
      mastG.position.set(mx + (mi ? len * 0.02 : 0), hullH * 0.9, cz - 0.01);
      const sail = makeCard(sailPts, { ...opts0, materials: SAIL_M.material });
      sail.position.x = -len * 0.06;
      mastG.add(sail);
      // mast spar: a thin dark card in front of the sail head
      rocker.add(mastG);
    });
  } else {
    const chimPts = [[-0.22, 0], [0.22, 0], [0.28, 1.6], [-0.28, 1.6]];
    const chim = makeCard(chimPts, { ...opts0, paint: paintChimney });
    chim.position.set(cx - len * 0.05, hullH * 0.95, cz);
    rocker.add(chim);
  }
  return { out, rocker, hullH, len, wid, cx, cz };
}
/** wake ribbon trailing behind a hull, added to the rocker so it rides with the ship. */
function addWake(rocker, cx, cz, len, wid, materials) {
  const pts = [[-3, -1], [-3, 1], [0, 0.4], [0, -0.4]];   // fixed wedge print scaled per-axis to the hull (print and cut share the one shape)
  const m = makeCard(pts, { materials, thickness: 0.04, edgeWidth: 0.04 });
  m.rotation.x = -Math.PI / 2;
  const g = new THREE.Group();
  g.add(m);
  g.scale.set(len * 0.19, 1, wid / 1.6);
  g.position.set(cx - len * 0.48, 0.04, cz);
  rocker.add(g);
  return g;
}

// =================================================================================================================
export function buildPortZone(H, zone, folk, ctx) {
  const rng = P2.rng(8800);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  const scene = H.scene;
  const PI = Math.PI;

  // the canal line: the printed cut runs x 42..48, z -30..+8; the bay water is blob(48,14) r 17x10
  const CX = 45.2;          // canal centreline x
  const CHW = 2.3;          // half width of the canal water

  // ---- the canal locks --------------------------------------------------------------------------------------------
  // levels: upper reach (z -28..-20) 1.0 — chamber A (z -20..-14) — pound (z -14..-10) 0.55 — chamber B
  // (z -10..-4) — lower reach (z -4..+6) 0.1, falling into the bay. Chamber levels breathe on an 18 s cycle.
  const lvA = (t) => 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2 * PI / 18));
  const lvB = (t) => 0.1 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2 * PI / 18 + PI * 0.9));
  function poundLevel(z, t) {
    if (z <= -20) return 1.0;
    if (z <= -14) return lvA(t);
    if (z <= -10) return 0.55;
    if (z <= -4) return lvB(t);
    return 0.1;
  }

  // chamber walls: long masonry cards along both banks (one shared print stamped on every card)
  const WALL_PTS = P2.shape.rect(34, 1.9);
  const WALL_MATS = H.printed(WALL_PTS, paintWallWet, { res: 0.7 });
  for (const side of [-1, 1]) {
    const wx = CX + side * (CHW + 0.12);
    H.popup(WALL_PTS, paintWallWet, { x: wx, z: -13, yaw: -side * PI / 2, height: 1.9, materials: WALL_MATS, level: true, sway: 0 });
  }

  // chamber water planes (they visibly rise and fall), plus the three static pounds. Note: a -PI/2 x-rotation maps
  // local +y to world -z, so the rectangles are drawn toward -y from their north end.
  const wplanes = [];
  const mkWater = (z0, z1, kind) => {
    const w = CHW * 2 - 0.15, len = z1 - z0;
    const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, -len], [-w / 2, -len]];
    const g = flatCard(pts, paintWater, CX, 0.1, z0, 0, { paper: H.paper, seed: seed(), scene });
    wplanes.push({ g, z0, z1, kind });
    return g;
  };
  mkWater(-20, -14, 'A'); mkWater(-10, -4, 'B');
  mkWater(-28, -20, 1.0); mkWater(-14, -10, 0.55); mkWater(-4, 6.5, 0.1);

  // ---- sun glints on the canal water: small gold dashes drifting with the pounds, twinkling -------------------
  const GLINT_N = 26;
  const glintGeo = new THREE.PlaneGeometry(0.55, 0.09);
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffedc0', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const glints = new THREE.InstancedMesh(glintGeo, glintMat, GLINT_N);
  glints.frustumCulled = false;
  const glintData = [];
  {
    const grng = P2.rng(2407);
    for (let i = 0; i < GLINT_N; i++) {
      glintData.push({
        x: CX + (grng() - 0.5) * (CHW * 1.5), z: -27 + grng() * 33,
        spd: 0.22 + grng() * 0.3, ph: grng() * Math.PI * 2, tw: 1.6 + grng() * 2.2,
      });
    }
  }
  scene.add(glints);

  // the gates: four pairs of swinging leaves, hinged at the walls; they open as the boat nears
  const GATE_ZS = [-20, -14, -10, -4];
  const LEAF_PTS = [[0, 0], [CHW + 0.25, 0], [CHW + 0.25, 0.95], [0, 0.95]];
  const LEAF_MATS = H.printed(LEAF_PTS, paintGateLeaf, { res: 0.8 });
  const gates = [];
  for (const gz of GATE_ZS) {
    for (const side of [-1, 1]) {
      const pts = side < 0 ? LEAF_PTS : LEAF_PTS.map(([x, y]) => [-x, y]);
      const hh = H.popup(pts, paintGateLeaf, { x: CX + side * (CHW - 0.05), z: gz, yaw: 0, height: 0.95, materials: LEAF_MATS, level: true });
      gates.push({ hh, gz, side });
    }
  }

  // two stone bridges over the canal: one above the flight's head, one low over the harbour mouth with an arched
  // opening cut through its faces — the narrowboat passes beneath it as it runs in and out of the bay.
  const BRIDGE_DECK = 1.5;
  const ARCH = [[-1.8, 0], [1.8, 0], [1.8, 1.1], [0, 1.7], [-1.8, 1.1]].reverse();
  const BRIDGE_MATS = H.printed(P2.shape.rect(7.6, 1.95), paintBridgeStone, { res: 0.7, holes: [ARCH] });
  for (const bz of [-27.6, 2.2]) {
    for (const dz of [-0.55, 0.55]) {
      H.popup(P2.shape.rect(7.6, 1.95), paintBridgeStone, { x: CX, z: bz + dz, yaw: 0, height: 1.95, level: true, res: 0.7, materials: BRIDGE_MATS, holes: [ARCH] });
    }
    // the deck itself, lying flat between the parapets
    flatCard([[-3.8, 0], [3.8, 0], [3.8, -1.1], [-3.8, -1.1]], paintBridgeDeck, CX, BRIDGE_DECK, bz + 0.55, 0, { paper: H.paper, seed: seed(), scene });
  }

  // lock-keeper cottages at the flight, one per side
  for (const [kx, kz, kyaw] of [[CX - 5.4, -17.5, PI / 2 - 0.08], [CX + 5.2, -7.5, -PI / 2 + 0.1]]) {
    const cottage = boxShared({
      w: 2.7, d: 2.2, wallH: 1.8, roofH: 1.0, paper: H.paper, seed: seed(),
      paints: { front: paintCottage, gable: paintCottage, roof: paintThatchSlate },
      print: { ...H.cardOpts(kx, kz), pxPerUnit: 34 }, cacheKey: 'cottage',
    });
    H.popup(null, null, { node: cottage, x: kx, z: kz, yaw: kyaw, height: 2.8, level: true });
    H.glowing(cottage);
  }

  // the narrowboat: descending and climbing the flight forever (triangle wave z -25.5..+0.5, 42 s loop)
  const boatShip = makeShip(H, { len: 5.2, wid: 1.25, hullH: 0.6, rig: 'steam', cacheKey: 'narrowboat', seed: 8100, hullPaint: paintHullBoat });
  // a little red cabin amidships + the boatman at the stern
  {
    const cabin = boxShared({
      w: 1.9, d: 0.85, wallH: 0.55, roofH: 0.3, overhang: 0.06, paper: H.paper, seed: seed(),
      paints: { front: paintCottage, gable: paintCottage, roof: paintThatchSlate },
      print: { ...H.cardOpts(CX, -10), pxPerUnit: 30 }, cacheKey: 'nbcabin',
    });
    cabin.position.set(boatShip.cx - 0.5, boatShip.hullH + 0.02, boatShip.cz + 0.45);
    boatShip.rocker.add(cabin);
    const BM_PTS = [[-0.16, 0], [0.16, 0], [0.13, 0.5], [0.2, 0.68], [0.1, 0.92], [-0.1, 0.92], [-0.2, 0.68], [-0.13, 0.5]];
    const bm = crossCard(BM_PTS, { paint: paintBoatman, paper: H.paper, seed: seed(), thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 30, effects: 1, angle: 70 });
    bm.position.set(boatShip.cx + 1.9, boatShip.hullH + 0.02, boatShip.cz + 0.5);
    boatShip.rocker.add(bm);
  }
  const boatH = H.popup(null, null, { node: boatShip.out, x: CX, z: -13, yaw: PI / 2, height: 1.4, level: true });
  H.glowing(boatShip.out);

  // ---- the town ---------------------------------------------------------------------------------------------------
  // gabled houses clustering the quays: three print classes stamped over sixteen placements
  const houseClasses = [
    { ck: 'hA', w: 3.4, d: 2.8, wallH: 2.6, roofH: 1.3, lit: 0.55, tone: '#7a5040' },
    { ck: 'hB', w: 3.9, d: 3.1, wallH: 3.0, roofH: 1.5, lit: 0.4, tone: '#6a5a46' },
    { ck: 'hC', w: 2.9, d: 2.4, wallH: 2.2, roofH: 1.1, lit: 0.65, tone: '#7c4438' },
  ];
  // Individual mass and storey layouts; materials are cached by class/recipe/part.
  const houseNodes = houseClasses.map(hc => kind => {
    const group = new THREE.Group(), parts = portHomeMasses(kind,hc), houseSeed=seed();
    const print={...H.cardOpts(52,-6),pxPerUnit:26};
    parts.forEach((p,i)=>{
      const child=boxShared({
        ...p, roofProfile:p.profile, paper:H.paper, seed:houseSeed+i*101,
        paints:{front:portResidencePaint(p.facade,p.floors,hc.tone),gable:paintGable,roof:portRoofPrints[kind]},
        print,cacheKey:hc.ck+':'+kind+':'+i,
      });
      child.position.set(p.x,0,-p.z);group.add(child);
    });
    const foldingParts=group.children.slice();
    group.userData.follow=p=>{for(const child of foldingParts)child.userData.follow(p);};
    group.userData.follow(1);
    return group;
  });
  // [x, z, yaw, class] — east cluster around the church, north row behind the quay, west bank row
  const HOUSE_SPOTS = [
    [57, -16, 0.1, 0], [61.5, -15, -0.06, 1], [65.5, -14.5, 0.08, 2], [69.5, -13.5, -0.1, 0],
    [58.5, -19.5, 0.05, 2], [63, -19, -0.04, 0], [68, -18.5, 0.1, 1], [73, -15, -0.15, 2],
    [55, -23, 0.2, 1], [60, -24, 0, 2], [66, -23, -0.08, 0], [71, -21, 0.12, 1],
    [37.5, -12, PI - 0.1, 1], [36, -17, PI + 0.12, 2], [37.8, -22, PI - 0.05, 0], [34.5, -8, PI + 0.06, 2],
  ];
  const roofTypes = assignLegacyRoofs(HOUSE_SPOTS,Object.keys(PORT_HOME_TYPES));
  HOUSE_SPOTS.forEach(([hx, hz, hyaw, k], i) => {
    const node = houseNodes[k](roofTypes[i]);
    node.name = 'legacy-port-home:'+roofTypes[i];
    node.userData.homeAnchor=[hx,hz];
    const homeH = H.popup(null, null, { node, x: hx, z: hz, yaw: hyaw, height: 4.2, level: true });
    homeH.legacyReference=()=>legacyBoxReference(houseClasses[k]);
    H.glowing(node);
    batchUnfoldedShadows(H,node,homeH);
  });

  // warehouses along the waterfront north edge of the bay, gable ends to the water
  for (const [wx, wz, ww, ck] of [[39.5, 0.2, 4.4, 'whA'], [47.5, 0.0, 4.8, 'whB'], [55.5, 0.3, 4.2, 'whA'], [62.5, 0.5, 4.6, 'whB']]) {
    const wh = boxShared({
      w: ww, d: 3.4, wallH: 2.2, roofH: 0.85, paper: H.paper, seed: seed(),
      paints: { front: housePaint('#6e4434', 0.5), gable: paintGable, roof: paintRoof },
      print: { ...H.cardOpts(wx, wz), pxPerUnit: 26 }, cacheKey: ck,
    });
    H.popup(null, null, { node: wh, x: wx, z: wz, yaw: PI + (rng() - 0.5) * 0.1, height: 3.1, level: true });
    H.glowing(wh);
  }

  // the church: a tall tower prism with a lit belfry and a slate spire cross — the landmark over the rooftops
  {
    const foot = [[-1.4, 0], [1.4, 0], [1.4, -2.6], [-1.4, -2.6]];
    const tower = prismShared(foot, {
      h: 6.2, roof: 'flat', paper: H.paper, seed: seed(), thickness: 0.09, edgeWidth: 0.07,
      paints: { wall: paintTowerStone, roof: paintSpireDark },
      print: { ...H.cardOpts(60, -13), pxPerUnit: 30 }, cacheKey: 'tower',
    });
    const g = new THREE.Group(); g.add(tower);
    const SPIRE_PTS = [[-1.5, 0], [1.5, 0], [0, 2.6]];
    const spire = crossCard(SPIRE_PTS, { paint: paintSpireDark, paper: H.paper, seed: seed(), thickness: 0.07, edgeWidth: 0.05, pxPerUnit: 26, effects: 1, angle: 90 });
    spire.position.set(0, 6.25, -1.3);
    g.add(spire);
    H.popup(null, null, { node: g, x: 60, z: -13, yaw: 0.05, height: 8.9, level: true });
    H.glowing(g);
  }

  // gas lamps along the quay and the canal banks (cross cards + lamp pools)
  const LAMP_PTS = [
    [-0.05, 0], [0.05, 0], [0.05, 1.55], [0.16, 1.6], [0.16, 1.95], [0.1, 2.14], [0, 2.24],
    [-0.1, 2.14], [-0.16, 1.95], [-0.16, 1.6], [-0.05, 1.55],
  ];
  const LAMP_MATS = H.printed(LAMP_PTS, paintLampPost, { res: 0.8, cross: true });
  for (const [lx, lz] of [[38.5, 3.1], [50.5, 3.5], [57.5, 3.3], [64, 2.8], [CX - 3.4, -10], [CX + 3.4, -18], [CX - 3.4, -25], [36.5, 2.2]]) {
    const node = crossCard(LAMP_PTS, { materials: LAMP_MATS, angle: 90 });
    H.popup(null, null, { node, x: lx, z: lz, height: 2.24, sway: 0.1 });
    H.glowing(node);
    H.lamp(lx, 2.0, lz, 1, 8);
  }

  // the market: three striped canopy stalls near the waterfront
  for (const [mx, mz, myaw, stripes] of [
    [50.5, 1.1, 0.2, ['#c85040', '#f2e8d0']], [53.4, 1.5, -0.15, ['#3f6a8a', '#f2e8d0']], [51.8, -0.6, 0.1, ['#c89838', '#f2e8d0']],
  ]) {
    const g = new THREE.Group();
    const can = makeCard([[-1.1, 0], [1.1, 0], [1.25, 0.5], [-1.25, 0.5]], { paint: paintCanopy(stripes), paper: H.paper, seed: seed(), thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 30, effects: 1 });
    can.rotation.x = -0.5;
    can.position.y = 1.15;
    g.add(can);
    const table = makeCard([[-1.0, 0], [1.0, 0], [1.0, 0.75], [-1.0, 0.75]], { paint: paintCrate, paper: H.paper, seed: seed(), thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 26, effects: 1 });
    g.add(table);
    H.popup(null, null, { node: g, x: mx, z: mz, yaw: myaw, height: 1.7, level: true });
  }

  // two dock cranes on the quay + cargo: crate stacks and barrels
  for (const [crx, crz, cryaw] of [[38.2, 1.6, 0.5], [59.5, 1.8, -0.6]]) {
    const g = new THREE.Group();
    const post = makeCard(P2.shape.rect(0.45, 3.4), { paint: paintCrane, paper: H.paper, seed: seed(), thickness: 0.07, edgeWidth: 0.05, pxPerUnit: 28, effects: 1 });
    g.add(post);
    const jib = makeCard([[-0.2, 0], [3.2, 1.3], [3.1, 1.6], [-0.2, 0.45]], { paint: paintCrane, paper: H.paper, seed: seed() + 3, thickness: 0.07, edgeWidth: 0.05, pxPerUnit: 28, effects: 1 });
    jib.position.y = 2.4;
    g.add(jib);
    H.popup(null, null, { node: g, x: crx, z: crz, yaw: cryaw, height: 3.9, level: true });
  }
  for (const [x, z, s, cw] of [[50.5, 3.1, 1.1, 0.2], [51.4, 3.4, 0.9, -0.3], [50.9, 2.5, 0.95, 0.5], [57, 3.2, 1.0, -0.1], [61.5, 2.7, 0.9, 0.4], [55.2, 2.2, 1.05, 0.15]]) {
    const crate = boxShared({
      w: 0.72 * s, d: 0.66 * s, wallH: 0.52 * s, roofH: 0.05, overhang: 0.02, paper: H.paper, seed: seed(),
      paints: { front: paintCrate, gable: paintCrate, roof: paintCrate },
      print: { ...H.cardOpts(x, z), pxPerUnit: 28 }, cacheKey: 'crate' + (s > 1.0 ? 'L' : 'S'),
    });
    H.popup(null, null, { node: crate, x, z, yaw: cw, height: 0.6, level: true });
  }
  const barrelPts = P2.shape.ngon(8, 0.34);
  for (const [x, z] of [[52.8, 3.0], [56.2, 3.6], [40.8, 2.8], [60.8, 3.3]]) {
    const barrel = prismShared(barrelPts, {
      h: 0.6, roof: 'flat', paper: H.paper, seed: 8260, thickness: 0.07, edgeWidth: 0.05,
      paints: { wall: paintBarrel, roof: paintBarrel },
      print: { ...H.cardOpts(x, z), pxPerUnit: 28 }, cacheKey: 'barrel',
    });
    H.popup(null, null, { node: barrel, x, z, yaw: rng() * 0.6, height: 0.62, level: true });
  }

  // ---- the harbour ------------------------------------------------------------------------------------------------
  // moored ships in the bay (one shared hull print class, varied yaw/size), two small boats, and the steamer
  const WAKE_MATS = H.printed([[-3, -1], [-3, 1], [0, 0.4], [0, -0.4]], paintWake, { res: 0.8 });
  const moored = [];
  for (const [sx, sz, syaw, sc] of [[41, 12.5, 0.4, 1.0], [52.5, 13.5, -0.5, 0.9], [55.5, 15.5, 2.6, 0.8]]) {
    const ship = makeShip(H, { len: 9.5, wid: 2.3, hullH: 1.15, mastH: 4.6, rig: 'square', cacheKey: 'ship', seed: 8300 });
    ship.out.scale.setScalar(sc);
    addWake(ship.rocker, ship.cx, ship.cz, 9.5, 2.3, WAKE_MATS);
    H.popup(null, null, { node: ship.out, x: sx, z: sz, yaw: syaw, height: 5.8, level: true });
    moored.push({ ship, phase: rng() * 7 });
  }
  for (const [sx, sz, syaw] of [[38.5, 15.3, 1.2]]) {
    const boat = makeShip(H, { len: 5.4, wid: 1.5, hullH: 0.7, mastH: 2.8, rig: 'square', cacheKey: 'smackbay', seed: 8400, hullPaint: paintHullSmack });
    H.popup(null, null, { node: boat.out, x: sx, z: sz, yaw: syaw, height: 3.4, level: true });
    moored.push({ ship: boat, phase: rng() * 7 });
  }
  // the little steamer, crossing the bay on a loop forever
  const steamer = makeShip(H, { len: 7.2, wid: 1.9, hullH: 0.95, rig: 'steam', cacheKey: 'steamer', seed: 8500, hullPaint: paintHullBoat });
  addWake(steamer.rocker, steamer.cx, steamer.cz, 7.2, 1.9, WAKE_MATS);
  const steamerH = H.popup(null, null, { node: steamer.out, x: 48, z: 13, yaw: 0, height: 2.8, level: true });

  // ---- the fireworks over the harbour ------------------------------------------------------------------------------
  // warm gold/red bursts on a staggered cycle; glow flecks on the water pulse with each burst's envelope
  const FW_SITES = [
    { x: 42, z: 13, every: 11, last: -10, next: 2.5 },
    { x: 53, z: 17, every: 9, last: -10, next: 6.2 },
    { x: 46, z: 9, every: 13, last: -10, next: 10.0 },
  ];
  let fw = null;
  if (ctx.life) {
    fw = ctx.life.bursts({ capacity: 170, cut: 'confetti', colors: ['#ffe9a8', '#e8a03c', '#ffd27a', '#ff9a70', '#d84a30', '#fdf6e0'], size: [0.07, 0.13], gravity: 0.8, drag: 1.6, glow: 1.6 });
  }
  const flecks = [];
  const FLECK_MATS = H.printed([[-0.5, 0], [0.5, 0], [0.6, 0.22], [-0.6, 0.22]], paintFleck, { res: 0.7 });
  for (const s of FW_SITES) {
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const m = makeCard([[-0.5, 0], [0.5, 0], [0.6, 0.22], [-0.6, 0.22]], { materials: FLECK_MATS, thickness: 0.03, edgeWidth: 0.03 });
      m.rotation.x = -PI / 2;
      g.add(m);
      g.position.set(s.x + (rng() - 0.5) * 6, 0.05, s.z + (rng() - 0.5) * 4);
      g.rotation.y = rng() * PI;
      scene.add(g);
      H.glowing(g);
      flecks.push({ g, site: s, ph: rng() * 7 });
    }
  }

  // ---- PEOPLE: the crowds ------------------------------------------------------------------------------------------
  // strollers along the quay (the waterfront promenade), ping-pong loops
  const quayPath = (zRow, x0, x1) => ({ pts: [[x0, zRow], [(x0 + x1) / 2, zRow + 0.3], [x1, zRow]], speed: 0.9 + rng() * 0.5, pause: 0.6 + rng() * 1.4 });
  for (let i = 0; i < 4; i++) folk.add(0, 0, { kind: i % 3 === 2 ? 'child' : 'town', path: quayPath(2.7, 49.5, 63) });
  for (let i = 0; i < 2; i++) folk.add(0, 0, { kind: 'town', path: quayPath(2.0, 35, 41.2) });
  for (let i = 0; i < 3; i++) folk.add(0, 0, { kind: 'sailor', path: quayPath(3.2 + (i % 2) * 0.4, 49.5, 61) });
  // canal bank walkers, both sides
  for (let i = 0; i < 3; i++) folk.add(0, 0, { kind: 'town', path: { pts: [[CX - 4.1, -24], [CX - 4.3, -12], [CX - 4.0, 1]], speed: 0.8 + rng() * 0.4, pause: 1.2 } });
  for (let i = 0; i < 3; i++) folk.add(0, 0, { kind: i ? 'town' : 'child', path: { pts: [[CX + 4.2, 1], [CX + 4.4, -12], [CX + 4.1, -22]], speed: 0.8 + rng() * 0.4, pause: 1.0 } });
  // the market cluster: browsers and vendors standing, two children darting between the stalls
  for (const [mx, mz, kind] of [[50.2, 0.2, 'town'], [53.8, 0.6, 'town'], [52.6, 2.2, 'robed'], [51.2, -1.3, 'town'], [54.6, 2.0, 'town']]) {
    folk.add(mx, mz, { kind, yaw: rng() * 6.3 });
  }
  folk.add(0, 0, { kind: 'child', path: { pts: [[49.8, 2.6], [54.2, 2.8], [52.2, -1.0]], speed: 1.5, pause: 0.3 } });
  folk.add(0, 0, { kind: 'child', path: { pts: [[54.4, 0.0], [50.4, -0.6], [52.8, 3.0]], speed: 1.4, pause: 0.5 } });
  // lock-keepers at their gates
  folk.add(CX - 3.2, -13.4, { kind: 'sailor', yaw: 1.4 });
  folk.add(CX + 3.2, -9.6, { kind: 'sailor', yaw: -1.6 });
  folk.add(CX - 3.1, -20.4, { kind: 'town', yaw: 1.2 });
  // church square pair + bridge watchers on the decks
  folk.add(58.4, -11.2, { kind: 'robed', yaw: 0.4 });
  folk.add(59.4, -10.6, { kind: 'town', yaw: -0.5 });
  folk.add(CX - 1.2, 2.2, { y: BRIDGE_DECK + 0.03, kind: 'town', yaw: PI });
  folk.add(CX + 0.9, -27.6, { y: BRIDGE_DECK + 0.03, kind: 'child', yaw: PI });
  // sailors on the moored ships' decks
  folk.add(41, 12.1, { y: 1.2, kind: 'sailor', yaw: 0.5 });
  folk.add(42.3, 13.1, { y: 1.2, kind: 'sailor', yaw: -0.8 });
  folk.add(53.7, 11.2, { y: 1.05, kind: 'sailor', yaw: 2.2 });
  folk.add(57.4, 15.0, { y: 0.95, kind: 'sailor', yaw: 1.1 });
  // a dockhand pair by the cranes and cargo
  folk.add(50.5, 3.9, { kind: 'sailor', yaw: 0.8 });
  folk.add(58.2, 3.7, { kind: 'sailor', yaw: -0.6 });

  // ---- the connective sea traffic: five little ships at anchor out on the open lanes --------------------------------
  // (outside every zone rect; gentle rocking, a small wake, 1-3 sailors aboard each)
  const LANE_SHIPS = [
    { x: -52, z: 4, yaw: 0.7, rig: 'square', hull: paintHullSmack, ck: 'lane', len: 7, wid: 1.8, hh: 0.85, mh: 3.4, crew: [[-1.4, 0], [1.2, 0.3]] },          // a fisher in the turtle bay mouth
    { x: 6, z: 34, yaw: -0.9, rig: 'square', hull: paintHullSmack, ck: 'lane', len: 7, wid: 1.8, hh: 0.85, mh: 3.4, crew: [[-1.2, 0], [1.0, 0.2]] },          // a fishing boat off the landing beach surf
    { x: 45, z: 16, yaw: 2.4, rig: 'square', hull: paintHullShip, ck: 'lane2', len: 8.5, wid: 2.1, hh: 1.0, mh: 4.0, crew: [[-1.6, 0], [0.6, -0.2], [1.8, 0.2]] }, // a trader anchored inside the port inlet
    { x: 126, z: 12, yaw: -2.6, rig: 'lateen', hull: paintHullSmack, ck: 'lane3', len: 7.5, wid: 1.9, hh: 0.9, mh: 3.8, crew: [[-0.5, 0], [1.4, 0.1]] },        // the dhow off the volcano cape
    { x: -98, z: 11, yaw: 1.9, rig: 'square', hull: paintHullSmack, ck: 'lane', len: 7, wid: 1.8, hh: 0.85, mh: 3.4, crew: [[-0.8, 0.2], [1.0, -0.2]] },         // a boat in the whale sea near the west shore
  ];
  const laneShips = [];
  for (const ls of LANE_SHIPS) {
    const ship = makeShip(H, { len: ls.len, wid: ls.wid, hullH: ls.hh, mastH: ls.mh, rig: ls.rig, cacheKey: ls.ck, seed: 8600 + Math.floor(ls.x), hullPaint: ls.hull });
    addWake(ship.rocker, ship.cx, ship.cz, ls.len, ls.wid, WAKE_MATS);
    H.popup(null, null, { node: ship.out, x: ls.x, z: ls.z, yaw: ls.yaw, height: ls.mh + ls.hh, level: true });
    laneShips.push({ ship, phase: rng() * 7, ls });
    for (const [ox, oz] of ls.crew) {
      const ca = Math.cos(ls.yaw), sa = Math.sin(ls.yaw);
      folk.add(ls.x + ox * ca - oz * sa, ls.z + ox * sa + oz * ca, { y: ls.hh + 0.03, kind: 'sailor', yaw: ls.yaw + (rng() - 0.5) });
    }
  }

  // ---- the ambient loop --------------------------------------------------------------------------------------------
  function update(dt, t) {
    // the locks: chamber waters breathe; gates swing open for the boat; the boat rides the levels
    for (const wp of wplanes) {
      wp.g.position.y = typeof wp.kind === 'number' ? wp.kind : (wp.kind === 'A' ? lvA(t) : lvB(t));
    }
    // narrowboat: triangle wave down the flight and back, 42 s round trip
    const TT = 42, u = (t % TT) / TT, tri = u < 0.5 ? u * 2 : 2 - u * 2;
    const zb = lerp(-23.0, 6.0, tri);
    const dirZ = u < 0.5 ? 1 : -1;   // +z (south, toward the bay) outbound
    boatH.group.position.z = zb;
    boatH.group.position.y = poundLevel(zb, t) - 0.02;
    boatH.group.rotation.y = dirZ > 0 ? -PI / 2 : PI / 2;
    boatShip.rocker.rotation.x = Math.sin(t * 1.8) * 0.015;
    // gates: open when the boat is within 3.5 units of their z, easing shut behind it
    for (const g of gates) {
      const near = smooth(3.5, 2.2, Math.abs(zb - g.gz));
      g.hh.group.rotation.y = g.side * near * 1.25;
    }
    // the steamer crosses the bay on a wide ellipse
    {
      const w = 2 * PI / 30, a = t * w;
      const ex = Math.cos(a) * 8.0, ez = Math.sin(a) * 2.6;
      const x = 48 + ex, z = 12.5 + ez;
      // heading: the velocity direction
      const vx = -Math.sin(a) * 8.0, vz = Math.cos(a) * 2.6;
      steamerH.group.position.x = x;
      steamerH.group.position.z = z;
      steamerH.group.position.y = 0.02 + Math.sin(t * 2.1) * 0.03;
      steamerH.group.rotation.y = Math.atan2(-vz, vx) ;
      steamer.rocker.rotation.z = Math.sin(t * 1.9 + 1) * 0.03;
    }
    // canal glints drift south with the water and twinkle; clamp to the chamber column
    {
      const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
      for (let i = 0; i < GLINT_N; i++) {
        const gd = glintData[i];
        gd.z += gd.spd * dt;
        if (gd.z > 6.2) gd.z = -27;
        const twk = 0.25 + 0.75 * Math.max(0, Math.sin(t * gd.tw + gd.ph));
        const lvl = gd.z < -20 ? 1.0 : gd.z < -14 ? lvA(t) : gd.z < -10 ? 0.55 : gd.z < -4 ? lvB(t) : 0.1;
        _p.set(gd.x + Math.sin(t * 0.5 + gd.ph) * 0.15, lvl + 0.03, gd.z);
        _e.set(-PI / 2, 0, 0); _q.setFromEuler(_e);
        _s.set(twk, 1, 1);
        _m.compose(_p, _q, _s);
        glints.setMatrixAt(i, _m);
      }
      glints.instanceMatrix.needsUpdate = true;
    }
    // everything anchored rocks gently
    for (const m of moored) {
      m.ship.rocker.rotation.z = Math.sin(t * 1.1 + m.phase) * 0.025;
      m.ship.rocker.rotation.x = Math.sin(t * 0.9 + m.phase * 2) * 0.012;
    }
    for (const l of laneShips) {
      l.ship.rocker.rotation.z = Math.sin(t * 1.2 + l.phase) * 0.03;
      l.ship.rocker.rotation.x = Math.sin(t * 0.8 + l.phase * 1.7) * 0.015;
    }
    // fireworks: staggered bursts over the bay; flecks pulse with the youngest burst of their site
    if (fw) {
      for (const s of FW_SITES) {
        if (t >= s.next) {
          fw.spawn([s.x + (Math.sin(t * 3.1) * 2.5), 12 + Math.sin(t * 1.3) * 1.5, s.z], {
            count: 40, colors: ['#ffe9a8', '#e8a03c', '#ffd27a', '#ff9a70', '#d84a30'],
            speed: [3.2, 5.5], scale: 0.9, life: [1.0, 1.6], upBoost: 0.4,
          });
          s.last = t;
          s.next = t + s.every;
        }
      }
      for (const f of flecks) {
        const env = Math.exp(-(t - f.site.last) * 1.4);
        const sc = env * (1.6 + Math.sin(t * 9 + f.ph) * 0.3);   // invisible until a burst goes off over the water
        f.g.scale.set(sc, 1, sc * 0.7);
      }
    }
  }

  return {
    update,
    reset() {
      FW_SITES.forEach((s, i) => { s.last = -10; s.next = [2.5, 6.2, 10.0][i]; });
    },
  };
}

// scene.js — 종이 세계 항해, the wide world: every chapter of the voyage visible in one continuous paper
// sea-and-continent. A slow camera tour circles the whole map; folk walk the towns, decks and caravan routes.
import * as THREE from 'three';
import { createHarness } from './harness.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';
import { printWorldMap, ZONES, PAGE, MC } from './map.js';
import { makeFolk } from './folk.js';
import { buildWhalesZone } from './zone_whales.js';
import { buildArcticZone } from './zone_arctic.js';
import { buildTrainZone } from './zone_train.js';
import { buildDesertZone } from './zone_desert.js';
import { buildTurtleZone } from './zone_turtle.js';
import { buildPortZone } from './zone_port.js';
import { buildVolcanoZone } from './zone_volcano.js';
import { buildStormZone } from './zone_storm.js';
import { buildLandingZone } from './zone_landing.js';
import { buildVillageZone } from './village.js';
import { buildPastureZone } from './fill_pasture.js';
import { buildOrchardZone } from './fill_orchard.js';
import { buildBeaconZone } from './fill_beacon.js';
import { buildPassZone } from './fill_pass.js';
import { buildTaigaZone } from './fill_taiga.js';
import { buildWhalingZone } from './fill_whaling.js';
import { buildRuinsZone } from './fill_ruins.js';
import { buildTrafficZone } from './fill_traffic.js';
import { buildSteppeZone } from './fill_steppe.js';
import { buildTerraceZone } from './fill_terrace.js';
import { buildOutskirtsZone } from './fill_outskirts.js';
import { buildSeaZone } from './fill2_sea.js';
import { buildShoreZone } from './fill2_shore.js';
import { buildSkyZone } from './fill2_sky.js';
import { buildDesertEdgeZone } from './fill2_desertedge.js';
import { buildIceseaZone } from './fill3_icesea.js';
import { buildHighmeadowZone } from './fill3_highmeadow.js';
import { buildFishingfleetZone } from './fill3_fishingfleet.js';
import { buildTidalflatZone } from './fill3_tidalflat.js';
import { buildPilgrimhillsZone } from './fill3_pilgrimhills.js';
import { buildFringeZone } from './fill3_fringe.js';
import { buildWildgrassZone } from './fill3_wildgrass.js';
import { buildOpenseaZone } from './fill4_opensea.js';
import { buildCrowdsZone } from './fill4_crowds.js';
import { buildSurfZone } from './fill5_surf.js';
import { buildMeadowZone } from './fill5_meadow.js';
import { buildAlpineZone } from './fill2_alpine.js';
import { buildGroveZone } from './fill2_grove.js';
import { buildHedgerowZone } from './fill2_hedgerow.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smoother = (u) => { const t = Math.min(1, Math.max(0, u)); return t * t * (t * (t * 6 - 15) + 10); };

// ---- the harness: one warm afternoon over the whole world; local moods printed into each zone
const H = createHarness({
  ground: MC.sea, stock: '#f2ede2', heroHeight: 3.6,
  view: { pitch: 57, dist: 450, target: [0, 0, -6], fov: 27 },
  testView: { dist: 60, target: [0, 2, -8] },
  bounds: { x0: PAGE.x0, x1: PAGE.x1, z0: PAGE.z0, z1: PAGE.z1 },
  autoOpen: true, roam: true, crossTurn: 40, play: false,
  light: { key: '#f2e8d4', keyIntensity: 3.0, keyDir: [-0.75, 0.5, 0.42], fill: '#d8d4c4', fillIntensity: 0.95,
    sky: '#f4ecdc', ground: '#7c919a', skyIntensity: 0.5, leak: '#2d5a6c', softness: 0.3, maxPenumbra: 1.6 },
  lens: { haze: '#cfc2a2', hazeStart: 90, hazeEnd: 320, hazeAmount: 0.3, aoTint: '#1d3f4f', shadowTint: '#1a3a46',
    vignetteColor: '#0b1f29', greenDesat: 0.06, focusBand: 1.4, ramp: 0.02, maxBlur: 0, exposure: 0.98, contrast: 1.1, saturation: 1.02 },  // no DoF (user request): the whole frame stays sharp
});
const { flags } = H;

// ---- the world: printed page, zones, people, life
printWorldMap(H);
const folk = makeFolk(H);
let life = null;
if (!flags.TEST) {
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 71, wind: [0.7, 0.4], box: { w: 30, d: 26, h: 8 } });
  life.flock({ size: 5, every: 12, cross: 14, height: 2, span: 90, wing: 0.26, colors: ['#f6f1e6', '#e6dfd0'] });
  life.flock({ size: 3, every: 17, cross: 12, height: 2.4, span: 80, wing: 0.27, colors: ['#f6f1e6', '#e6dfd0'] });
  life.motes({ count: 60, cut: 'disc', size: [0.03, 0.06], speed: [0.1, 0.25], height: [0.02, 0.05], colors: ['#f4ead2'], near: 8 });
  life.reset(H.target);
}
const ctx = { life, THREE, MC };
// a zone that throws at build time must not kill the whole world: it is reported and skipped
const safe = (name, fn) => { try { return fn(H, ZONES[name], folk, ctx) || {}; } catch (e) { console.error(`zone ${name} failed to build:`, e); return {}; } };
const zones = [
  safe('whales', buildWhalesZone),
  safe('arctic', buildArcticZone),
  safe('train', buildTrainZone),
 safe('taiga', buildTaigaZone),
 safe('whaling', buildWhalingZone),
 safe('ruins', buildRuinsZone),
 safe('pasture', buildPastureZone),
 safe('orchard', buildOrchardZone),
 safe('steppe', buildSteppeZone),
 safe('terrace', buildTerraceZone),
 safe('outskirts', buildOutskirtsZone),
 safe('beacon', buildBeaconZone),
 safe('pass', buildPassZone),
 safe('traffic', buildTrafficZone),
 safe('sea2', buildSeaZone),
 safe('shore2', buildShoreZone),
 safe('sky2', buildSkyZone),
 safe('desertedge2', buildDesertEdgeZone),
 safe('icesea3', buildIceseaZone),
 safe('highmeadow3', buildHighmeadowZone),
 safe('fishingfleet3', buildFishingfleetZone),
 safe('tidalflat3', buildTidalflatZone),
 safe('pilgrimhills', buildPilgrimhillsZone),
 safe('fringenuin', buildFringeZone),
 safe('wildgrass', buildWildgrassZone),
 safe('opensea4', buildOpenseaZone),
 safe('crowds4', buildCrowdsZone),
    safe('surf5', buildSurfZone), safe('meadow5', buildMeadowZone),
 safe('alpine2', buildAlpineZone),
 safe('grove2', buildGroveZone),
 safe('hedgerow2', buildHedgerowZone),
  safe('desert', buildDesertZone),
  safe('turtle', buildTurtleZone),
  safe('port', buildPortZone),
  safe('volcano', buildVolcanoZone),
  safe('storm', buildStormZone),
  safe('landing', buildLandingZone),
  safe('village', buildVillageZone),
];
folk.finish();

// perf: small loose meshes never cast readable shadows at tour distance but cost a full extra draw each —
// keep shadows on buildings, trees and big pieces (bounding radius >= 1.2) and on instanced batches.
for (const o of (() => { const a = []; H.scene.traverse((x) => a.push(x)); return a; })()) {
 if ((o.isMesh || o.isInstancedMesh) && o.castShadow && !o.isInstancedMesh) {
   if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
   if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 1.2) o.castShadow = false;
 }
}

// perf: distance LOD for tiny loose meshes — below a few pixels on screen they are invisible anyway.
const lodSmall = [];
for (const o of (() => { const a = []; H.scene.traverse((x) => a.push(x)); return a; })()) {
 if ((o.isMesh && !o.isInstancedMesh) && o.geometry && o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 0.55) {
   lodSmall.push(o);
 }
}

// ---- the camera tour: open on the whole world, then travel it west to east and come home (a loop)
const DURATION = 150;
const SHOTS = [
  { t: 0,   tgt: [0, 0, -6],      az: 0,   pitch: 57, dist: 450, to: { tgt: [0, 0, -6], az: 0, pitch: 56, dist: 430 } },
  { t: 15,  tgt: [-98, 1, -56],   az: -8,  pitch: 48, dist: 105, to: { az: 8, dist: 112 } },     // ice shelf
  { t: 30,  tgt: [-102, 1, 30],   az: 10,  pitch: 46, dist: 100, to: { az: -6, dist: 108 } },    // whales
  { t: 45,  tgt: [-8, 1, 48],     az: -6,  pitch: 45, dist: 105, to: { az: 8, dist: 112 } },     // the landing beach
  { t: 60,  tgt: [-42, 1, 4],     az: 12,  pitch: 47, dist: 92,  to: { az: -4, dist: 100 } },    // turtle battle
  { t: 75,  tgt: [52, 1, -6],     az: -10, pitch: 47, dist: 100, to: { az: 6, dist: 108 } },     // the port city
  { t: 90,  tgt: [100, 1, 50],    az: 6,   pitch: 46, dist: 105, to: { az: -8, dist: 112 } },    // the storm
  { t: 105, tgt: [122, 2, -2],    az: 14,  pitch: 46, dist: 82,  to: { az: 2, dist: 90 } },      // the volcano
  { t: 120, tgt: [102, 1, -60],   az: -8,  pitch: 47, dist: 100, to: { az: 8, dist: 108 } },     // the desert
  { t: 135, tgt: [-8, 1, -66],    az: 8,   pitch: 46, dist: 100, to: { az: -6, dist: 106 } },    // the valley train
];
const TOUR = [...SHOTS.map((s) => s.t), DURATION];
function camAt(t) {
  const tt = t % DURATION;
  let i = SHOTS.findIndex((s, k) => tt >= s.t && tt < TOUR[k + 1]); if (i < 0) i = SHOTS.length - 1;
  const s = SHOTS[i], nx = SHOTS[(i + 1) % SHOTS.length], span = TOUR[i + 1] - s.t;
  const e = { ...nx, ...(s.to || {}), tgt: (s.to && s.to.tgt) || s.tgt };   // drift inside the shot, not toward the next
  const u = smoother((tt - s.t) / span);
  return {
    tgt: s.tgt.map((v, k) => lerp(v, e.tgt[k], u)), az: lerp(s.az, e.az ?? s.az, u),
    pitch: lerp(s.pitch, e.pitch ?? s.pitch, u), dist: lerp(s.dist, e.dist ?? s.dist, u),
  };
}
// ---- user control: drag pans the paper world, the wheel zooms it; the tour eases back in after 4 s idle
const user = { on: false, seen: 0, blend: 0, tgt: [0, 0, -6], pitch: 55, dist: 430, seeded: false };
{
  const el = H.renderer.domElement;
  const clampTgt = () => { user.tgt[0] = THREE.MathUtils.clamp(user.tgt[0], -125, 125); user.tgt[2] = THREE.MathUtils.clamp(user.tgt[2], -82, 62); };
  const seedFromTour = (c) => { if (!user.seeded) { user.seeded = true; user.tgt = [...c.tgt]; user.pitch = c.pitch; user.dist = c.dist; } };
  let udrag = null;
  el.addEventListener('pointerdown', (e) => { if (!e.button) udrag = { x: e.clientX, y: e.clientY, panning: false }; });
  el.addEventListener('pointermove', (e) => {
    if (!udrag) return;
    const dx = e.clientX - udrag.x, dy = e.clientY - udrag.y;
    if (!udrag.panning && Math.abs(dx) + Math.abs(dy) < 5) return;
    udrag.panning = true;
    user.on = true; user.seen = 4; user.blend = 1;
    seedFromTour(camAt(window.__papercraft?.time ?? 0));
    const hpx = el.clientHeight || 720, wpp = 2 * user.dist * Math.tan((H.camera.fov * DEG) / 2) / hpx;
    user.tgt[0] -= dx * wpp;                                  // grab the map: drag right, the world slides right
    user.tgt[2] -= dy * wpp / Math.max(0.55, Math.sin(user.pitch * DEG));
    clampTgt();
    udrag.x = e.clientX; udrag.y = e.clientY;
  });
  addEventListener('pointerup', () => { udrag = null; });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    user.on = true; user.seen = 4; user.blend = 1;
    seedFromTour(camAt(window.__papercraft?.time ?? 0));
    user.dist = THREE.MathUtils.clamp(user.dist * Math.exp(e.deltaY * 0.0011), 36, 480);
  }, { passive: false });
}
H.setCameraController((t, dt, ctx2) => {
  const c = camAt(t);
  if (!user.on) { user.seen = 0; }
  user.seen = Math.max(0, user.seen - dt);
  const active = user.seen > 0;
  if (!active) user.blend = Math.max(0, user.blend - dt / 1.8);
  const kk = active ? 1 : user.blend * user.blend * (3 - 2 * user.blend);
  if (kk <= 0) { user.on = false; user.seeded = false; }
  const tgt = kk > 0 ? [lerp(c.tgt[0], user.tgt[0], kk), c.tgt[1], lerp(c.tgt[2], user.tgt[2], kk)] : c.tgt;
  const pitch = kk > 0 ? lerp(c.pitch, user.pitch, kk) : c.pitch;
  const dist = kk > 0 ? lerp(c.dist, user.dist, kk) : c.dist;
  const az = (kk > 0 ? lerp(c.az, 0, kk) : c.az) * DEG;
  const pos = polarCameraPos({ target: tgt, azim: az, pitchDeg: pitch, dist, time: t, drift: 0.06 * (1 - kk) });
  ctx2.camera.position.set(...pos);
  ctx2.target.set(...tgt);
  ctx2.camera.lookAt(ctx2.target);
  if (ctx2.shadowAt.distanceTo(ctx2.target) > 2) ctx2.fitShadow(ctx2.lights, ctx2.target);
  ctx2.post.o.focusBand = 1.4; ctx2.post.o.maxBlur = 0; ctx2.post.o.ramp = 0.02;  // keep the frame-wide focus through the tour
});

let lodT = 1;
const _lodV = new THREE.Vector3(), _lodW = new THREE.Vector3();
// ---- the step loop
H.onStep((t, dt) => {
  for (const z of zones) { try { z.update?.(dt, t); } catch (e) { if (!z._err) console.error('zone update error:', e); z._err = true; } }
  folk.update(dt, t);
  if (life) life.update(dt, H.target);
  // distance LOD: hide tiny loose meshes when they span under ~1px on screen (recomputed 4x a second)
  lodT += dt;
  if (lodT > 0.25 && lodSmall.length) {
    lodT = 0;
    H.scene.updateMatrixWorld(true);
    const cam = H.camera;
    const pxPerUnit = (0.5 * Math.min(innerWidth, innerHeight)) / Math.tan(cam.fov * Math.PI / 360) / 2;
    _lodV.setFromMatrixPosition(cam.matrixWorld);
    for (const o of lodSmall) {
      _lodW.setFromMatrixPosition(o.matrixWorld);
      const d = _lodV.distanceTo(_lodW);
      const px = (o.geometry.boundingSphere.radius / Math.max(d, 1)) * pxPerUnit;
      o.visible = px > 1.2;
    }
  }
});
H.onRestart(() => {
  for (const z of zones) z.reset?.();
  if (life) life.reset(H.target);
});
if (!flags.TEST) H.cue(0.1, () => H.setOpen(true));
H.start();
window.__world = { ZONES, camAt, DURATION };

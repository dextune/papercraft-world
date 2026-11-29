// fill2_alpine.js — 2차 육지 서쪽+중앙 L4 (world/plan2/LAND_WESTCENTRAL.md): the high mountains get bodies.
// Nine big snow-peak cards standing on the printed mountain spine at z -85..-78 (white cap grading into rock,
// three shared prints), ibex slow-wandering the high band outside the train valley, two eagles soaring wide
// circles at altitude 10-14, and a timber mountain hut at (-14,-72) breathing thin smoke. The peaks stand
// BEHIND the valley (never z > -78, the monastery x -8±7 avoided): they read over the train, not in front of it.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { crossCard } from 'papercraft/lib/paperkit-3d.js';
import { makeFauna, makeBirds } from '../../../assets/fauna/fauna.js';
import { smokePlume } from '../../../shared/animation/paper-effects.js';

const PI = Math.PI;

// ---- paints -----------------------------------------------------------------------------------------------------------
function paintPeak(shadeHi, rockLo) {   // snow summit grading into rock: a jagged snowline, rock hatching below
  return (P) => {
    const { box } = P;
    P.gradient('#f4f8fa', rockLo, 0.05); P.felt(0.45);
    P.layer((q) => {   // the snow cap: a ragged-edged white mass down to a wandering snowline
      q.beginPath();
      q.moveTo(box.x0 - 1, box.y0 - 1);
      q.lineTo(box.x1 + 1, box.y0 - 1);
      q.lineTo(box.x1 + 1, box.y0 + box.h * 0.3);
      for (let i = 6; i >= 0; i--) {
        const px = box.x0 + box.w * (i / 6);
        const dip = box.h * (0.42 + ((i * 0.37 + box.w * 0.13) % 0.3));
        q.lineTo(px, box.y0 + dip);
      }
      q.lineTo(box.x0 - 1, box.y0 + box.h * 0.3);
      q.closePath(); q.fill();
    }, '#f7fafc', { lip: 0.3, shadow: 0.25, rim: 0 });
    P.draw((q) => {   // rock ribs: hatching strokes falling from the ridges below the snowline
      q.strokeStyle = P2.rgba(shadeHi, 0.55); q.lineWidth = 1.6 * P.px; q.lineCap = 'round';
      for (const fx of [0.22, 0.42, 0.58, 0.78]) {
        q.beginPath();
        q.moveTo(box.x0 + box.w * fx, box.y0 + box.h * 0.34);
        q.lineTo(box.x0 + box.w * (fx - 0.06), box.y0 + box.h * 0.86);
        q.stroke();
      }
      // the shade face: a cool blue-grey wash down the east flank
      q.fillStyle = P2.rgba('#7e94a8', 0.32);
      q.beginPath();
      q.moveTo(box.x0 + box.w * 0.55, box.y0 + box.h * 0.05);
      q.lineTo(box.x1, box.y1);
      q.lineTo(box.x0 + box.w * 0.62, box.y1);
      q.closePath(); q.fill();
    });
    P.marks('dab', { color: P2.shade(rockLo, -0.1), alpha: 0.25, size: 0.06, density: 0.7 });
    P.innerShade('#2c3844', { alpha: 0.3, blurPx: 6 });
  };
}
function paintHut(P) {   // the mountain hut: dark timber wall, one warm window, the door slit
  const { box } = P;
  P.gradient('#5a4632', '#3e3020', 0.15); P.felt(0.5);
  P.marks('hatch', { color: '#2c2014', alpha: 0.35, size: 0.08, angle: PI / 2, width: 1.0, density: 0.8 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.05, box.w * 0.24, box.h * 0.52); }, '#241a10', { lip: 0.4, shadow: 0.5 });
  P.layer((q) => { q.fillRect(box.x0 + box.w * 0.68, box.y0 + box.h * 0.3, box.w * 0.18, box.h * 0.24); }, '#ffd9a0', { lip: 0.3, shadow: 0.4 });
  P.glow((q) => { q.fillRect(box.x0 + box.w * 0.68, box.y0 + box.h * 0.3, box.w * 0.18, box.h * 0.24); });
  P.layer((q) => {   // the snow-loaded gable: the top of the pentagon white, dripping over the eaves
    q.beginPath();
    q.moveTo(box.x0 + box.w * 0.1, box.y0 + box.h * 0.66);
    q.lineTo(box.x0 + box.w * 0.5, box.y0 - 1);
    q.lineTo(box.x0 + box.w * 0.9, box.y0 + box.h * 0.66);
    q.lineTo(box.x0 + box.w * 0.82, box.y0 + box.h * 0.62);
    q.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.08);
    q.lineTo(box.x0 + box.w * 0.18, box.y0 + box.h * 0.62);
    q.closePath(); q.fill();
  }, '#e8eef2', { lip: 0.3, shadow: 0.2, rim: 0 });
  P.innerShade('#181008', { alpha: 0.28, blurPx: 4 });
}

// =======================================================================================================================
export function buildAlpineZone(H, rect, folk, ctx) {
  const rng = P2.rng(7300);
  const seed = () => Math.floor(rng() * 0xfffff) + 1;
  let pieces = 0;

  // ---- the peaks: nine big triangular cards on the printed spine, three shared prints ---------------------------------
  const peakShapes = [
    { pts: [[-8.5, 0], [8.5, 0], [6.4, 3.4], [3.8, 6.4], [1.7, 9.6], [0.6, 10.8], [-0.9, 9.0], [-3.3, 5.8], [-6, 2.6]] },
    { pts: [[-6.5, 0], [6.5, 0], [5.1, 2.8], [2.9, 5.6], [1.3, 8.2], [0.4, 9.4], [-0.8, 7.8], [-2.6, 4.9], [-4.8, 2.1]] },
    { pts: [[-7.5, 0], [7.5, 0], [5.9, 3.1], [3.4, 6.1], [1.9, 9.0], [0.9, 11.2], [-0.5, 9.7], [-1.8, 7.4], [-4.1, 4.6], [-6.1, 2.2]] },
  ];
  const peakMats = peakShapes.map((ps, i) =>
    H.printed(ps.pts, paintPeak(['#4e5e6e', '#586a7c', '#46586a'][i], ['#5c5a50', '#615e52', '#56554c'][i]), { res: 0.5 }));
  // x positions per the spec — skipping x -8±7 (the monastery); z -85..-78 so they stand behind the valley floor
  const PEAKS = [
    [-120, -82.5, 1.15], [-95, -84, 1.05], [-70, -80.5, 0.95], [-45, -83, 1.0], [-24, -81.5, 0.9],
    [18, -83.5, 1.0], [44, -80, 1.1], [72, -84, 1.0], [100, -81, 0.95],
  ];
  PEAKS.forEach(([px, pz, sc], i) => {
    const ps = peakShapes[i % 3];
    const yaw = (rng() - 0.5) * 0.24 + (px < -40 ? -0.1 : px > 60 ? 0.12 : 0);   // the flanks turn a little toward the tour
    H.popup(ps.pts, null, {
      materials: peakMats[i % 3], x: px, z: pz, yaw, scale: sc, height: 11 * sc, res: 0.5, edge: 0.1,
    });
    pieces++;
  });

  // ---- ibex: slow wanderers of the high band, kept west and east of the train valley floor ---------------------------
  const fauna = makeFauna(H);
  fauna.add('ibex', -58, -72.5, { n: 3, radius: 5, speed: 0.32, seed: 71, grazeRatio: 0.5 });
  fauna.add('ibex', 52, -71, { n: 2, radius: 4.5, speed: 0.3, seed: 72, grazeRatio: 0.5 });
  fauna.finish();
  pieces += 5;

  // ---- eagles: wide slow circles high over the spine ----------------------------------------------------------------------
  const birds = makeBirds(H);
  birds.flock({ kind: 'eagle', n: 2, center: [30, -70], radius: 34, alt: [11, 14], speed: 3.2, seed: 31, formation: 'cloud', stretch: 1.4 });
  birds.finish();
  pieces += 2;

  // ---- the mountain hut beside the pass road: dark timber, snow roof, thin smoke. The spec spot (-14,-72)
  // is the railway's south leg itself (riverZ(-14)+8.5 ≈ -72.1) — verified on capture: the hut stood on the
  // track bed. Nudged 2u north onto the slope, beside the pass road, clear of both legs of the loop.
  const HX = -13.5, HZ = -75.5;
  let plume = null;
  {
    // a tiny A-frame: one pentagon cross card, the snow gable painted on (roof cards read detached at this scale)
    const g = new THREE.Group();
    const FW = 1.7, FH = 1.0, RH = 0.75;
    const frontPts = [[-FW / 2, 0], [FW / 2, 0], [FW / 2, FH], [0, FH + RH], [-FW / 2, FH]];
    const FMATS = H.printed(frontPts, paintHut, { res: 0.9, cross: true });
    const front = crossCard(frontPts, { materials: FMATS, angle: 90 });
    g.add(front);
    g.traverse((o) => { if (o.isMesh && o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 1.2) o.castShadow = false; });
    H.popup(null, null, { node: g, x: HX, z: HZ, yaw: 0.5, height: FH + RH, level: true });
    H.glowing(g);
    plume = smokePlume(H, HX + 0.5, FH + RH + 0.5, HZ + 0.2, { scale: 0.5, count: 3, period: 4.2, tint: '#d8d4c8' });
    pieces += 4;
  }

  function update(dt, t) {
    fauna.update(dt, t);
    birds.update(dt, t);
    if (plume) plume.update(dt, t);
  }

  H.spots.alpine = [[20, 4, -80], [20, 1, -80]];

  return {
    update,
    reset() { if (plume) plume.reset(); },
    stats: { pieces, peaks: PEAKS.length, ibex: 5, eagles: 2 },
  };
}

import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { crossCard } from 'papercraft/lib/paperkit-3d.js';

const PI = Math.PI;

export function paintRider(P) {
  const { box } = P, u = box.w;
  P.gradient(P2.shade('#7a5a40', 0.06), P2.shade('#7a5a40', -0.14), 0.3); P.felt(0.5);
  // horse head, raised a little higher than a grazing animal; legs as dark strokes
  P.layer((q) => { q.beginPath(); q.ellipse(u * 0.38, box.h * 0.52, u * 0.15, box.h * 0.11, -0.2, 0, 7); q.fill(); }, P2.shade('#7a5a40', -0.05), { lip: 0.4, shadow: 0.3 });
  P.layer((q) => {
    for (const lx of [-u * 0.28, -u * 0.1, u * 0.12, u * 0.28]) q.fillRect(lx - u * 0.03, 0, u * 0.06, box.h * 0.28);
  }, '#3e322a', { lip: 0.3, shadow: 0.2 });
  // the rider: torso, head, a long spear held upright
  P.layer((q) => { q.fillRect(-u * 0.08, box.h * 0.42, u * 0.17, box.h * 0.3); }, '#3c4a6e', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => { q.beginPath(); q.arc(u * 0.01, box.h * 0.82, u * 0.07, 0, 7); q.fill(); }, '#e8c8a0', { lip: 0.4, shadow: 0.3 });
  P.layer((q) => { q.fillRect(-u * 0.1, box.h * 0.6, u * 0.21, box.h * 0.05); }, '#c8a04a', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.fillRect(u * 0.1, box.h * 0.3, u * 0.025, box.h * 0.66); q.beginPath(); q.moveTo(u * 0.08, box.h * 0.99); q.lineTo(u * 0.145, box.h * 0.99); q.lineTo(u * 0.1125, box.h * 0.92); q.closePath(); q.fill(); }, '#543e28', { lip: 0.25, shadow: 0.15 });
  // tail and eye
  P.layer((q) => { q.beginPath(); q.arc(-u * 0.4, box.h * 0.5, u * 0.05, 0, 7); q.fill(); }, '#3e322a', { lip: 0.3, shadow: 0.2 });
  P.layer((q) => { q.beginPath(); q.arc(u * 0.42, box.h * 0.55, u * 0.025, 0, 7); q.fill(); }, '#1d1a16', { lip: 0.2, shadow: 0 });
  P.marks('rivet', { color: '#3e322a', alpha: 0.22, size: 0.02, density: 1 });
}
const RIDER_PTS = [[-0.8, 0], [0.8, 0], [0.8, 1.9], [-0.8, 1.9]];
let RIDER_MATS = null;
export function makeRider(H) {
  if (!RIDER_MATS) RIDER_MATS = H.printed(RIDER_PTS, paintRider, { res: 1, cross: true });
  const node = crossCard(RIDER_PTS, { materials: RIDER_MATS, angle: 90 });
  node.scale.setScalar(0.62);   // the art is tall for its spear: scale to horse-and-rider size against the folk
  const g = new THREE.Group();
  g.add(node);
  H.scene.add(g);
  return { group: g, card: node };
}

// ---- the fox: russet body, white-tipped tail, pointed ears — one small cross card ------------------------------

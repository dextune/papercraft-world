import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { shapeUVs } from '../geometry/shape-uv.js';

export function smokePlume(H, x, y, z, { scale = 1, count = 4, period = 3.2, tint = '#e8e2d2' } = {}) {
  const mat = H.printed(
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]],
    (P) => {
      P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
      P.layer((q) => { q.beginPath(); q.ellipse(0, 0, 0.42, 0.34, 0, 0, 7); q.fill(); }, P2.rgba(tint, 0.75), { lip: 0.3, shadow: 0.05 });
      P.layer((q) => { q.beginPath(); q.ellipse(-0.1, 0.08, 0.22, 0.17, 0.4, 0, 7); q.fill(); }, P2.rgba('#f4efe2', 0.55), { lip: 0.2, shadow: 0 });
    }, { res: 1, cross: false });
  const m0 = Array.isArray(mat) ? mat[0] : mat;
  m0.side = THREE.DoubleSide; m0.transparent = true;
  const cards = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m0);
    shapeUVs(mesh.geometry);
    mesh.position.set(x, y, z);
    H.scene.add(mesh);
    cards.push({ mesh, ph: i / count });
  }
  return {
    update(dt, t) {
      for (const { mesh, ph } of cards) {
        const u = ((t / period) + ph) % 1;
        mesh.position.y = y + u * 2.4 * scale;
        mesh.position.x = x + Math.sin((u + ph) * 5) * 0.2 * scale;
        const s = scale * (0.5 + u * 1.1);
        mesh.scale.setScalar(s);
        mesh.rotation.z = u * 0.9 + ph;
        mesh.visible = u < 0.92;
      }
    },
    reset() {},
  };
}

export function flap(pivotOrGroup, { amp = 0.18, speed = 2.4, phase = 0 } = {}) {
  return (dt, t) => {
    if (!pivotOrGroup) return;
    pivotOrGroup.rotation.y = Math.sin(t * speed + phase) * amp;
    pivotOrGroup.rotation.z = Math.sin(t * speed * 0.7 + phase * 2) * amp * 0.4;
  };
}

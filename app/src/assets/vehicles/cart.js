import * as THREE from 'three';
import { shapeUVs } from '../../shared/geometry/shape-uv.js';

export function makeCart(H, { x = 0, z = 0, yaw = 0, hay = true, scale = 1 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = yaw; g.scale.setScalar(scale);
  const bedMat = H.printed(
    [[-1.1, 0], [1.1, 0], [1.1, 0.55], [-1.1, 0.55]],
    (P) => {
      P.gradient('#8a6a48', '#6a4f34', 0.4); P.felt(0.5);
      P.layer((q) => { for (let i = 0; i < 4; i++) q.fillRect(-1.0 + i * 0.55, 0.05, 0.06, 0.45); }, '#5a422c', { lip: 0.3, shadow: 0.2 });
      if (hay) P.layer((q) => { q.beginPath(); q.moveTo(-1.0, 0.55); q.quadraticCurveTo(0, 1.05, 1.0, 0.55); q.closePath(); q.fill(); }, '#d8bc72', { lip: 0.6, shadow: 0.5 });
    }, { res: 1, cross: true });
  const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), Array.isArray(bedMat) ? bedMat[0] : bedMat);
  shapeUVs(bedMesh.geometry);
  bedMesh.position.set(0, 0.9, 0); bedMesh.castShadow = true;
  g.add(bedMesh);
  // side rails: a second cross plane so the cart reads from the side
  const rail = bedMesh.clone(); rail.rotation.y = Math.PI / 2; rail.scale.set(0.5, 1, 1);
  g.add(rail);
  const wheels = [];
  for (const s of [-1, 1]) {
    const wMat = H.printed(
      [[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]],
      (P) => {
        P.gradient('rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0); P.felt(0);
        P.layer((q) => { q.beginPath(); q.arc(0, 0, 0.3, 0, 7); q.fill(); }, '#7a5a3c', { lip: 0.5, shadow: 0.3 });
        P.layer((q) => {
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 4;
            q.save(); q.translate(0, 0); q.rotate(a); q.fillRect(-0.03, -0.28, 0.06, 0.56); q.restore();
          }
          q.beginPath(); q.arc(0, 0, 0.08, 0, 7); q.fill();
        }, '#4a3826', { lip: 0.3, shadow: 0.2 });
      }, { res: 1, cross: false });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), Array.isArray(wMat) ? wMat[0] : wMat);
    shapeUVs(wm.geometry, 0.68);
    wm.position.set(s * 0.7, 0.34, 0.12);
    wm.castShadow = true;
    g.add(wm);
    wheels.push(wm);
  }
  // the shaft the horse pulls by
  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.08),
    new THREE.MeshStandardMaterial({ color: '#5a422c', roughness: 1 })
  );
  shapeUVs(shaft.geometry);
  shaft.position.set(1.5, 0.55, 0); shaft.rotation.z = -0.25;
  g.add(shaft);
  H.scene.add(g);
  return { group: g, wheels, reset() {} };
}

import * as THREE from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createFoldedBox } from './folded-box.js';

// Geometry-only reconstruction of the original opened house. No textures,
// random seeds, scene objects or additional rendered meshes are retained.
const blank = [];
const geometryCard = (pts, _key, opts) => makeCard(pts, {...opts, materials:blank});
const legacyGable = createFoldedBox(geometryCard);
export function legacyBoxReference(dimensions) {
  return legacyGable(dimensions);
}

// The original volcanic 'gable' option generated only the four prism walls.
// Reproduce its exact opened rectangle without printing the old roofless shell.
export function legacyIslandReference(w,d,h) {
  const group = new THREE.Group();
  const corners=[[-w/2,0],[w/2,0],[w/2,-d],[-w/2,-d]];
  for(let i=0;i<4;i++){
    const [x,z]=corners[i], [nx,nz]=corners[(i+1)%4];
    const L=Math.hypot(nx-x,nz-z);
    const wall=geometryCard([[0,0],[L,0],[L,h],[0,h]],'',{thickness:.08});
    wall.position.set(x,0,z);
    wall.rotation.y=Math.atan2(z-nz,nx-x);
    group.add(wall);
  }
  return group;
}

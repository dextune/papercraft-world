import * as THREE from 'three';
import { CELL } from './occupancy.js';

// Conservative occupancy derived from the *opened* legacy paper pieces, before new construction.
// Large merged meshes are sampled in world coordinates instead of reserving their entire bounding box.
export function inventoryLegacy(H, grid, ignored=new Set()){
  const v=new THREE.Vector3(), mat=new THREE.Matrix4(), box=new THREE.Box3(), hingeMeshes=new Set();
  let hinges=0, meshes=0, sampled=0;
  function reserveBox(b){
    if(!Number.isFinite(b.min.x)||b.max.y<.55||b.min.y>4||b.max.y-b.min.y<.45)return;
    const w=b.max.x-b.min.x,d=b.max.z-b.min.z;
    if(w>26||d>26)return;
    grid.reserve({x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,w:Math.max(.7,w)+.55,d:Math.max(.7,d)+.55},CELL.LEGACY);
  }
  for(const h of H.hinges){h.reset(1);h.group.traverse(o=>{if(o.isMesh)hingeMeshes.add(o);});}
  H.scene.updateMatrixWorld(true);
  for(const h of H.hinges){
    // Preserve the historical reservation even when a redesigned house is
    // smaller. Also reserve its actual geometry: never hide an extension.
    if(h.legacyReference){
      const reference=h.legacyReference();
      h.pivot.add(reference);
      reference.updateWorldMatrix(true,true);
      box.setFromObject(reference);reserveBox(box);
      h.pivot.remove(reference);
      reference.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      delete h.legacyReference;
    }
    box.setFromObject(h.group);reserveBox(box);hinges++;
  }
  H.scene.traverse(o=>{
    if(!o.isMesh||hingeMeshes.has(o)||!o.geometry?.attributes?.position)return;
    for(let q=o;q;q=q.parent)if(ignored.has(q))return;
    const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
    if(o.isInstancedMesh){
      // Existing wildlife may not have posed yet; static instances do.
      if(/bird|fauna|folk/i.test(o.name))return;
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);
        if(Math.abs(mat.determinant())<1e-9)continue;
        box.copy(g.boundingBox).applyMatrix4(mat);reserveBox(box);
      }
      meshes++;return;
    }
    box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    const w=box.max.x-box.min.x,d=box.max.z-box.min.z;
    if(box.max.y<.55||box.min.y>4||box.max.y-box.min.y<.45)return;
    if(w<=26&&d<=26){reserveBox(box);meshes++;return;}
    const pos=g.attributes.position;
    // Paper-card silhouettes have densely sampled outlines; conservative 1u marking
    // avoids blanket reservations of forests and other world-spanning batches.
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      if(v.y>=.45&&v.y<=8){grid.reservePoint(v.x,v.z,CELL.LEGACY,.55);sampled++;}
    }
    meshes++;
  });
  for(const h of H.hinges)h.reset(0);
  H.scene.updateMatrixWorld(true);
  return {hinges,meshes,sampled,report:grid.report()};
}

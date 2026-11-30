// Batch only the opaque, fully unfolded shadow casters. Keep the original
// printed meshes and all their animation/lighting callbacks for the color pass.
import * as THREE from 'three';
import {mergeNonIndexed} from '../geometry/merge.js';

const shadowMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.FrontSide});
export function batchUnfoldedShadows(H,root,hinge){
  let proxy=null, originals=null, active=false;
  function prepare(){
    const meshes=[];
    root.traverse(m=>{if(m.isMesh&&m.castShadow)meshes.push(m);});
    // Exclude any material whose silhouette depends on alpha or clipping.
    if(meshes.length<2||meshes.some(m=>(Array.isArray(m.material)?m.material:[m.material]).some(
      x=>!x.visible||x.transparent||x.alphaTest>0||x.alphaMap||x.clippingPlanes?.length||x.side!==THREE.FrontSide||x.shadowSide!==null)))return false;
    root.updateWorldMatrix(true,true);
    const inverse=new THREE.Matrix4().copy(root.matrixWorld).invert();
    const parts=meshes.map(m=>m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,m.matrixWorld)));
    const geo=mergeNonIndexed(parts);parts.forEach(g=>g.dispose());geo.computeBoundingSphere();
    proxy=new THREE.Mesh(geo,shadowMaterial);proxy.name='unfolded-shadow-batch';proxy.castShadow=true;
    originals=meshes;return true;
  }
  H.onRender(()=>{
    // createFoldedBox's linked joints are completely open at p >= .95;
    // the outer pivot can still move, and the proxy follows that pivot.
    const open=hinge.p>=.95;
    if(open===active)return;
    if(open){
      if(!proxy&&!prepare())return;
      originals.forEach(m=>m.castShadow=false);root.add(proxy);
    }else{
      root.remove(proxy);originals.forEach(m=>m.castShadow=true);
    }
    active=open;
  });
}

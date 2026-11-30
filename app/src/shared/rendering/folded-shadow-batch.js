// Batch only the opaque, fully unfolded shadow casters. Keep the original
// printed meshes and all their animation/lighting callbacks for the color pass.
import * as THREE from 'three';
import {mergeNonIndexed} from '../geometry/merge.js';
import {cloneMaterial} from 'papercraft/lib/paperkit-3d.js';

const shadowMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.FrontSide});
export function batchUnfoldedShadows(H,root,hinge){
  let proxy=null, originals=null, edges=null, active=false;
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
    originals=meshes;edges=prepareEdges(root);return true;
  }
  H.onRender(()=>{
    // createFoldedBox's linked joints are completely open at p >= .95;
    // the outer pivot can still move, and the proxy follows that pivot.
    const open=hinge.p>=.95;
    if(open===active)return;
    if(open){
      if(!proxy&&!prepare())return;
      originals.forEach(m=>m.castShadow=false);root.add(proxy);
      if(edges){for(const x of edges.parts)x.mesh.geometry.groups=x.faces;root.add(edges.mesh);}
    }else{
      root.remove(proxy);originals.forEach(m=>m.castShadow=true);
      if(edges){root.remove(edges.mesh);for(const x of edges.parts)x.mesh.geometry.groups=x.groups;}
    }
    active=open;
  });
}

// The cut edges of these opaque cardstock meshes share the same paper maps
// and BRDF. Bake only their tint into vertices; leave printed faces, emissive
// windows and original folding geometry intact. Never batch a partial match.
function prepareEdges(root){
  const parts=[];let first=null,valid=true;
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.userData.card)return;
    const g=mesh.geometry,m=mesh.material?.[1],groups=g.groups;
    if(!Array.isArray(mesh.material)||!m?.isMeshLambertMaterial||m.transparent||
      m.side!==THREE.FrontSide||m.alphaTest||m.alphaMap||m.emissiveMap||
      m.emissive.getHex()!==0||m.vertexColors||!m.depthWrite||!m.depthTest||
      m.opacity!==1||m.blending!==THREE.NormalBlending||m.polygonOffset||
      m.clippingPlanes?.length||!mesh.receiveShadow||g.index||
      !g.attributes.normal||!g.attributes.uv||g.drawRange.start!==0||
      g.drawRange.count!==Infinity||mesh.renderOrder!==0){valid=false;return;}
    if(!first)first=m;
    if(m.map!==first.map||m.normalMap!==first.normalMap||
      !m.normalScale.equals(first.normalScale)||m.customProgramCacheKey()!==first.customProgramCacheKey()){
      valid=false;return;
    }
    const edge=groups.filter(x=>x.materialIndex===1);
    if(!edge.length){valid=false;return;}
    parts.push({mesh,groups,faces:groups.filter(x=>x.materialIndex!==1),edge,material:m});
  });
  if(!valid||parts.length<2)return null;
  // A geometry shared by different meshes would also mutate the other mesh.
  if(new Set(parts.map(x=>x.mesh.geometry)).size!==parts.length)return null;
  const inverse=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const pos=[],norm=[],uv=[],color=[],v=new THREE.Vector3(),n=new THREE.Vector3();
  for(const {mesh,edge,material} of parts){
    const transform=new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
    const normalMatrix=new THREE.Matrix3().getNormalMatrix(transform);
    const a=mesh.geometry.attributes,c=material.color;
    for(const {start,count} of edge)for(let i=start;i<start+count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(transform);
      n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normalMatrix);
      pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z);
      uv.push(a.uv.getX(i),a.uv.getY(i));color.push(c.r,c.g,c.b);
    }
  }
  const g=new THREE.BufferGeometry();
  for(const [key,arr,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new THREE.Float32BufferAttribute(arr,size));
  g.computeBoundingSphere();
  const material=cloneMaterial(first);material.color.setRGB(1,1,1);material.vertexColors=true;
  const mesh=new THREE.Mesh(g,material);mesh.name='unfolded-edge-batch';mesh.receiveShadow=true;
  return {parts,mesh};
}

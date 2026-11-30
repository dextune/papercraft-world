import {compactIndexGroups} from '../geometry/material-groups.js';

// Only opaque depth-writing material arrays can be reordered. If any mesh
// sharing a geometry uses transparency, unusual blending or a partial draw
// range, preserve the original geometry. This does not merge moving objects.
function safeMaterial(m){
 return m && !m.transparent && m.depthWrite && m.depthTest && m.blending===1 &&
   !m.stencilWrite && !m.polygonOffset && !(m.transmission>0);
}
export function compactDrawGroups(scene){
 const usage=new Map();
 scene.traverse(o=>{
   if(!o.isMesh||!o.geometry?.index||!o.geometry.groups.length)return;
   const g=o.geometry,arr=Array.isArray(o.material)?o.material:[o.material];
   let entry=usage.get(g);if(!entry){entry={meshes:[],safe:true};usage.set(g,entry);}
   entry.meshes.push(o);
   if(!arr.every(safeMaterial))entry.safe=false;
   if(Array.isArray(o.material)&&g.groups.some(x=>!arr[x.materialIndex]))entry.safe=false;
 });
 let geometries=0,groupsBefore=0,groupsAfter=0,meshGroupsSaved=0;
 for(const [g,{meshes,safe}] of usage){
   if(!safe||!meshes.some(m=>Array.isArray(m.material)))continue;
   const old=g.groups.length,packed=compactIndexGroups(g.index.array,g.groups,g.drawRange);
   if(!packed)continue;
   // Retain the existing BufferAttribute (index type, usage, and ownership).
   g.index.array.set(packed.index);g.index.needsUpdate=true;g.clearGroups();
   for(const part of packed.groups)g.addGroup(part.start,part.count,part.materialIndex);
   geometries++;groupsBefore+=old;groupsAfter+=packed.groups.length;
   meshGroupsSaved+=(old-packed.groups.length)*meshes.filter(m=>Array.isArray(m.material)).length;
 }
 return {geometries,groupsBefore,groupsAfter,meshGroupsSaved};
}

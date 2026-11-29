import * as THREE from 'three';
import {mergeNonIndexed} from '../../shared/geometry/merge.js';
import {freightSchedule} from '../../systems/transport/freight-schedule.js';

const CROP_COLOR={wheat:'#d9bd70',barley:'#bb985c',vegetables:'#82964f',cabbage:'#95aa68',potatoes:'#a2825c',olive:'#748051',vineyard:'#846b87'};
// Single vertex-coloured paper geometry per cart, and one separately tinted cargo
// instance. The body, wheels and operator fit the planner's .35u footprint.
function makeGeometry(){
 const parts=[],colors=[];
 const add=(g,c,x,y,z)=>{g.translate(x,y,z);parts.push(g);colors.push(new THREE.Color(c));};
 const box=(w,h,d,c,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z);
 box(.33,.07,.36,'#99774e',0,.18,.06);
 box(.34,.14,.035,'#76553a',0,.26,.22);
 for(const s of [-1,1]){
   box(.035,.13,.36,'#b29568',s*.158,.26,.06);
   const wheel=new THREE.CylinderGeometry(.115,.115,.048,10);wheel.rotateZ(Math.PI/2);add(wheel,'#5d4634',s*.19,.115,.05);
   const hub=new THREE.CylinderGeometry(.047,.047,.052,8);hub.rotateZ(Math.PI/2);add(hub,'#d4b687',s*.19,.115,.05);
 }
 box(.20,.035,.035,'#79593c',0,.41,-.16); // transverse push handle
 // Small standing operator cut from angular cardstock; no additional resident entity.
 box(.18,.28,.09,'#87916d',0,.47,-.235);
 box(.13,.14,.10,'#d8b48d',0,.68,-.235);
 box(.18,.04,.13,'#655e43',0,.76,-.235);
 for(const s of [-1,1]){
   box(.065,.28,.07,'#554c40',s*.048,.15,-.235);
   box(.045,.045,.14,'#87916d',s*.09,.41,-.17);
 }
 const g=mergeNonIndexed(parts),color=[];
 for(let i=0;i<parts.length;i++){
   const n=parts[i].index?.count??parts[i].attributes.position.count,c=colors[i];
   for(let j=0;j<n;j++)color.push(c.r,c.g,c.b);
   parts[i].dispose();
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i),p.getZ(i))>.35+1e-6)throw new Error('Freight model exceeds audited radius');
 return g;
}
export function renderFreight(H,deliveries){
 if(!deliveries.length)return {meshCount:0,batched:0};
 const body=new THREE.InstancedMesh(makeGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),deliveries.length);
 const cargo=new THREE.InstancedMesh(new THREE.BoxGeometry(.23,.14,.22).translate(0,.32,.06),new THREE.MeshStandardMaterial({roughness:1}),deliveries.length);
 body.name='living-freight-carts';cargo.name='living-freight-cargo';
 // Tiny models do not need an independent shadow pass. One batch per geometry.
 for(const m of [body,cargo]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);H.scene.add(m);}
 const schedules=deliveries.map(d=>freightSchedule(d.route,d.phase));
 const mat=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0);
 deliveries.forEach((d,i)=>cargo.setColorAt(i,new THREE.Color(CROP_COLOR[d.cargo]||'#c5a775')));
 cargo.instanceColor.needsUpdate=true;
 function update(t){
   for(let i=0;i<schedules.length;i++){
     const pose=schedules[i](t);p.set(pose.x,.012,pose.z);q.setFromAxisAngle(axis,pose.yaw);scale.setScalar(1);
     mat.compose(p,q,scale);body.setMatrixAt(i,mat);
     if(!pose.loaded){scale.setScalar(0);mat.compose(p,q,scale);}
     cargo.setMatrixAt(i,mat);
   }
   body.instanceMatrix.needsUpdate=true;cargo.instanceMatrix.needsUpdate=true;
 }
 update(0);
 H.onStep(t=>update(t));H.onRestart(()=>update(0));
 return {meshCount:2,batched:deliveries.length};
}

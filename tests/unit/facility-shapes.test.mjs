import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FACILITY_SHAPES,facilityFaces} from '../../app/src/assets/buildings/facility-shapes.js';
import {PROFILES} from '../../app/src/world/data/settlement-profiles.js';

test('all planned facility types have distinct, finite local silhouettes inside their registered footprints',()=>{
 const types=new Set(PROFILES.flatMap(p=>p.facilities)),signatures=new Set();
 assert.equal(types.size,17);
 for(const type of types){
   assert.ok(FACILITY_SHAPES[type]);
   for(const [w,d] of [[1.7,1.05],[2.45,2.25],[3.25,3]]){
     const faces=facilityFaces({type,w,d});
     assert.ok(faces.length>=8);
     for(const {part,points} of faces){
       assert.ok(['front','side','gable','roof','edge'].includes(part));
       assert.ok(points.length===3||points.length===4);
       for(const [x,y,z] of points){
         assert.ok([x,y,z].every(Number.isFinite));
         assert.ok(Math.abs(x)<=w/2+1e-9&&Math.abs(z)<=d/2+1e-9&&y>=0, type+' outside footprint');
       }
       // Each emitted triangle must have a nonzero 3D area.
       const area=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);};
       assert.ok(area(...points.slice(0,3))>1e-8,type+' degenerate face');
       if(points.length===4)assert.ok(area(points[0],points[2],points[3])>1e-8,type+' degenerate quad');
     }
     if(w===3.25)signatures.add(JSON.stringify(faces));
   }
 }
 assert.equal(signatures.size,types.size);
 assert.equal(facilityFaces({type:'house',w:2,d:2}),null);
});

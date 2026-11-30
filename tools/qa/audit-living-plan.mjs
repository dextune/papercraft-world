// Audit the actual browser-generated plan, not an independently regenerated fixture.
// Usage: node tools/qa/audit-living-plan.mjs /path/to/browser-result.json
import {readFileSync} from 'node:fs';
import {originalFieldCells,cultivatedCells} from '../../app/src/world/field-expansion.js';
import {landClass} from '../../app/src/world/development-mask.js';
const input=JSON.parse(readFileSync(process.argv[2],'utf8'));
const plan=input.plan??input;
const {buildings,farms,residents}=plan;
const parcels=[...buildings.map(b=>({id:b.id,...b.parcel})),...farms];
const pieces=parcels.flatMap(p=>{const cells=cultivatedCells(p);return cells?cells.map(([x,z])=>({id:p.id,x,z,w:1,d:1})): [p];});
const invalidFieldShapes=[];
for(const f of farms.filter(f=>f.cells)){
 const set=new Set(f.cells.map(p=>p.join(':'))),seen=new Set(),q=[f.cells[0]];
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=x+':'+z;if(seen.has(k))continue;seen.add(k);
 for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])if(set.has(a+':'+b)&&!seen.has(a+':'+b))q.push([a,b]);}
 if(set.size!==f.cells.length||seen.size!==set.size||f.area!==set.size||set.size<6||!set.has(f.workPoint?.join(':'))||Math.abs(f.gate[0]-f.workPoint[0])+Math.abs(f.gate[1]-f.workPoint[1])!==1)invalidFieldShapes.push(f.id);
}
const invalidFieldExtensions=[];
for(const f of farms.filter(f=>f.extensionCells?.length)){
 const original=originalFieldCells(f),combined=cultivatedCells(f);
 if(!original||!combined||!f.workerId){invalidFieldExtensions.push(f.id);continue;}
 const keys=new Set(combined.map(p=>p.join(':'))),seen=new Set(),q=[original[0]];
 for(let i=0;i<q.length;i++){
   const [x,z]=q[i],k=x+':'+z;if(seen.has(k))continue;seen.add(k);
   for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])if(keys.has(a+':'+b)&&!seen.has(a+':'+b))q.push([a,b]);
 }
 if(keys.size!==combined.length||seen.size!==keys.size||f.extensionCells.length>Math.min(32,original.length)||
    f.extensionCells.some(([x,z])=>!Number.isInteger(x-.5)||!Number.isInteger(z-.5)||Math.min(...original.map(([a,b])=>Math.abs(x-a)+Math.abs(z-b)))>5))
   invalidFieldExtensions.push(f.id);
}
const footprints=buildings.map(b=>({...b,w:Math.abs(Math.sin(b.yaw))>.5?b.d:b.w,d:Math.abs(Math.sin(b.yaw))>.5?b.w:b.d}));
const houses=new Set(buildings.filter(b=>b.type==='house').map(b=>b.id));
const jobs=new Set([...buildings.filter(b=>b.type!=='house'),...farms].map(b=>b.id));
const terrain=[],overlaps=[],references=[],crossings=[];
for(const a of pieces){
 for(const dx of [-.5,0,.5])for(const dz of [-.5,0,.5]){
   const x=a.x+dx*a.w,z=a.z+dz*a.d;
   if(landClass(x,z)!=='developable')terrain.push({id:a.id,x,z});
 }
}
for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){
 const a=pieces[i],b=pieces[j];
 if(Math.abs(a.x-b.x)<(a.w+b.w)/2-1e-8&&Math.abs(a.z-b.z)<(a.d+b.d)/2-1e-8)overlaps.push([a.id,b.id]);
}
for(const r of residents){
 if(!houses.has(r.homeId)||!jobs.has(r.jobId)||r.route.length<2)references.push(r.id);
 for(let i=1;i<r.route.length;i++){
   const a=r.route[i-1],b=r.route[i],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.25));
   for(let j=0;j<=n;j++){
     const u=j/n,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
     const hit=footprints.find(f=>f.id!==r.homeId&&f.id!==r.jobId&&Math.abs(x-f.x)<f.w/2-.05&&Math.abs(z-f.z)<f.d/2-.05);
     if(hit){crossings.push({resident:r.id,building:hit.id,x,z});break;}
   }
 }
}
const result={parcels:parcels.length,residents:residents.length,terrainViolations:terrain,parcelOverlaps:overlaps,invalidFieldShapes,invalidFieldExtensions,invalidResidentReferences:references,sampledOtherNewBuildingCrossings:crossings};
console.log(JSON.stringify(result,null,2));
if(invalidFieldShapes.length||invalidFieldExtensions.length||terrain.length||overlaps.length||references.length||crossings.length)process.exitCode=1;

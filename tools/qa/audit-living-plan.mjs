// Audit the actual browser-generated plan, not an independently regenerated fixture.
// Usage: node tools/qa/audit-living-plan.mjs /path/to/browser-result.json
import {readFileSync} from 'node:fs';
import {landClass} from '../../app/src/world/development-mask.js';
const input=JSON.parse(readFileSync(process.argv[2],'utf8'));
const plan=input.plan??input;
const {buildings,farms,residents}=plan;
const parcels=[...buildings.map(b=>({id:b.id,...b.parcel})),...farms];
const footprints=buildings.map(b=>({...b,w:Math.abs(Math.sin(b.yaw))>.5?b.d:b.w,d:Math.abs(Math.sin(b.yaw))>.5?b.w:b.d}));
const houses=new Set(buildings.filter(b=>b.type==='house').map(b=>b.id));
const jobs=new Set([...buildings.filter(b=>b.type!=='house'),...farms].map(b=>b.id));
const terrain=[],overlaps=[],references=[],crossings=[];
for(const a of parcels){
 for(const dx of [-.5,0,.5])for(const dz of [-.5,0,.5]){
   const x=a.x+dx*a.w,z=a.z+dz*a.d;
   if(landClass(x,z)!=='developable')terrain.push({id:a.id,x,z});
 }
}
for(let i=0;i<parcels.length;i++)for(let j=i+1;j<parcels.length;j++){
 const a=parcels[i],b=parcels[j];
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
const result={parcels:parcels.length,residents:residents.length,terrainViolations:terrain,parcelOverlaps:overlaps,invalidResidentReferences:references,sampledOtherNewBuildingCrossings:crossings};
console.log(JSON.stringify(result,null,2));
if(terrain.length||overlaps.length||references.length||crossings.length)process.exitCode=1;

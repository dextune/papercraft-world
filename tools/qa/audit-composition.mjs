import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const EPS=1e-7;
const axisDistance=(angle)=>Math.abs(Math.sin(2*angle));
const round=n=>Math.round(n*1000)/1000;
// Diagnostic only: measures building orientations and local frontage alignment,
// not subjective art quality. Distances are world units, yaw comparisons ignore
// 180° reversal because parallel street facades still repeat.
export function auditComposition(plan,{neighborRadius=12,rowTolerance=.15}={}){
 const regions=new Map(),districts=new Map(plan.districts.map(d=>[d.id,d]));
 for(const b of plan.buildings){
  const d=districts.get(b.districtId);
  if(!d)throw new Error('Unknown district: '+b.districtId);
  if(![b.x,b.z,b.yaw].every(Number.isFinite))throw new Error('Invalid pose: '+b.id);
  if(!regions.has(d.region))regions.set(d.region,[]);
  regions.get(d.region).push(b);
 }
 const out={settings:{neighborRadius,rowTolerance},regions:{}};
 for(const [region,buildings] of regions){
  const homes=buildings.filter(b=>b.type==='house'),facilities=buildings.filter(b=>b.type!=='house');
  let axisAligned=0,nearestPairs=0,parallelPairs=0,alignedPairs=0;
  const nearestDistances=[],facilityDistances=[];
  for(const b of buildings){
   if(axisDistance(b.yaw)<EPS)axisAligned++;
   let nearest=null,dist=Infinity;
   for(const a of buildings){
    if(a===b||a.districtId!==b.districtId)continue;
    const d=Math.hypot(a.x-b.x,a.z-b.z);
    if(d<dist-EPS||(Math.abs(d-dist)<EPS&&a.id<(nearest?.id??''))){nearest=a;dist=d;}
   }
   if(nearest&&dist<=neighborRadius){
    nearestPairs++;nearestDistances.push(dist);
    if(Math.abs(Math.sin(nearest.yaw-b.yaw))<EPS)parallelPairs++;
    const dx=nearest.x-b.x,dz=nearest.z-b.z;
    if(Math.abs(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))<=rowTolerance)alignedPairs++;
   }
  }
  for(const b of homes){
   const distances=facilities.filter(a=>a.districtId===b.districtId).map(a=>Math.hypot(a.x-b.x,a.z-b.z));
   if(distances.length)facilityDistances.push(Math.min(...distances));
  }
  const median=a=>{if(!a.length)return null;const s=[...a].sort((a,b)=>a-b),i=Math.floor(s.length/2);return round(s.length%2?s[i]:(s[i-1]+s[i])/2);};
  out.regions[region]={buildings:buildings.length,homes:homes.length,facilities:facilities.length,
   facilityTypes:[...new Set(facilities.map(b=>b.type))].sort(),axisAligned,nearestPairs,parallelPairs,alignedPairs,
   medianNeighborDistance:median(nearestDistances),homesWithLocalFacility:facilityDistances.length,
   medianLocalFacilityDistance:median(facilityDistances)};
 }
 return out;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const raw=JSON.parse(readFileSync(process.argv[2],'utf8'));
 console.log(JSON.stringify(auditComposition(raw.plan??raw),null,2));
}

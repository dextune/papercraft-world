import {CELL} from './occupancy.js';
import {roadDistanceField,simplifyOrthogonal} from './road-network.js';
import {destinationField} from './roadside-infill.js';
import {PROFILES} from './data/settlement-profiles.js';

const DIR=[[0,1],[1,0],[0,-1],[-1,0]];
// A two-cell-wide, three-cell-deep parcel. It fits genuinely narrow sites that
// the earlier square parcel planner cannot use, without relaxing legacy/water clearance.
export function findCompactSite(grid,profile,districts,field,maxDistance=18,{shapes=[[2,3]],maxRadius=32,allowUnassigned=false}={}){
 const [x0,x1,z0,z1]=profile.bounds;let best=null;
 for(const [width,depth] of shapes)for(const [dx,dz] of DIR){
   const w=dx?depth:width,d=dx?width:depth;
   const firstX=Math.ceil(x0-w/2)+w/2,firstZ=Math.ceil(z0-d/2)+d/2;
   for(let z=firstZ;z+d/2<=z1;z++)for(let x=firstX;x+w/2<=x1;x++){
     const parcel={x,z,w,d};if(!grid.canPlace(parcel))continue;
     let district=null,d2=Infinity;
     for(const a of districts){const dd=(a.x-x)**2+(a.z-z)**2;if(dd<d2){district=a;d2=dd;}}
     if((!district&&!allowUnassigned)||(district&&d2>maxRadius*maxRadius))continue;
     const gate=[x+(depth/2+.5)*dx,z+(depth/2+.5)*dz],distance=field.distance(...gate);
     if(!Number.isFinite(distance)||distance>maxDistance)continue;
     const score=30+(width*depth-6)*1.4-distance*.9-(district?Math.sqrt(d2)*.18:0);
     if(best&&score<=best.score)continue;
     const route=field.route(...gate);
     if(!route||route.some(([a,b])=>Math.abs(a-x)<w/2+.34&&Math.abs(b-z)<d/2+.34))continue;
     best={parcel,gate,route,district,yaw:Math.atan2(dx,dz),score,width,depth};
   }
 }
 return best;
}
export function planCompactParcels(grid,plan,{limit=64,perRegion=12,margin=0,maxDistance=18,maxRadius=32,shapes=[[2,3]],allowNewDistrict=false,label='compact'}={}){
 const newDistricts=[];

 const added=[],pending=[],regionCounts={};
 // Prioritize underserved land. Round robin avoids spending the entire budget in one region.
 const order=['north','south','pilgrim','port','southeast','central','west','desert-gate'];
 const blocked=new Set();
 while(added.length<limit){
   let progress=false;
   for(const name of order){
     if(added.length>=limit)break;
     if(blocked.has(name)||(regionCounts[name]||0)>=perRegion)continue;
     const base=PROFILES.find(p=>p.id===name),profile={...base,bounds:base.bounds.map((v,i)=>v+(i%2?margin:-margin))};
     const districts=plan.districts.filter(d=>d.region===name);
     if(!districts.length&&!allowNewDistrict){blocked.add(name);continue;}
     const field=roadDistanceField(grid,maxDistance),site=findCompactSite(grid,profile,districts,field,maxDistance,{shapes,maxRadius,allowUnassigned:allowNewDistrict});
     if(!site){blocked.add(name);continue;}
     const {parcel:p,yaw,gate,route,width,depth}=site;
     let district=site.district;
     if(!district){
       district={id:name+'-frontier',region:name,style:profile.style,x:p.x,z:p.z,compact:true,outpost:true,roads:[],buildings:[],residents:[]};
       plan.districts.push(district);newDistricts.push(district);
     }
     const idx=district.buildings.length;
     const facility=idx%4===0||!district.buildings.some(b=>b.type!=='house');
     const type=facility?profile.facilities[idx%profile.facilities.length]:'house';
     const w=Math.min(width-.3,facility?3.25:2.9),d=Math.min(depth-(facility?.95:.7),facility?3.0:2.8);
     const entrance=[p.x+Math.sin(yaw)*(d/2+.15),p.z+Math.cos(yaw)*(d/2+.15)];
     const b={id:district.id+'-'+label+'-'+(idx+1),districtId:district.id,type,style:profile.style,x:p.x,z:p.z,w,d,yaw,entrance,road:gate,variant:idx%3,parcel:p,compactParcel:true};
     grid.reserve(p,CELL.GARDEN,{id:b.id+'-parcel'});
     const swap=Math.abs(Math.sin(yaw))>.5;
     grid.reserve({x:p.x,z:p.z,w:swap?d:w,d:swap?w:d},CELL.BUILDING,{id:b.id,overwrite:true});
     grid.reserveLine(route,CELL.ROAD,.72);
     district.roads.push(simplifyOrthogonal(route));district.buildings.push(b);plan.buildings.push(b);added.push(b);
     if(!facility)pending.push({b,district});
     regionCounts[name]=(regionCounts[name]||0)+1;progress=true;
   }
   if(!progress)break;
 }
 // Use real road connectivity. An isolated group gets a local workshop if needed.
 let jobs=destinationField(grid,plan.buildings.filter(b=>b.type!=='house')),workshops=0;
 for(const {b} of pending)if(!jobs.find(b.road)){
   b.type='workshop';workshops++;jobs=destinationField(grid,plan.buildings.filter(b=>b.type!=='house'));
 }
 let residents=0;
 for(const {b,district} of pending){
   if(b.type!=='house')continue;
   const job=jobs.find(b.road);if(!job)throw new Error('Compact home without connected job: '+b.id);
   for(let i=0;i<3;i++){
     const r={id:b.id+'-r'+i,homeId:b.id,jobId:job.target.id,districtId:district.id,kind:i===0?'merchant':i===2?'child':'town',
       route:[b.entrance,b.road,...job.route,job.target.road,job.target.entrance],phase:(i*.31+b.x*.031+b.z*.017+10)%1};
     plan.residents.push(r);district.residents.push(r);residents++;
   }
 }
 for(const d of newDistricts)if(d.buildings.length>=3)d.outpost=false;
 const stats={buildings:added.length,houses:added.filter(b=>b.type==='house').length,facilities:added.filter(b=>b.type!=='house').length,residents,workshops,regionCounts,newDistricts:newDistricts.filter(d=>!d.outpost).length,outposts:newDistricts.filter(d=>d.outpost).length};
 if(label==='compact')plan.compactParcels=stats;else if(label==='frontier')plan.frontierParcels=stats;
 plan.after=grid.report();return stats;
}

import {CELL} from './occupancy.js';
import {roadDistanceField,simplifyOrthogonal} from './road-network.js';
import {PROFILES} from './data/settlement-profiles.js';

const PLOT=3, DIRECTIONS=[[0,1],[1,0],[0,-1],[-1,0]];
const QUOTAS={central:20,port:18,west:20,north:14,south:18,pilgrim:14,'desert-gate':15,southeast:15};

// Multi-source graph traversal for residents: only registered ROAD cells, never undeveloped land.
export function destinationField(grid,targets){
 const n=grid.cells.length,dist=new Int32Array(n).fill(-1),owner=new Int32Array(n).fill(-1),parent=new Int32Array(n).fill(-1),queue=new Int32Array(n);
 let head=0,tail=0;
 for(let j=0;j<targets.length;j++){
   const i=grid.index(...targets[j].road);if(i<0||!grid.safe[i]||grid.cells[i]!==CELL.ROAD||dist[i]>=0)continue;
   dist[i]=0;owner[i]=j;parent[i]=i;queue[tail++]=i;
 }
 while(head<tail){
   const i=queue[head++],x=i%grid.w,z=Math.floor(i/grid.w);
   for(const [dx,dz] of DIRECTIONS){const nx=x+dx,nz=z+dz;if(nx<0||nx>=grid.w||nz<0||nz>=grid.h)continue;
     const k=nz*grid.w+nx;if(dist[k]>=0||!grid.safe[k]||grid.cells[k]!==CELL.ROAD)continue;
     dist[k]=dist[i]+1;owner[k]=owner[i];parent[k]=i;queue[tail++]=k;}
 }
 return {find(point){
   let i=grid.index(...point);if(i<0||owner[i]<0)return null;
   const target=targets[owner[i]],distance=dist[i]*grid.step,route=[];
   while(true){route.push(grid.center(i));if(parent[i]===i)break;i=parent[i];}
   return {target,distance,route:simplifyOrthogonal(route)};
 }};
}
function candidateList(grid,profile,districts,field,{maxAccess=10,maxRadius=22,topOnly=false}={}){
 const [x0,x1,z0,z1]=profile.bounds,candidates=[];let winner=null;
 for(let z=z0+1.5;z<z1-1;z++)for(let x=x0+1.5;x<x1-1;x++){
   const parcel={x,z,w:PLOT,d:PLOT};if(!grid.canPlace(parcel))continue;
   let district=null,nearest=Infinity;
   for(const d of districts){const dd=(d.x-x)**2+(d.z-z)**2;if(dd<nearest){nearest=dd;district=d;}}
   if(district&&nearest>maxRadius*maxRadius)continue;
   const penalty=district?Math.sqrt(nearest)*.24:0;
   let best=null;
   for(const [dx,dz] of DIRECTIONS){
     const gate=[x+dx*2,z+dz*2],d=field.distance(...gate);
     if(d>maxAccess)continue;
     const score=30-d*.9-penalty;
     // Only materialize a path if it can beat the incumbent. Iteration order resolves ties.
     if((topOnly&&winner&&score<=winner.score)||(best&&score<=best.score))continue;
     const route=field.route(...gate);
     if(!route||route.some(([rx,rz])=>Math.abs(rx-x)<1.86&&Math.abs(rz-z)<1.86))continue;
     best={parcel,gate,route,yaw:Math.atan2(dx,dz),district,score};
   }
   if(best){if(topOnly){if(!winner||best.score>winner.score)winner=best;}else candidates.push(best);}
 }
 if(topOnly)return winner?[winner]:[];
 candidates.sort((a,b)=>b.score-a.score||a.parcel.z-b.parcel.z||a.parcel.x-b.parcel.x);
 return candidates;
}

export function planRoadsideInfill(grid,plan,{maxAdditional=125}={}){
 const before=plan.buildings.length,newBuildings=[],newDistricts=[];
 const pending=[];
 for(const profile of PROFILES){
   const districts=plan.districts.filter(d=>d.region===profile.id);
   const quota=QUOTAS[profile.id]||12;
   let added=0;
   // Missing regions may create a small cluster; avoid claiming a one-house outpost as a settlement.
   if(!districts.length){
     const field=roadDistanceField(grid,10),choices=candidateList(grid,profile,[],field);
     const anchor=choices.find(c=>choices.filter(p=>Math.hypot(p.parcel.x-c.parcel.x,p.parcel.z-c.parcel.z)<9&&
        (Math.abs(p.parcel.x-c.parcel.x)>=3||Math.abs(p.parcel.z-c.parcel.z)>=3)).length>=3);
     if(anchor){
       const d={id:profile.id+'-infill',region:profile.id,style:profile.style,x:anchor.parcel.x,z:anchor.parcel.z,compact:true,infill:true,roads:[],buildings:[],residents:[]};
       districts.push(d);newDistricts.push(d);
     }
   }
   while(added<quota&&newBuildings.length<maxAdditional){
     if(!districts.length)break;
     const field=roadDistanceField(grid,10);
     const c=candidateList(grid,profile,districts,field,{maxAccess:10,maxRadius:districts[0]?.infill?13:24,topOnly:true})[0];
     if(!c)break;
     const d=c.district,idx=d.buildings.length,facility=idx%4===0||!d.buildings.some(b=>b.type!=='house');
     const type=facility?profile.facilities[(added+idx)%profile.facilities.length]:'house';
     const w=facility?2.5:2.3,depth=facility?2.2:2.1,p=c.parcel,yaw=c.yaw;
     const entrance=[p.x+Math.sin(yaw)*(depth/2+.14),p.z+Math.cos(yaw)*(depth/2+.14)];
     const b={id:d.id+'-infill-'+(idx+1),districtId:d.id,type,style:profile.style,x:p.x,z:p.z,w,d:depth,yaw,entrance,road:c.gate,variant:idx%3,parcel:p,infill:true};
     grid.reserve(p,CELL.GARDEN,{id:b.id+'-parcel'});
     const swap=Math.abs(Math.sin(yaw))>.5;
     grid.reserve({x:p.x,z:p.z,w:swap?depth:w,d:swap?w:depth},CELL.BUILDING,{id:b.id,overwrite:true});
     const path=simplifyOrthogonal(c.route);grid.reserveLine(c.route,CELL.ROAD,.72);
     d.roads.push(path);d.buildings.push(b);plan.buildings.push(b);newBuildings.push(b);added++;
     if(b.type==='house')pending.push({b,d});
   }
 }
 for(const d of newDistricts){if(d.buildings.length>=3)plan.districts.push(d);else if(d.buildings.length) {d.outpost=true;plan.districts.push(d);}}
 let jobs=destinationField(grid,plan.buildings.filter(b=>b.type!=='house'));
 // A disconnected original road component must have its own workplace, not a fake commuter.
 let localWorkplaces=0;
 for(const {b} of pending)if(!jobs.find(b.road)){
   b.type='workshop';localWorkplaces++;jobs=destinationField(grid,plan.buildings.filter(b=>b.type!=='house'));
 }
 let noJob=0;
 for(const {b,d} of pending){
   if(b.type!=='house')continue;
   const job=jobs.find(b.road);if(!job){noJob++;continue;}
   for(let i=0;i<3;i++){
     const r={id:b.id+'-r'+i,homeId:b.id,jobId:job.target.id,districtId:d.id,kind:i===0?'merchant':i===2?'child':'town',
        route:[b.entrance,b.road,...job.route,job.target.road,job.target.entrance],phase:(i*.31+b.x*.031+b.z*.017+10)%1};
     plan.residents.push(r);d.residents.push(r);
   }
 }
 plan.infill={buildings:plan.buildings.length-before,houses:newBuildings.filter(b=>b.type==='house').length,facilities:newBuildings.filter(b=>b.type!=='house').length,noJob,localWorkplaces,newDistricts:newDistricts.filter(d=>d.buildings.length>=3).length};
 plan.after=grid.report();return plan.infill;
}

// Allocate a real household member to the nearest reachable crop plot.
// Residents keep their home IDs; fields become actual workplaces, not decorative extras.
export function assignFarmWorkers(grid,plan,{preserve=false}={}){
 const assigned=preserve?new Set(plan.farms.map(f=>f.workerId).filter(Boolean)):new Set();
 const adults=new Map();
 for(const r of plan.residents)if(r.kind!=='child'&&!assigned.has(r.id)){if(!adults.has(r.homeId))adults.set(r.homeId,[]);adults.get(r.homeId).push(r);}
 let homes=plan.buildings.filter(b=>b.type==='house'&&adults.has(b.id)),field=destinationField(grid,homes),workers=assigned.size;
 for(const farm of plan.farms||[]){
   if(preserve&&farm.workerId)continue;
   const found=field.find(farm.gate);if(!found)continue;
   const r=adults.get(found.target.id)?.shift();
   if(!r)continue;
   const home=found.target,dx=farm.x-farm.gate[0],dz=farm.z-farm.gate[1],L=Math.hypot(dx,dz)||1;
   farm.workPoint=farm.workPoint??[farm.gate[0]+dx/L*.55,farm.gate[1]+dz/L*.55];farm.workerId=r.id;
   r.jobId=farm.id;r.kind='herder';r.route=[home.entrance,home.road,...found.route.slice().reverse(),farm.gate,farm.workPoint];
   workers++;if(!adults.get(home.id).length){homes=homes.filter(h=>h.id!==home.id);field=destinationField(grid,homes);}
 }
 return workers;
}

import {CELL} from './occupancy.js';
import {destinationField} from './roadside-infill.js';
import {freightSchedule,freightSamples,freightConflict,freightTrack,freightPhaseOffset,freightTracksMayConflict,freightTrackConflict,FREIGHT_PERIOD,FREIGHT_SAMPLE} from '../systems/transport/freight-schedule.js';

const GRAIN=new Set(['wheat','barley']);
const RECEIVERS=new Set(['market','warehouse','barn','mill','bakery','inn','caravanserai']);
function receiverRank(farm,b){
 if(GRAIN.has(farm.crop))return ['mill','barn','warehouse','bakery','market','inn','caravanserai'].indexOf(b.type);
 return ['market','warehouse','inn','barn','caravanserai','bakery','mill'].indexOf(b.type);
}
// Safe, orthogonal road centers only; no turns across a building parcel or water.
// The source and destination are loading points on their registered access roads.
export function planFreight(grid,plan,{limit=40,maxDistance=64,minDistance=4,existing=[]}={}){
 const targets=plan.buildings.filter(b=>RECEIVERS.has(b.type));
 const fields=targets.map(b=>destinationField(grid,[b]));
 const candidates=[];
 for(const farm of plan.farms){
   if(!farm.workerId)continue;
   const options=[];
   for(let i=0;i<targets.length;i++){
     const result=fields[i].find(farm.gate);
     if(!result||result.distance<minDistance||result.distance>maxDistance)continue;
     options.push({farm,target:targets[i],route:result.route,distance:result.distance,score:result.distance+receiverRank(farm,targets[i])*1.7});
   }
   options.sort((a,b)=>a.score-b.score||a.target.id.localeCompare(b.target.id));
   if(options.length)candidates.push({farm,options});
 }
 // Serve the constrained farms first, with deterministic ties.
 candidates.sort((a,b)=>a.options.length-b.options.length||a.options[0].score-b.options[0].score||a.farm.id.localeCompare(b.farm.id));
 // Optional additive pass: retain previously verified deliveries and phases.
 const deliveries=existing.slice(),tracks=existing.map(d=>{const track=freightTrack(d.route);return {track,offset:freightPhaseOffset(track,d.phase)};});
 const reserved=new Set(existing.map(d=>d.route[0].join(':'))),served=new Set(existing.map(d=>d.originId)),skipped=[];
 for(const {farm,options} of candidates){
   if(deliveries.length>=limit)break;
   if(served.has(farm.id))continue;
   let accepted=false;
   for(const o of options){
     const first=o.route[0].join(':');
     // Receivers can be reused if their unloading windows and entire routes do not conflict.
     if(reserved.has(first))continue;
     const track=freightTrack(o.route);
     const nearby=tracks.filter(a=>freightTracksMayConflict(a.track,track));
     for(let p=0;p<FREIGHT_PERIOD;p+=4){
       // Sample exact fixed-clock motion, including stationary loading/unloading.
       const phase=(p+deliveries.length*13)%FREIGHT_PERIOD;
       const offset=freightPhaseOffset(track,phase);
       if(nearby.some(a=>freightTrackConflict(a.track,a.offset,track,offset)))continue;
       deliveries.push({id:'freight-'+farm.id,originId:farm.id,destinationId:o.target.id,cargo:farm.crop,route:o.route,distance:o.distance,phase});
       tracks.push({track,offset});reserved.add(first);accepted=true;break;
     }
     if(accepted)break;
   }
   if(!accepted)skipped.push(farm.id);
 }
 plan.freight=deliveries;
 return {vehicles:deliveries.length,eligibleFarms:candidates.length,unservedFarms:plan.farms.length-deliveries.length,receivers:new Set(deliveries.map(d=>d.destinationId)).size,routeDistance:deliveries.reduce((s,d)=>s+d.distance,0),period:FREIGHT_PERIOD,sampleStep:FREIGHT_SAMPLE,skipped};
}

export function auditFreight(grid,plan){
 const problems=[],samples=[],farms=new Map(plan.farms.map(f=>[f.id,f])),buildings=new Map(plan.buildings.map(b=>[b.id,b]));
 const ids=new Set(),origins=new Set();
 for(const d of plan.freight||[]){
   const f=farms.get(d.originId),b=buildings.get(d.destinationId);
   if(ids.has(d.id)||origins.has(d.originId)||!f||!b||!RECEIVERS.has(b.type)||d.cargo!==f.crop||grid.index(...d.route[0])!==grid.index(...f.gate)||grid.index(...d.route.at(-1))!==grid.index(...b.road)){problems.push(d.id+':reference');continue;}
   ids.add(d.id);origins.add(d.originId);
   for(let k=1;k<d.route.length;k++){
     const a=d.route[k-1],c=d.route[k],dx=c[0]-a[0],dz=c[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/.2);
     if(dx&&dz)problems.push(d.id+':diagonal');
     for(let j=0;j<=n;j++){
       const x=a[0]+dx*j/n,z=a[1]+dz*j/n;
       for(const [ox,oz] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35],[.247,.247],[-.247,.247],[.247,-.247],[-.247,-.247]]){
         const i=grid.index(x+ox,z+oz);
         if(i<0||!grid.safe[i]||grid.cells[i]!==CELL.ROAD){problems.push(d.id+':clearance');break;}
       }
     }
   }
   const s=freightSamples(freightSchedule(d.route,d.phase));
   if(samples.some(a=>freightConflict(a,s)))problems.push(d.id+':spacing');
   samples.push(s);
 }
 return [...new Set(problems)];
}

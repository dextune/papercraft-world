import {CELL} from './occupancy.js';
import {roadDistanceField,simplifyOrthogonal} from './road-network.js';
import {PROFILES} from './data/settlement-profiles.js';

const CROPS={central:'vegetables',port:'cabbage',west:'barley',north:'potatoes',south:'vegetables',pilgrim:'olive','desert-gate':'olive',southeast:'vineyard'};
export function planMarketGardens(grid,plan,{maxFields=48,perRegion=5,margin=0,maxDistance=15,maxRadius=27,shapes=[[4,3],[3,4],[3,2],[2,3]],record=true}={}){
 const added=[],counts={};
 const order=['south','north','pilgrim','southeast','port','central','west','desert-gate'];
 for(const region of order){
   const profile=PROFILES.find(p=>p.id===region),[x0,x1,z0,z1]=profile.bounds.map((v,i)=>v+(i%2?margin:-margin));
   const districts=plan.districts.filter(d=>d.region===region);
   if(!districts.length)continue;
   for(let n=0;n<perRegion&&plan.farms.length<maxFields;n++){
     const field=roadDistanceField(grid,maxDistance);let best=null;
     for(const [w,d] of shapes){
       for(let z=Math.ceil(z0-d/2)+d/2;z+d/2<=z1;z++)for(let x=Math.ceil(x0-w/2)+w/2;x+w/2<=x1;x++){
         const rect={x,z,w,d};if(!grid.canPlace(rect))continue;
         if(!districts.some(a=>Math.hypot(a.x-x,a.z-z)<maxRadius))continue;
         const gates=[[x,z-d/2-.5],[x,z+d/2+.5],[x-w/2-.5,z],[x+w/2+.5,z]];
         for(const gate of gates){
           const distance=field.distance(...gate);if(distance>maxDistance)continue;
           const score=w*d*2-distance*.7;
           if(best&&score<=best.score)continue;
           const route=field.route(...gate);
           if(!route||route.some(([a,b])=>Math.abs(a-x)<w/2+.3&&Math.abs(b-z)<d/2+.3))continue;
           best={rect,gate,route,score};
         }
       }
     }
     if(!best)break;
     const id=region+'-market-garden-'+(1+plan.farms.filter(f=>f.region===region&&f.marketGarden).length),f={id,region,crop:CROPS[region],...best.rect,gate:best.gate,road:simplifyOrthogonal(best.route),marketGarden:true};
     grid.reserve(best.rect,CELL.FIELD,{id});grid.reserveLine(best.route,CELL.ROAD,.65);plan.farms.push(f);added.push(f);counts[region]=(counts[region]||0)+1;
   }
   if(plan.farms.length>=maxFields)break;
 }
 const stats={count:added.length,area:added.reduce((sum,f)=>sum+f.w*f.d,0),regionCounts:counts};if(record){if(margin)plan.frontierGardens=stats;else plan.marketGardens=stats;}plan.after=grid.report();return stats;
}

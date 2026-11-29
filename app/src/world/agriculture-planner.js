import {CELL} from './occupancy.js';
import {roadDistanceField,simplifyOrthogonal} from './road-network.js';
import {PROFILES} from './data/settlement-profiles.js';

const CROPS={
 central:['wheat','cabbage','barley'],south:['wheat','vegetables','barley'],west:['barley','potatoes'],
 north:['barley','potatoes'],port:['vegetables','cabbage'],pilgrim:['olive','barley'],
 'desert-gate':['olive','vegetables'],southeast:['vineyard','olive','vegetables']
};
// Field parcels require a connected road-side gate. Real cultivated area, not scattered plants.
export function planAgriculture(grid,plan,{maxFields=55,stride=2,compact=false}={}){
 const farms=plan.farms||[];
 const order=['south','central','west','southeast','port','north','pilgrim','desert-gate'];
 for(const region of order){
   const profile=PROFILES.find(p=>p.id===region);const [x0,x1,z0,z1]=profile.bounds;
   let count=farms.filter(f=>f.region===region).length;
   for(const [w,d] of (compact?[[5,4],[4,4],[3,3]]:[[7,5],[6,4],[4,4]])){
     const access=roadDistanceField(grid,18),candidates=[];
     for(let z=z0+3;z<z1-2;z+=stride)for(let x=x0+3;x<x1-2;x+=stride){
       const rect={x,z,w,d};if(!grid.canPlace(rect))continue;
       const entrances=[[x,z-d/2-1],[x,z+d/2+1],[x-w/2-1,z],[x+w/2+1,z]];
       const scores=entrances.map(p=>access.distance(...p)),best=Math.min(...scores);
       if(best>18)continue;
       candidates.push({rect,gate:entrances[scores.indexOf(best)],best});
     }
     candidates.sort((a,b)=>a.best-b.best||a.rect.z-b.rect.z||a.rect.x-b.rect.x);
     for(const candidate of candidates){
       if(count>=(compact?10:8)||farms.length>=maxFields)break;
       if(!grid.canPlace(candidate.rect))continue;
       // Recheck access after each placement; do not reserve a disconnected farm or a path crossing its own parcel.
       const gate=candidate.gate,route=roadDistanceField(grid,18).route(...gate);
       if(!route||route.some(([x,z])=>Math.abs(x-candidate.rect.x)<candidate.rect.w/2+.45&&Math.abs(z-candidate.rect.z)<candidate.rect.d/2+.45))continue;
       const id=region+'-farm-'+(count+1),crop=CROPS[region][count%CROPS[region].length];
       grid.reserve(candidate.rect,CELL.FIELD,{id});grid.reserveLine(route,CELL.ROAD,.65);
       farms.push({id,region,crop,...candidate.rect,gate,road:simplifyOrthogonal(route)});count++;
     }
     if(count>=(compact?10:8)||farms.length>=maxFields)break;
   }
   if(farms.length>=maxFields)break;
 }
 plan.farms=farms;plan.after=grid.report();return farms;
}

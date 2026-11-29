import {CELL} from './occupancy.js';
import {roadDistanceField,simplifyOrthogonal} from './road-network.js';
import {ACCESS_ANCHORS} from './data/access-anchors.js';

// Secure legal access BEFORE allocating houses and fields. Each spur must
// attach to a registered road, stay inside safe free cells, and fit a hard budget.
export function reserveFrontierAccess(grid,{anchors=ACCESS_ANCHORS,maxDistance=100,budget=200}={}){
 const links=[],skipped=[];let used=0;
 for(const target of anchors){
   const route=roadDistanceField(grid,maxDistance).route(...target);
   if(!route){skipped.push({target,reason:'no safe route'});continue;}
   if(route.length<2){skipped.push({target,reason:'already served'});continue;}
   const cells=route.map(p=>grid.index(...p));
   if(cells.some(i=>i<0||!grid.safe[i]||![CELL.FREE,CELL.ROAD].includes(grid.cells[i]))||
      grid.cells[cells.at(-1)]!==CELL.ROAD)throw new Error('Unsafe frontier access');
   const count=cells.filter(i=>grid.cells[i]===CELL.FREE).length;
   if(used+count>budget){skipped.push({target,reason:'budget'});continue;}
   for(const [x,z] of route)grid.reservePoint(x,z,CELL.ROAD,grid.step*.33);
   if(cells.some(i=>grid.cells[i]!==CELL.ROAD))throw new Error('Unregistered frontier road');
   used+=count;links.push({target,points:simplifyOrthogonal(route),cells:count});
 }
 return {links,skipped,newRoadCells:used};
}

import {CELL} from './occupancy.js';
import {roadDistanceField,simplifyOrthogonal} from './road-network.js';

// Real contiguous cultivated plots, not a bounding rectangle that counts obstructions.
// Each field starts with an adjacent pair and grows by edge adjacency; the access lane
// is kept clear throughout. Minimum 6 cells and no isolated scatter.
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
const CROPS={central:'vegetables',port:'cabbage',west:'barley',north:'potatoes',south:'vegetables',pilgrim:'olive','desert-gate':'olive',southeast:'vineyard'};
function neighbors(g,i){
 const x=i%g.w,z=Math.floor(i/g.w);
 return DIR.map(([dx,dz])=>[x+dx,z+dz]).filter(([a,b])=>a>=0&&a<g.w&&b>=0&&b<g.h).map(([a,b])=>b*g.w+a);
}
export function planIrregularFields(grid,plan,{limit=14,maxCells=18,minCells=8,maxAccess=18}={}){
 if(grid.step!==1)throw new Error('Irregular fields require 1u cells');
 const added=[],counts={};
 const free=i=>grid.safe[i]&&grid.cells[i]===CELL.FREE;
 for(let k=0;k<limit;k++){
   const field=roadDistanceField(grid,maxAccess);let best=null;
   for(let i=0;i<grid.cells.length;i++)for(const offset of [1,grid.w]){
     if(offset===1&&i%grid.w===grid.w-1||i+offset>=grid.cells.length)continue;
     const core=[i,i+offset];if(!core.every(free))continue;
     const [x,z]=grid.center(i);
     let district=null,dist=Infinity;
     for(const d of plan.districts){const dd=(x-d.x)**2+(z-d.z)**2;if(dd<dist){district=d;dist=dd;}}
     if(!district||dist>45**2)continue;
     const edge=[...new Set(core.flatMap(j=>neighbors(grid,j)))].filter(j=>!core.includes(j));
     for(const gate of edge){
       const gatePoint=grid.center(gate),access=field.distance(...gatePoint);
       if(!Number.isFinite(access))continue;
       const route=field.route(...gatePoint);if(!route)continue;
       const excluded=new Set(route.map(p=>grid.index(...p)));
       if(core.some(j=>excluded.has(j)))continue;
       const cells=new Set(core);
       // Favor cells with several neighbors already in the plot, and keep it compact.
       while(cells.size<maxCells){
         let next=-1,score=-Infinity;
         for(const j of cells)for(const n of neighbors(grid,j)){
           if(cells.has(n)||excluded.has(n)||!free(n))continue;
           const [a,b]=grid.center(n),radius=Math.max(Math.abs(a-x),Math.abs(b-z));
           if(radius>4)continue;
           const s=neighbors(grid,n).filter(p=>cells.has(p)).length*4-radius;
           if(s>score){score=s;next=n;}
         }
         if(next<0)break;cells.add(next);
       }
       if(cells.size<minCells)continue;
       const pts=[...cells].map(j=>grid.center(j));
       if(new Set(pts.map(p=>p[0])).size<2||new Set(pts.map(p=>p[1])).size<2)continue;
       const score=cells.size*3-access*1.2-Math.sqrt(dist)*.08;
       if(best&&score<=best.score)continue;
       const inside=neighbors(grid,gate).find(j=>cells.has(j));if(inside===undefined)continue;
       best={cells:[...cells],gate:gatePoint,route,region:district.region,workPoint:grid.center(inside),score};
     }
   }
   if(!best)break;
   const id='irregular-field-'+(plan.farms.filter(f=>f.cells).length+1);
   const cells=best.cells.map(i=>grid.center(i));
   for(const [x,z] of cells)grid.reserve({x,z,w:1,d:1},CELL.FIELD,{id});
   grid.reserveLine(best.route,CELL.ROAD,.65);
   const xs=cells.map(p=>p[0]),zs=cells.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
   const f={id,region:best.region,crop:CROPS[best.region]||'vegetables',x,z,w:Math.max(...xs)-Math.min(...xs)+1,d:Math.max(...zs)-Math.min(...zs)+1,cells,area:cells.length,gate:best.gate,road:simplifyOrthogonal(best.route),workPoint:best.workPoint};
   plan.farms.push(f);added.push(f);counts[f.region]=(counts[f.region]||0)+1;
 }
 plan.after=grid.report();return {count:added.length,area:added.reduce((s,f)=>s+f.area,0),regionCounts:counts};
}

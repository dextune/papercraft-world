import {CELL} from './occupancy.js';
import {roadDistanceField,simplifyOrthogonal} from './road-network.js';

// Real contiguous cultivated plots, not a bounding rectangle that counts obstructions.
// Each field starts with an adjacent pair and grows by edge adjacency; the access lane
// is kept clear throughout. Minimum eight cells by default and no isolated scatter.
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
const CROPS={central:'vegetables',port:'cabbage',west:'barley',north:'potatoes',south:'vegetables',pilgrim:'olive','desert-gate':'olive',southeast:'vineyard'};
function neighbors(g,i){
 const x=i%g.w,z=Math.floor(i/g.w);
 return DIR.map(([dx,dz])=>[x+dx,z+dz]).filter(([a,b])=>a>=0&&a<g.w&&b>=0&&b<g.h).map(([a,b])=>b*g.w+a);
}
export function planIrregularFields(grid,plan,{limit=14,maxCells=18,minCells=8,maxAccess=18,blocked=null}={}){
 if(grid.step!==1)throw new Error('Irregular fields require 1u cells');
 const added=[],counts={};
 const free=i=>grid.safe[i]&&grid.cells[i]===CELL.FREE&&!blocked?.has(i);
 // All placement steps only consume free cells. Cache initial adjacent pairs,
 // district ownership and immutable four-neighbour topology once per invocation.
 const adjacent=new Array(grid.cells.length),near=i=>adjacent[i]??(adjacent[i]=neighbors(grid,i));
 const pairs=[];
 for(let i=0;i<grid.cells.length;i++){
   if(!free(i))continue;
   const [x,z]=grid.center(i);
   let district=null,dist=Infinity;
   for(const d of plan.districts){const dd=(x-d.x)**2+(z-d.z)**2;if(dd<dist){district=d;dist=dd;}}
   if(!district||dist>45**2)continue;
   for(const offset of [1,grid.w]){
     if((offset===1&&i%grid.w===grid.w-1)||i+offset>=grid.cells.length||!free(i+offset))continue;
     const core=[i,i+offset],edge=[...new Set(core.flatMap(near))].filter(j=>!core.includes(j));
     pairs.push({core,edge,x,z,district,penalty:Math.sqrt(dist)*.08});
   }
 }
 const owner=new Int32Array(grid.cells.length),queue=new Int32Array(grid.cells.length);
 // A free component is a rigorous upper bound on any connected plot grown
 // from its core. Recompute after every reservation; never assume connectivity.
 function componentSizes(){
   owner.fill(-1);const sizes=[];
   for(let start=0;start<owner.length;start++){
     if(owner[start]>=0||!free(start))continue;
     const id=sizes.length;let head=0,tail=0;
     owner[start]=id;queue[tail++]=start;
     while(head<tail)for(const j of near(queue[head++]))if(owner[j]<0&&free(j)){
       owner[j]=id;queue[tail++]=j;
     }
     sizes.push(tail);
   }
   return sizes;
 }
 for(let k=0;k<limit;k++){
   const field=roadDistanceField(grid,maxAccess),sizes=componentSizes();let best=null;
   for(const {core,edge,x,z,district,penalty} of pairs){
     if(!core.every(free))continue;
     const upper=Math.min(Math.max(2,Math.ceil(maxCells)),sizes[owner[core[0]]]);
     if(upper<minCells||(best&&upper*3-penalty<=best.score))continue;
     for(const gate of edge){
       const gatePoint=grid.center(gate),access=field.distance(...gatePoint);
       // Exact score bound: no growth from this core can exceed upper cells.
       if(!Number.isFinite(access)||(best&&upper*3-access*1.2-penalty<=best.score))continue;
       const route=field.route(...gatePoint);if(!route)continue;
       const excluded=new Set(route.map(p=>grid.index(...p)));
       if(core.some(j=>excluded.has(j)))continue;
       const cells=new Set(core);
       // Favor cells with several neighbors already in the plot, and keep it compact.
       while(cells.size<maxCells){
         let next=-1,score=-Infinity;
         for(const j of cells)for(const n of near(j)){
           if(cells.has(n)||excluded.has(n)||!free(n))continue;
           const [a,b]=grid.center(n),radius=Math.max(Math.abs(a-x),Math.abs(b-z));
           if(radius>4)continue;
           const s=near(n).filter(p=>cells.has(p)).length*4-radius;
           if(s>score){score=s;next=n;}
         }
         if(next<0)break;cells.add(next);
       }
       if(cells.size<minCells)continue;
       const pts=[...cells].map(j=>grid.center(j));
       if(new Set(pts.map(p=>p[0])).size<2||new Set(pts.map(p=>p[1])).size<2)continue;
       const score=cells.size*3-access*1.2-penalty;
       if(best&&score<=best.score)continue;
       const inside=near(gate).find(j=>cells.has(j));if(inside===undefined)continue;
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

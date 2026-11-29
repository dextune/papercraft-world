import {CELL} from './occupancy.js';
import {simplifyOrthogonal} from './road-network.js';

// Only safe, registered road cells are vertices. Protected areas, occupied lots,
// legacy structures and fields are never converted into new road.
function neighbours(grid,i,visit){
 const x=i%grid.w,z=Math.floor(i/grid.w);
 if(x>0)visit(i-1);if(x+1<grid.w)visit(i+1);
 if(z>0)visit(i-grid.w);if(z+1<grid.h)visit(i+grid.w);
}
export function roadComponents(grid,plan={}){
 const owner=new Int32Array(grid.cells.length).fill(-1),q=new Int32Array(owner.length),components=[];
 for(let i=0;i<owner.length;i++){
   if(owner[i]>=0||!grid.safe[i]||grid.cells[i]!==CELL.ROAD)continue;
   const id=components.length;let head=0,tail=0;owner[i]=id;q[tail++]=i;
   while(head<tail)neighbours(grid,q[head++],j=>{
     if(owner[j]<0&&grid.safe[j]&&grid.cells[j]===CELL.ROAD){owner[j]=id;q[tail++]=j;}
   });
   components.push({id,cells:tail,buildings:0,farms:0,hubs:0,wholeHubs:0});
 }
 const get=point=>{if(!point)return -1;const i=grid.index(...point);return i<0?-1:owner[i];};
 let disconnectedBuildings=0,disconnectedFarms=0;
 for(const b of plan.buildings||[]){const id=get(b.road);if(id<0)disconnectedBuildings++;else components[id].buildings++;}
 for(const f of plan.farms||[]){const id=get(f.gate);if(id<0)disconnectedFarms++;else components[id].farms++;}
 let splitHubs=0,unservedHubs=0,totalHubs=0;
 for(const d of plan.districts||[]){if(d.outpost)continue;totalHubs++;const ids=new Set(d.buildings.map(b=>get(b.road)));const valid=[...ids].filter(id=>id>=0);for(const id of valid)components[id].hubs++;if(!valid.length)unservedHubs++;else if(ids.size!==1)splitHubs++;else components[valid[0]].wholeHubs++;}
 const served=components.filter(c=>c.buildings||c.farms);
 return {owner,components,summary:{components:components.length,servedComponents:served.length,largestServedBuildings:Math.max(0,...served.map(c=>c.buildings)),largestServedHubs:Math.max(0,...served.map(c=>c.hubs)),totalHubs,splitHubs,unservedHubs,largestWholeHubs:Math.max(0,...served.map(c=>c.wholeHubs)),disconnectedBuildings,disconnectedFarms,largest:components.slice().sort((a,b)=>b.buildings-a.buildings||b.cells-a.cells).slice(0,12)}};
}

// A deterministic multi-source BFS. Adjacent wavefronts belonging to different
// components expose a shortest collision-free candidate connection.
export function shortestRoadLink(grid,graph,maxGap=18){
 const n=grid.cells.length,owner=graph.owner.slice(),parent=new Int32Array(n).fill(-1),depth=new Int32Array(n),q=new Int32Array(n);
 let head=0,tail=0,best=null;
 for(let i=0;i<n;i++)if(owner[i]>=0){parent[i]=i;q[tail++]=i;}
 while(head<tail){
   const i=q[head++];
   neighbours(grid,i,j=>{
     if(!grid.safe[j])return;
     if(owner[j]>=0){
       if(owner[j]===owner[i])return;
       const a=graph.components[owner[i]],b=graph.components[owner[j]];
       const gap=depth[i]+depth[j];
       if(!gap||gap>maxGap||a.cells<3||b.cells<3||!(a.buildings+a.farms+b.buildings+b.farms))return;
       // Prioritize links between occupied networks, then shorter lengths.
       const both=Boolean((a.buildings+a.farms)&&(b.buildings+b.farms));
       const score=(both?100:0)-gap+.002*Math.min(a.cells,b.cells);
       if(!best||score>best.score)best={i,j,gap,score};
       return;
     }
     if(grid.cells[j]!==CELL.FREE||depth[i]>=maxGap)return;
     owner[j]=owner[i];depth[j]=depth[i]+1;parent[j]=i;q[tail++]=j;
   });
 }
 if(!best)return null;
 const trace=i=>{const p=[];while(true){p.push(grid.center(i));if(parent[i]===i)break;i=parent[i];}return p;};
 return {path:[...trace(best.i).reverse(),...trace(best.j)],gap:best.gap};
}
export function connectRoadComponents(grid,plan,{maxGap=18,maxLinks=24,budget=120}={}){
 const before=roadComponents(grid,plan).summary,links=[];
 let used=0;
 while(links.length<maxLinks&&used<budget){
   const graph=roadComponents(grid,plan),link=shortestRoadLink(grid,graph,Math.min(maxGap,budget-used));
   if(!link)break;
   const path=link.path;
   // Revalidate every cell, then reserve only the exact orthogonal centerline.
   if(path.some(([x,z])=>{const i=grid.index(x,z);return i<0||!grid.safe[i]||![CELL.ROAD,CELL.FREE].includes(grid.cells[i]);}))throw new Error('Unsafe road connector');
   for(const [x,z] of path)grid.reservePoint(x,z,CELL.ROAD,.33);
   const after=roadComponents(grid,plan).summary;
   if(after.components>=graph.summary.components)throw new Error('Road connector did not merge components');
   used+=link.gap;links.push({points:simplifyOrthogonal(path),cells:link.gap});
 }
 plan.roadLinks=links;const final=roadComponents(grid,plan),remaining=shortestRoadLink(grid,final,grid.cells.length);return {before,after:final.summary,links:links.length,newRoadCells:used,remainingSafeGap:remaining?.gap??null};
}

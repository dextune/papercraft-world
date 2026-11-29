import {CELL} from './occupancy.js';
import {roadDistanceField} from './road-network.js';

// Diagnose the fixed denominator; no classification is changed by this report.
// Area is in square world units (u²); connected components use safe free cells only.
export function vacancyReport(grid,{access=38,blockSize=8}={}){
 const field=roadDistanceField(grid,access),visited=new Uint8Array(grid.cells.length),queue=new Int32Array(grid.cells.length),components=[],blocks=new Map();
 let free=0,safe=0,reachable=0,rectangular=0;const fit=new Uint8Array(grid.cells.length),unit=grid.step**2;
 const isFree=i=>grid.cells[i]===CELL.FREE&&grid.safe[i]&&(!grid.eligible||grid.eligible[i]);
 // Mark every safe cell participating in at least one 2×3/3×2 lot.
 for(let z=0;z<grid.h;z++)for(let x=0;x<grid.w;x++){
   for(const [w,d] of [[2,3],[3,2]]){
     if(x+w>grid.w||z+d>grid.h)continue;
     let ok=true;for(let j=0;j<d&&ok;j++)for(let k=0;k<w;k++)if(!isFree((z+j)*grid.w+x+k)){ok=false;break;}
     if(ok)for(let j=0;j<d;j++)for(let k=0;k<w;k++)fit[(z+j)*grid.w+x+k]=1;
   }
 }
 for(let i=0;i<grid.cells.length;i++){
   if(grid.eligible&&!grid.eligible[i])continue;
   const c=grid.cells[i];if(!grid.eligible&&![CELL.FREE,CELL.LEGACY,CELL.FIELD,CELL.BUILDING,CELL.PLAZA,CELL.GARDEN].includes(c))continue;
   const [x,z]=grid.center(i),bx=Math.floor((x-grid.bounds.x0)/blockSize),bz=Math.floor((z-grid.bounds.z0)/blockSize),key=bx+':'+bz;
   if(!blocks.has(key))blocks.set(key,{x:grid.bounds.x0+bx*blockSize,z:grid.bounds.z0+bz*blockSize,eligible:0,occupied:0,free:0,road:0,reachable:0});
   const b=blocks.get(key);b.eligible+=unit;
   if(c===CELL.FREE){
     free+=unit;b.free+=unit;
     if(grid.safe[i]){safe+=unit;if(Number.isFinite(field.distance(x,z))){reachable+=unit;b.reachable+=unit;}if(fit[i])rectangular+=unit;}
   }else if(c===CELL.ROAD)b.road+=unit;
   else b.occupied+=unit;
 }
 for(let start=0;start<grid.cells.length;start++){
   if(visited[start]||!isFree(start))continue;
   let head=0,tail=0,accessCells=0,fitCells=0,minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity,sumX=0,sumZ=0;
   visited[start]=1;queue[tail++]=start;
   while(head<tail){
     const i=queue[head++],x=i%grid.w,z=Math.floor(i/grid.w),[px,pz]=grid.center(i);
     minX=Math.min(minX,px);minZ=Math.min(minZ,pz);maxX=Math.max(maxX,px);maxZ=Math.max(maxZ,pz);sumX+=px;sumZ+=pz;
     if(Number.isFinite(field.distance(px,pz)))accessCells++;if(fit[i])fitCells++;
     for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
       const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=grid.w||nz>=grid.h)continue;
       const j=nz*grid.w+nx;if(!visited[j]&&isFree(j)){visited[j]=1;queue[tail++]=j;}
     }
   }
   components.push({area:tail*unit,reachable:accessCells*unit,rectangular:fitCells*unit,center:[Math.round(sumX/tail*10)/10,Math.round(sumZ/tail*10)/10],bounds:[minX,maxX,minZ,maxZ]});
 }
 components.sort((a,b)=>b.area-a.area);
 return {free,safe,reachable,rectangular,access,blockSize,componentCount:components.length,largest:components.slice(0,12),blocks:[...blocks.values()]};
}

// Diagnostic only: this does not create roads or authorize crossing an occupied cell.
// Reconstruct the last pre-irregular-stage fixture, then measure the exact minimum
// number of occupied safe cells separating each vacant cluster from a registered road.
// Usage: node tools/qa/analyze-vacancy-barriers.mjs tests/fixtures/living-world/iteration-08-pre-irregular.json.gz
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {planIrregularFields} from '../../app/src/world/irregular-fields.js';
import {roadDistanceField} from '../../app/src/world/road-network.js';

export function analyzeBarriers(grid){
 const n=grid.cells.length,m=n+1,dist=new Float64Array(n).fill(Infinity),parent=new Int32Array(n).fill(-1),heap=[];
 const adj=i=>{const a=[];if(i%grid.w)a.push(i-1);if(i%grid.w<grid.w-1)a.push(i+1);if(i>=grid.w)a.push(i-grid.w);if(i+grid.w<n)a.push(i+grid.w);return a;};
 const push=(i,c)=>{let j=heap.length;heap.push([i,c]);while(j){const p=(j-1)>>1;if(heap[p][1]<=c)break;heap[j]=heap[p];j=p;}heap[j]=[i,c];};
 const pop=()=>{const root=heap[0],last=heap.pop();if(heap.length){let j=0;while(2*j+1<heap.length){let k=2*j+1;if(k+1<heap.length&&heap[k+1][1]<heap[k][1])k++;if(heap[k][1]>=last[1])break;heap[j]=heap[k];j=k;}heap[j]=last;}return root;};
 const pass=i=>grid.safe[i]&&grid.cells[i]!==CELL.WATER&&grid.cells[i]!==CELL.PROTECTED;
 const occupied=i=>grid.cells[i]!==CELL.FREE&&grid.cells[i]!==CELL.ROAD;
 for(let i=0;i<n;i++)if(pass(i)&&grid.cells[i]===CELL.ROAD){dist[i]=0;parent[i]=i;push(i,0);}
 while(heap.length){
   const [i,c]=pop();if(c!==dist[i])continue;
   for(const j of adj(i))if(pass(j)){
     const next=c+1+(occupied(j)?m:0);if(next<dist[j]){dist[j]=next;parent[j]=i;push(j,next);}
   }
 }
 const seen=new Uint8Array(n),clusters=[],names=Object.keys(CELL);
 for(let i=0;i<n;i++)if(!seen[i]&&pass(i)&&grid.cells[i]===CELL.FREE){
   const q=[i];seen[i]=1;let best=i,reachable=0;
   for(let k=0;k<q.length;k++){
     const j=q[k];if(dist[j]<dist[best])best=j;if(dist[j]<m)reachable++;
     for(const t of adj(j))if(!seen[t]&&pass(t)&&grid.cells[t]===CELL.FREE){seen[t]=1;q.push(t);}
   }
   const blockers={},path=[];
   if(Number.isFinite(dist[best]))for(let j=best;;j=parent[j]){
     if(occupied(j)){const name=names[grid.cells[j]].toLowerCase();blockers[name]=(blockers[name]||0)+1;path.push(grid.center(j));}
     if(parent[j]===j)break;
   }
   clusters.push({area:q.length*grid.step**2,reachable:reachable*grid.step**2,nearest:grid.center(best),minimumOccupiedCells:Number.isFinite(dist[best])?Math.floor(dist[best]/m):null,blockers,blockedCoordinates:path});
 }
 clusters.sort((a,b)=>b.area-a.area);
 const field=roadDistanceField(grid,n);let reachableTwoByTwo=0;
 for(let z=grid.bounds.z0+1;z<grid.bounds.z1;z++)for(let x=grid.bounds.x0+1;x<grid.bounds.x1;x++){
   if(!grid.canPlace({x,z,w:2,d:2}))continue;
   if([[x,z-1.5],[x,z+1.5],[x-1.5,z],[x+1.5,z]].some(([a,b])=>Number.isFinite(field.distance(a,b))))reachableTwoByTwo++;
 }
 return {fixedDenominator:grid.report().developableArea,reachableTwoByTwo,clusters:clusters.slice(0,20),safeFreeArea:clusters.reduce((a,b)=>a+b.area,0),isolatedByTerrainArea:clusters.filter(a=>a.minimumOccupiedCells===null).reduce((a,b)=>a+b.area,0),blockedByOccupiedArea:clusters.filter(a=>a.minimumOccupiedCells>0).reduce((a,b)=>a+b.area,0),note:'Hypothetical obstacle crossings are diagnostics only, not buildable routes. Water/protected/unsafe cells remain impassable.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const buf=readFileSync(process.argv[2]),f=JSON.parse(process.argv[2].endsWith('.gz')?gunzipSync(buf):buf);
 const grid=new Occupancy({bounds:f.bounds,step:f.step,classify:()=> 'developable'});
 grid.cells.set(f.cells);grid.safe.set(f.safe);grid.eligible=Uint8Array.from(f.eligible);
 planIrregularFields(grid,{districts:f.districts,farms:f.farms});
 console.log(JSON.stringify(analyzeBarriers(grid),null,2));
}

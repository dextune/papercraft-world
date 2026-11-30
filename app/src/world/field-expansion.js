import {CELL} from './occupancy.js';

// Convert only grid-aligned rectangular fields; never silently round their
// fractional edges. Non-aligned legacy field geometry remains untouched.
export function originalFieldCells(f){
 if(f.cells)return f.cells;
 const x0=f.x-f.w/2,z0=f.z-f.d/2,x1=f.x+f.w/2,z1=f.z+f.d/2;
 if(![x0,z0,x1,z1].every(Number.isInteger))return null;
 const cells=[];
 for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)cells.push([x+.5,z+.5]);
 return cells;
}
export function cultivatedCells(f){
 const original=originalFieldCells(f);
 return f.extensionCells?.length&&original?[...original,...f.extensionCells]:f.cells;
}

// Grow an existing working farm into adjoining safe land, without changing its
// access, worker, original parcel, or freight loading point. Prefer 2x2 blocks
// sharing >=2 edges with cultivation; fill concave corners but not thin fingers.
// A finite radius and per-farm area cap bound the growth, independent of road
// access into the extension (the worker enters through the original plot).
export function expandCultivatedFields(grid,plan,{maxAdded=32,maxRadius=5,blocked=null}={}){
 if(grid.step!==1||!Number.isInteger(grid.bounds.x0)||!Number.isInteger(grid.bounds.z0))throw new Error('field growth requires integer-aligned unit cells');
 const ns=i=>[i%grid.w>0?i-1:-1,i%grid.w<grid.w-1?i+1:-1,i>=grid.w?i-grid.w:-1,i+grid.w<grid.cells.length?i+grid.w:-1].filter(j=>j>=0);
 const free=i=>i>=0&&i<grid.cells.length&&grid.cells[i]===CELL.FREE&&grid.safe[i]&&(!grid.eligible||grid.eligible[i])&&!blocked?.has(i);
 let count=0,area=0;const extensions=[];
 for(const f of plan.farms){
   if(!f.workerId||f.extensionCells?.length||grid.at(...f.gate)!==CELL.ROAD)continue;
   const original=originalFieldCells(f);if(!original)continue;
   const base=original.map(p=>grid.index(...p));
   if(base.some(i=>i<0||!grid.safe[i]||grid.cells[i]!==CELL.FIELD)||new Set(base).size!==base.length)continue;
   const s=new Set(base),allowed=new Set(),newCells=[],limit=Math.min(maxAdded,base.length);
   // Precompute exact bounded Manhattan dilation; avoid repeated scans of every original point.
   for(const i of base){
     const x=i%grid.w,z=Math.floor(i/grid.w);
     for(let dz=-maxRadius;dz<=maxRadius;dz++)for(let dx=-(maxRadius-Math.abs(dz));dx<=maxRadius-Math.abs(dz);dx++){
       const a=x+dx,b=z+dz;if(a>=0&&a<grid.w&&b>=0&&b<grid.h)allowed.add(b*grid.w+a);
     }
   }
   const canGrow=i=>allowed.has(i)&&free(i);
   const contact=i=>ns(i).filter(j=>s.has(j)).length;
   while(newCells.length<limit){
     const frontier=new Set([...s].flatMap(ns).filter(canGrow));let best=null;
     const consider=(ids,score)=>{if(!best||score>best.score||(score===best.score&&ids[0]<best.ids[0]))best={ids,score};};
     for(const i of frontier){
       const c=contact(i);
       if(c>=2)consider([i],c);
       if(newCells.length+4>limit)continue;
       for(const j of [i,i-1,i-grid.w,i-grid.w-1]){
         if(j<0||j%grid.w===grid.w-1)continue;
         const ids=[j,j+1,j+grid.w,j+grid.w+1];
         if(!ids.every(canGrow))continue;
         const edges=ids.reduce((n,k)=>n+contact(k),0);
         if(edges>=2)consider(ids,edges+3);
       }
     }
     if(!best)break;
     for(const i of best.ids){const [x,z]=grid.center(i);grid.reserve({x,z,w:1,d:1},CELL.FIELD,{id:f.id+'-extension'});s.add(i);newCells.push([x,z]);}
   }
   if(newCells.length){f.extensionCells=newCells;count++;area+=newCells.length;extensions.push({id:f.id,area:newCells.length});}
 }
 plan.after=grid.report();
 return {count,area,extensions};
}

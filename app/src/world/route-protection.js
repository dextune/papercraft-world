import {CELL} from './occupancy.js';

// Protect the actual resident centerline plus a conservative body clearance.
// Segment/AABB slab intersection handles diagonals and exact boundary touches;
// this is a temporary placement mask, not a new land-use category.
export function routeProtectionCells(grid,residents,{clearance=.22}={}){
 const result=new Set(),{x0,z0}=grid.bounds,s=grid.step;
 for(const r of residents)for(let j=1;j<r.route.length;j++){
   const [ax,az]=r.route[j-1],[bx,bz]=r.route[j],dx=bx-ax,dz=bz-az;
   const i0=Math.max(0,Math.floor((Math.min(ax,bx)-clearance-x0)/s));
   const i1=Math.min(grid.w-1,Math.floor((Math.max(ax,bx)+clearance-x0)/s));
   const j0=Math.max(0,Math.floor((Math.min(az,bz)-clearance-z0)/s));
   const j1=Math.min(grid.h-1,Math.floor((Math.max(az,bz)+clearance-z0)/s));
   for(let z=j0;z<=j1;z++)for(let x=i0;x<=i1;x++){
     const i=z*grid.w+x;if(grid.cells[i]!==CELL.FREE||result.has(i))continue;
     let lo=0,hi=1,ok=true;
     for(const [a,d,min,max] of [[ax,dx,x0+x*s-clearance,x0+(x+1)*s+clearance],[az,dz,z0+z*s-clearance,z0+(z+1)*s+clearance]]){
       if(!d){if(a<min||a>max){ok=false;break;}}
       else{const u=(min-a)/d,v=(max-a)/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi){ok=false;break;}}
     }
     if(ok)result.add(i);
   }
 }
 return result;
}

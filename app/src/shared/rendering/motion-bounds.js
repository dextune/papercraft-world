// Engine-independent conservative envelopes of the authored fauna/bird motion.
export function faunaBounds(items){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 let maxScale=0;
 for(const a of items){
   const take=(x,z)=>{
     min[0]=Math.min(min[0],x);max[0]=Math.max(max[0],x);
     min[2]=Math.min(min[2],z);max[2]=Math.max(max[2],z);
   };
   take(a.x,a.z);
   for(const p of a.path?.pts??[])take(p[0],p[1]);
   min[1]=Math.min(min[1],a.y);max[1]=Math.max(max[1],a.y+.02);
   maxScale=Math.max(maxScale,Math.abs(a.scale));
 }
 return {min,max,maxScale};
}
export function flockBounds(flocks){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const f of flocks)for(const b of f.birds){
   const r=Math.abs(f.radius);let x,z,j;
   if(f.formation==='v'){
     const side=Math.abs(b.flank)*1.8;
     x=r*Math.abs(f.stretch)+side;z=r+side;j=0;
   }else if(f.formation==='pairs'){
     x=r*.5+3+Math.abs(b.jx);z=r*.4+Math.abs(b.jz);j=b.ja;
   }else{
     x=Math.abs(f.radius*.5+b.jx);z=Math.abs(f.radius*.4+b.jz);j=b.ja;
   }
   min[0]=Math.min(min[0],f.center[0]-x);max[0]=Math.max(max[0],f.center[0]+x);
   min[2]=Math.min(min[2],f.center[1]-z);max[2]=Math.max(max[2],f.center[1]+z);
   min[1]=Math.min(min[1],Math.min(...f.alt)+j);max[1]=Math.max(max[1],Math.max(...f.alt)+j);
 }
 return {min,max};
}

// Stable insertion order; each item belongs to one spatial bin. All geometry
// and motion excursions are included in the final swept bounding box.
export function chunkByPosition(items,size=64){
 const bins=new Map();
 for(const item of items){
   const key=Math.floor(item.x/size)+':'+Math.floor(item.z/size);
   if(!bins.has(key))bins.set(key,[]);
   bins.get(key).push(item);
 }
 return [...bins.entries()];
}
export function positionBounds(items,y=0){
 const min=[Infinity,y,Infinity],max=[-Infinity,y,-Infinity];
 for(const a of items){
   min[0]=Math.min(min[0],a.x);max[0]=Math.max(max[0],a.x);
   min[2]=Math.min(min[2],a.z);max[2]=Math.max(max[2],a.z);
 }
 return {min,max};
}

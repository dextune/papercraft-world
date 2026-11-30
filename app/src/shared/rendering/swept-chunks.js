// Partition fixed-route objects by swept route midpoint. Bounds are the union
// of entire paths, not the home point or the position of the current frame.
export function routeChunkKey(bounds,size=48){
 return Math.floor((bounds.minX+bounds.maxX)/(2*size))+':'+Math.floor((bounds.minZ+bounds.maxZ)/(2*size));
}
export function sweptChunkBounds(items,padding=2){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const it of items){
   const b=it.schedule.bounds,y=it.y;
   min[0]=Math.min(min[0],b.minX-padding);max[0]=Math.max(max[0],b.maxX+padding);
   min[1]=Math.min(min[1],y-padding);max[1]=Math.max(max[1],y+padding);
   min[2]=Math.min(min[2],b.minZ-padding);max[2]=Math.max(max[2],b.maxZ+padding);
 }
 return {min,max};
}

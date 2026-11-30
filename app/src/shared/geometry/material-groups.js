// A single indexed geometry may contain hundreds of alternating front/back/edge
// groups. Three submits each group separately, even after a geometry merge.
// Compact only complete, disjoint triangle lists. Preserve vertex attributes,
// index winding, every triangle and its material, and per-material triangle order.
export function compactIndexGroups(index,groups,{start=0,count=Infinity}={}){
 if(!index||start!==0||count<index.length||groups.length<2)return null;
 const sorted=groups.slice().sort((a,b)=>a.start-b.start);
 let end=0;const totals=new Map();
 for(const g of sorted){
   if(g.start!==end||g.count<=0||g.count%3!==0||!Number.isInteger(g.materialIndex)||g.materialIndex<0)return null;
   end+=g.count;totals.set(g.materialIndex,(totals.get(g.materialIndex)||0)+g.count);
 }
 if(end!==index.length||totals.size===groups.length)return null;
 // Preserve the order of material IDs by their first occurrence.
 const compact=[],offsets=new Map();let offset=0;
 for(const [materialIndex,count] of totals){
   offsets.set(materialIndex,offset);compact.push({start:offset,count,materialIndex});offset+=count;
 }
 const out=new index.constructor(index.length);
 for(const g of sorted){
   const at=offsets.get(g.materialIndex);
   out.set(index.subarray(g.start,g.start+g.count),at);offsets.set(g.materialIndex,at+g.count);
 }
 return {index:out,groups:compact};
}

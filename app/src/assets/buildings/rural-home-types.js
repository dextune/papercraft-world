// Structural recipes within the original local front-edge footprint.
export const RURAL_TYPES = Object.freeze({
  'long-thatch': {w:1,d:.94,wall:.75,roof:1,profile:'gable',floors:1},
  'crooked-croft': {w:.88,d:1,wall:.92,roof:.85,profile:'offset',floors:1},
  'loom-house': {w:.78,d:.90,wall:1,roof:1,profile:'mansard',floors:2},
  'low-byre': {w:1,d:1,wall:.66,roof:.65,profile:'shed',floors:1},
  'granary-home': {w:.85,d:.80,wall:1,roof:.70,profile:'clipped',floors:2},
});
export const ISLAND_TYPES = Object.freeze({
  'ash-court': {w:1,d:1,wall:.72,roof:'flat',floors:1,cut:0},
  'watch-house': {w:.76,d:.84,wall:1,roof:'flat',floors:2,cut:0},
  'tiled-cottage': {w:.94,d:.92,wall:.72,roof:'pyramid',roofH:.38,floors:1,cut:0},
  'clipped-stone-home': {w:1,d:1,wall:.86,roof:'flat',floors:1,cut:.24},
  'beacon-home': {w:.8,d:.88,wall:.89,roof:'pyramid',roofH:.45,floors:2,cut:.22},
});
export function chooseRuralType(spots, types, x, z) {
  const keys=Object.keys(types), counts=new Map(keys.map(k=>[k,0]));
  for(const p of spots)counts.set(p.type,counts.get(p.type)+1);
  const distance=k=>spots.reduce((d,p)=>p.type===k?Math.min(d,(x-p.x)**2+(z-p.z)**2):d,Infinity);
  return keys.sort((a,b)=>{
    const da=distance(a),db=distance(b);
    return (da===db?0:da>db?-1:1)||counts.get(a)-counts.get(b);
  })[0];
}
export function islandFootprint(w,d,cut){
  return cut ? [[-w/2,0],[w/2,0],[w/2,-d*(1-cut)],[w*(.5-cut),-d],[-w*(.5-cut),-d],[-w/2,-d*(1-cut)]] : [[-w/2,0],[w/2,0],[w/2,-d],[-w/2,-d]];
}

// Each recipe uses fractions of the original house envelope. Split masses
// are offset independently, with non-overlapping eaves and a shared street address.
export const PORT_HOME_TYPES = Object.freeze({
  'quay-cottage': [{x:0,z:0,w:1,d:.92,wall:.66,roof:.95,profile:'gable',floors:1,facade:'cottage'}],
  'merchant-tower': [{x:0,z:0,w:.72,d:1,wall:1,roof:1,profile:'mansard',floors:3,facade:'merchant'}],
  'artisan-house': [{x:0,z:0,w:1,d:1,wall:.80,roof:.84,profile:'offset',floors:2,facade:'shop'}],
  'canal-terrace': [{x:0,z:0,w:.92,d:.84,wall:.93,roof:.62,profile:'clipped',floors:2,facade:'terrace'}],
  'stepped-annex': [{x:-.19,z:0,w:.62,d:1,wall:1,roof:.9,profile:'gable',floors:3,facade:'merchant'},{x:.34,z:.18,w:.30,d:.73,wall:.43,roof:.55,profile:'shed',floors:1,facade:'shop'}],
  'paired-wharf': [{x:-.27,z:.10,w:.44,d:.78,wall:.69,roof:.64,profile:'offset',floors:1,facade:'cottage'},{x:.27,z:0,w:.44,d:1,wall:.94,roof:.78,profile:'clipped',floors:2,facade:'terrace'}],
});
export function portHomeMasses(kind, dimensions) {
  const {w,d,wallH,roofH}=dimensions;
  const recipe=PORT_HOME_TYPES[kind];
  if(!recipe)throw new Error('Unknown port home type: '+kind);
  return recipe.map(p=>({...p,x:p.x*w,z:p.z*d,w:p.w*w,d:p.d*d,wallH:p.wall*wallH,roofH:p.roof*roofH,overhang:recipe.length>1?.06:.12}));
}

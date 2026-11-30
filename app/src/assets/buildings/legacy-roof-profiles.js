// Roof cross-sections, measured from the front wall toward the back wall.
// The front facade, width, depth and maximum authored height remain unchanged.
export const ROOF_PROFILES = Object.freeze({
  gable: [[0,0],[.5,1],[1,0]],
  offset: [[0,0],[.29,1],[1,0]],
  clipped: [[0,0],[.30,1],[.70,1],[1,0]],
  shed: [[0,0],[1,1]],
  mansard: [[0,0],[.19,.78],[.5,1],[.81,.78],[1,0]],
});

export function roofSection(kind, depth, height) {
  const profile=ROOF_PROFILES[kind];
  if(!profile)throw new Error('Unknown roof profile: '+kind);
  return profile.map(([x,y])=>[x*depth,y*height]);
}

// Deterministic, balanced assignment of actual structural profiles to the authored
// positions; rank by same-type nearest distance then by usage, not palette.
export function assignLegacyRoofs(spots, kinds=Object.keys(ROOF_PROFILES)) {
  const chosen=[], counts=new Map(kinds.map(k=>[k,0]));
  for(let i=0;i<spots.length;i++){
    const [x,z]=spots[i];
    const distance=k=>chosen.reduce((best,t,j)=>t===k?Math.min(best,(x-spots[j][0])**2+(z-spots[j][1])**2):best,Infinity);
    const ranked=[...kinds].sort((a,b)=>{
      const da=distance(a),db=distance(b);
      return (da===db?0:db>da?1:-1)||counts.get(a)-counts.get(b)||kinds.indexOf(a)-kinds.indexOf(b);
    });
    chosen.push(ranked[0]);counts.set(ranked[0],counts.get(ranked[0])+1);
  }
  return chosen;
}

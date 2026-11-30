// Authored normalized cardstock massing. Every roof and wall is confined to the
// registered footprint; the principal entrance remains at the centre of +Z.
// Tuple: [centerX, baseY, centerZ, width, depth, wallHeight, roof, rise].
export const RESIDENTIAL_SHAPES=Object.freeze({
 'guild-gable': [[0,0,0,.82,1,2.55,'gable',1.35],[.40,0,-.22,.20,.48,1.52,'shed',.42]],
 'courtyard-ell': [[-.09,0,.04,.74,.92,1.95,'hip',.79],[.29,0,-.27,.42,.46,2.62,'gable',.88]],
 'canal-stepped': [[0,0,0,.66,1,3.1,'stepped',1.05],[0,0,-.14,.94,.38,1.42,'flat',.06]],
 'merchant-tower': [[0,0,0,.92,1,1.92,'hip',.60],[-.19,1.92,-.16,.44,.54,1.66,'gable',1.07]],
 'forest-longhouse': [[.06,0,0,.88,1,1.32,'gable',1.65],[-.35,0,-.27,.30,.38,1.0,'shed',.32]],
 'woodcutters-saltbox': [[0,0,0,.91,1,1.70,'saltbox',1.12],[.30,0,-.32,.34,.33,2.35,'flat',.04]],
 'alpine-chalet': [[0,0,0,.84,1,1.74,'gable',1.27],[0,1.74,-.02,.98,.96,.37,'gable',1.02]],
 'station-cottage': [[0,0,0,.88,1,2.24,'gambrel',.9],[-.35,0,-.26,.3,.42,1.20,'shed',.35]],
 'farm-lantern': [[0,0,0,1,1,1.48,'gambrel',1.16],[0,2.43,-.12,.32,.4,.38,'gable',.34]],
 'farmstead-lean-to': [[-.05,0,0,.76,1,1.65,'gable',.87],[.32,0,-.12,.36,.70,1.14,'shed',.48]],
 'pilgrim-turret': [[0,0,0,.86,1,2.05,'hip',.79],[-.23,1.89,-.24,.43,.44,1.14,'pyramid',.83]],
 'cloister-house': [[0,0,0,.72,1,2.32,'gable',1.02],[.34,0,-.12,.32,.70,1.13,'flat',.13]],
 'oasis-terrace': [[0,0,0,.98,1,1.58,'flat',.16],[-.21,1.58,-.17,.51,.54,.95,'flat',.14]],
 'windcatcher-house': [[0,0,0,.86,1,1.9,'flat',.13],[.22,1.9,-.20,.36,.38,1.46,'shed',.24]],
 'fisher-shed': [[0,0,0,.94,1,1.48,'shed',.81],[-.23,0,-.31,.46,.36,2.27,'gable',.45]],
 'harbor-bay-house': [[0,0,0,.80,1,2.42,'clerestory',.86],[.35,0,-.22,.30,.48,1.40,'shed',.4]],
});
export const REGION_HOUSES=Object.freeze({
 central:['guild-gable','courtyard-ell'],port:['canal-stepped','merchant-tower'],
 west:['forest-longhouse','woodcutters-saltbox'],north:['alpine-chalet','station-cottage'],
 south:['farm-lantern','farmstead-lean-to'],pilgrim:['pilgrim-turret','cloister-house'],
 'desert-gate':['oasis-terrace','windcatcher-house'],southeast:['fisher-shed','harbor-bay-house'],
});
// Select on local geometry, not palette or variant. Maximize distance to the
// nearest previously placed example, deterministic in stable building ID order.
export function assignResidentialShapes(plan){
 const region=new Map(plan.districts.map(d=>[d.id,d.region])),used=new Map(),result=new Map();
 const homes=plan.buildings.filter(b=>b.type==='house').slice().sort((a,b)=>a.id.localeCompare(b.id,'en'));
 for(const b of homes){
   const options=REGION_HOUSES[region.get(b.districtId)]||REGION_HOUSES.central;
   let best=options[0],score=-1;
   for(const id of options){
     let distance=Infinity;
     for(const other of used.get(id)||[])distance=Math.min(distance,(other.x-b.x)**2+(other.z-b.z)**2);
     if(distance>score){best=id;score=distance;}
   }
   result.set(b.id,best);
   if(!used.has(best))used.set(best,[]);used.get(best).push(b);
 }
 return result;
}
export function residentialFaces(b,id){
 const recipe=RESIDENTIAL_SHAPES[id];if(!recipe)return null;
 const faces=[],face=(part,...points)=>faces.push({part,points});
 for(const [cx,y,cz,ww,dd,hh,roof,rise] of recipe){
   const l=(cx-ww/2)*b.w,r=(cx+ww/2)*b.w,n=(cz-dd/2)*b.d,f=(cz+dd/2)*b.d,h=y+hh;
   face('front',[l,y,f],[r,y,f],[r,h,f],[l,h,f]);
   face('side',[r,y,n],[l,y,n],[l,h,n],[r,h,n]);
   face('side',[r,y,f],[r,y,n],[r,h,n],[r,h,f]);
   face('side',[l,y,n],[l,y,f],[l,h,f],[l,h,n]);
   if(roof==='hip'||roof==='pyramid'){
     const m=(l+r)/2,mid=(n+f)/2;
     if(roof==='pyramid'){
       const a=[m,h+rise,mid];
       face('roof',[l,h,f],[r,h,f],a);face('roof',[r,h,f],[r,h,n],a);
       face('roof',[r,h,n],[l,h,n],a);face('roof',[l,h,n],[l,h,f],a);
     }else{
       const a=[m,h+rise,n+(f-n)*.25],e=[m,h+rise,f-(f-n)*.25];
       face('roof',[l,h,f],[r,h,f],e);face('roof',[r,h,f],[r,h,n],a,e);
       face('roof',[r,h,n],[l,h,n],a);face('roof',[l,h,n],[l,h,f],e,a);
     }continue;
   }
   const profiles={
     gable:[[0,0],[.5,1],[1,0]],shed:[[0,0],[1,1]],flat:[[0,.18],[1,.18]],
     saltbox:[[0,0],[.28,1],[1,0]],gambrel:[[0,0],[.21,.72],[.5,1],[.79,.72],[1,0]],
     stepped:[[0,.18],[.18,.18],[.18,.53],[.36,.53],[.36,1],[.64,1],[.64,.53],[.82,.53],[.82,.18],[1,.18]],
     clerestory:[[0,0],[.55,.44],[.55,1],[1,.30]]
   };
   const profile=profiles[roof],point=(x,v,z)=>[l+(r-l)*x,h+rise*v,z];
   for(let i=1;i<profile.length;i++){
     const [x,v]=profile[i-1],[xx,vv]=profile[i];
     face(x===xx?'side':'roof',point(x,v,f),point(xx,vv,f),point(xx,vv,n),point(x,v,n));
     if(x===xx||(!v&&!vv))continue;
     for(const z of [f,n]){
       const a=point(x,0,z),c=point(xx,0,z),e=point(xx,vv,z),g=point(x,v,z);
       const p=!v?[a,c,e]:!vv?[a,c,g]:[a,c,e,g];
       face('gable',...(z===f?p:p.reverse()));
     }
   }
   for(const [x,v] of [profile[0],profile.at(-1)])if(v){
     const p=[point(x,0,f),point(x,0,n),point(x,v,n),point(x,v,f)];
     face('side',...(x===1?p:p.reverse()));
   }
 }
 return faces;
}

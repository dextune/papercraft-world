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
 'guild-jettied': [[0,0,.10,.64,.80,1.35,'flat',.01],[0,1.352,-.02,.96,.96,1.38,'gable',1.10]],
 'market-mansard': [[0,0,0,.94,1,2.32,'gambrel',1.20],[.31,2.7,-.22,.18,.20,1.24,'flat',.09]],
 'canal-bell-gable': [[0,0,0,.72,1,2.88,'bell',1.10]],
 'quayside-arcade': [[0,0,0,.94,1,1.46,'flat',.02],[.02,1.464,-.13,.68,.74,1.55,'hip',.72]],
 'forest-a-frame': [[0,0,0,.96,1,.48,'gable',2.58]],
 'foresters-crosswing': [[-.15,0,0,.68,1,1.8,'gable',1.27],[.34,0,-.19,.30,.62,1.46,'saltbox',.82]],
 'logging-bunkhouse': [[0,0,0,.90,1,1.27,'gambrel',.72]],
 'woodland-lookout': [[0,0,.12,.72,.76,1.30,'flat',.03],[-.12,1.306,.03,.48,.58,1.78,'pyramid',.66]],
 'snow-saltbox': [[0,0,0,.96,1,1.62,'saltbox',1.96]],
 'railway-villa': [[-.04,0,0,.78,1,2.34,'hip',.68],[.35,0,.06,.22,.48,1.35,'gable',.58]],
 'thatch-cottage': [[0,0,0,.92,1,.99,'round',1.20]],
 'farm-courtyard-wing': [[-.15,0,0,.66,1,1.22,'gable',.88],[.24,0,-.34,.52,.32,1.37,'gambrel',.66]],
 'pilgrim-buttress': [[0,0,0,.68,1,2.65,'gable',.82],[-.42,0,-.12,.16,.40,1.43,'shed',.32],[.42,0,-.12,.16,.40,1.43,'shed',.32]],
 'hill-vault-house': [[0,0,0,.92,1,1.43,'round',.90],[-.31,1.95,-.26,.20,.24,.68,'flat',.07]],
 'oasis-domed': [[0,0,0,.88,1,1.57,'round',.82]],
 'desert-court-towers': [[0,0,0,.60,1,1.27,'flat',.13],[-.40,0,-.22,.20,.56,2.24,'flat',.15],[.40,0,-.22,.20,.56,1.87,'flat',.15]],
 'fishermans-boathouse': [[0,0,0,.96,1,1.04,'gable',1.42],[-.30,1.72,-.21,.18,.23,.66,'flat',.10]],
 'guild-corner-turret': [[0,0,0,.76,1,2.15,'gable',.9],[.38,0,-.18,.24,.44,3.0,'pyramid',.55]],
 'guild-split-level': [[0,0,.20,.92,.60,1.55,'hip',.46],[0,0,-.30,.84,.40,2.78,'gable',.85]],
 'forest-croft': [[0,0,.18,.9,.64,1.36,'saltbox',1.15],[-.18,0,-.32,.54,.36,1.12,'shed',.4]],
 'forest-step-house': [[0,0,0,.90,1,1.23,'flat',.08],[.09,1.25,-.15,.54,.62,1.05,'gable',1.22]],
 'canal-twin-gable': [[-.20,0,0,.60,1,2.72,'gable',.96],[.30,0,-.10,.40,.80,1.83,'gable',.69]],
 'alpine-stone-terrace': [[0,0,0,.96,1,.95,'flat',.05],[-.10,.96,-.13,.72,.74,1.48,'saltbox',1.37],[.34,.96,-.22,.28,.44,.73,'shed',.36]],
 'orchard-dovecote-house': [[0,0,0,.80,1,1.26,'hip',.66],[-.35,0,-.25,.30,.50,2.83,'pyramid',.66]],
 'oasis-vault-annex': [[0,0,0,.90,1,1.44,'round',.66],[.12,1.47,-.24,.55,.52,.94,'flat',.12],[-.35,0,-.10,.30,.54,.96,'shed',.16]],
 'coastal-watch-house': [[0,0,0,.90,1,1.46,'hip',.55],[.21,1.70,-.23,.39,.42,1.40,'pyramid',.68]],

});
export const REGION_HOUSES=Object.freeze({
 central:['guild-gable','courtyard-ell','guild-jettied','market-mansard','guild-corner-turret','guild-split-level'],port:['canal-stepped','merchant-tower','canal-bell-gable','quayside-arcade','canal-twin-gable'],
 west:['forest-longhouse','woodcutters-saltbox','forest-a-frame','foresters-crosswing','logging-bunkhouse','woodland-lookout','forest-croft','forest-step-house'],north:['alpine-chalet','station-cottage','snow-saltbox','railway-villa','alpine-stone-terrace'],
 south:['farm-lantern','farmstead-lean-to','thatch-cottage','farm-courtyard-wing','orchard-dovecote-house'],pilgrim:['pilgrim-turret','cloister-house','pilgrim-buttress','hill-vault-house'],
 'desert-gate':['oasis-terrace','windcatcher-house','oasis-domed','desert-court-towers','oasis-vault-annex'],southeast:['fisher-shed','harbor-bay-house','fishermans-boathouse','coastal-watch-house'],
});
// Build a local nearest-neighbour graph, then deterministic greedy colouring.
// Prioritize already constrained houses and balance region-wide frequency.
export function assignResidentialShapes(plan){
 const region=new Map(plan.districts.map(d=>[d.id,d.region])),result=new Map();
 const groups=new Map();
 for(const b of plan.buildings.filter(b=>b.type==='house').slice().sort((a,b)=>a.id.localeCompare(b.id,'en'))){
   const key=region.get(b.districtId)||'central';
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(b);
 }
 const dist=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
 for(const [key,homes] of groups){
   const options=REGION_HOUSES[key]||REGION_HOUSES.central,used=new Map(options.map(id=>[id,[]]));
   const graph=new Map(homes.map(b=>[b.id,new Set()]));
   for(const b of homes){
     const nearest=homes.filter(a=>a!==b).sort((a,c)=>dist(a,b)-dist(c,b)||a.id.localeCompare(c.id,'en')).slice(0,2);
     for(const a of nearest){graph.get(b.id).add(a.id);graph.get(a.id).add(b.id);}
   }
   const remaining=new Set(homes);
   while(remaining.size){
     const saturation=b=>new Set([...graph.get(b.id)].map(id=>result.get(id)).filter(Boolean)).size;
     const b=[...remaining].sort((a,c)=>saturation(c)-saturation(a)||graph.get(c.id).size-graph.get(a.id).size||a.id.localeCompare(c.id,'en'))[0];
     const conflicts=id=>[...graph.get(b.id)].filter(n=>result.get(n)===id).length;
     const proximity=id=>used.get(id).reduce((d,a)=>Math.min(d,dist(a,b)),Infinity);
     const ranked=options.slice().sort((a,c)=>conflicts(a)-conflicts(c)||used.get(a).length-used.get(c).length||(proximity(c)>proximity(a)?1:proximity(c)<proximity(a)?-1:0));
     result.set(b.id,ranked[0]);used.get(ranked[0]).push(b);remaining.delete(b);
   }
 }
 return result;
}
export function residentialFaces(b,id){
 const recipe=RESIDENTIAL_SHAPES[id];if(!recipe)return null;
 const faces=[],face=(part,...points)=>faces.push({part,points});
 for(const [i,[cx,y,cz,ww,dd,hh,roof,rise]] of recipe.entries()){
   const l=(cx-ww/2)*b.w,r=(cx+ww/2)*b.w,n=(cz-dd/2)*b.d,f=(cz+dd/2)*b.d,h=y+hh;
   face(i===0?'front':'side',[l,y,f],[r,y,f],[r,h,f],[l,h,f]);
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
     clerestory:[[0,0],[.55,.44],[.55,1],[1,.30]],
     bell:[[0,0],[.16,.18],[.32,.70],[.5,1],[.68,.70],[.84,.18],[1,0]],
     round:[[0,0],[.10,.60],[.25,.90],[.5,1],[.75,.90],[.90,.60],[1,0]]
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

// Three additional front print grammars. Select by actual mass height, not RNG.
export function residentialFacade(id){
 const primary=RESIDENTIAL_SHAPES[id]?.[0];if(!primary)return 0;
 if(primary[5]<1.5)return 3; // low croft: offset entry and wide casement
 if(primary[5]>=2.4)return 4; // tall merchant home: stacked windows
 return 5; // mid-height house: asymmetric door/window rhythm
}

// Roof finish is a print grammar, not a separate structural archetype.
// Keep the selection independent of random variation and house orientation.
export function residentialRoofFinish(id){
 const primary=RESIDENTIAL_SHAPES[id]?.[0]?.[6];
 if(primary==='flat')return 'terrace';
 if(id.startsWith('oasis-')&&primary==='round')return 'terrace';
 if(primary==='round')return 'thatch';
 if(primary==='shed'||primary==='clerestory')return 'standing-seam';
 if(primary==='stepped'||primary==='bell'||primary==='hip'||primary==='pyramid')return 'slate';
 return 'shingle';
}

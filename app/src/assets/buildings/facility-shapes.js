// Pure local-space facility geometry. All parts fit inside the registered
// building footprint, including the porches, towers and machinery silhouettes.
// Texture roles are consumed by the shared settlement atlas renderer.
export const FACILITY_SHAPES=Object.freeze({
 'town-hall':{roof:'hip',height:2.75,rise:.82,detail:'clock'},
 school:{roof:'hip',height:2.65,rise:.64,detail:'bell'},
 clinic:{roof:'hip',height:2.35,rise:.55,detail:'lantern'},
 chapel:{roof:'gable',height:2.4,rise:1.05,detail:'steeple'},
 station:{roof:'gable',height:2.15,rise:.68,detail:'platform',porch:.22},
 warehouse:{roof:'gable',height:2.25,rise:.47,detail:'loading'},
 shipwright:{roof:'shed',height:1.9,rise:1.05,detail:'gantry',porch:.28},
 workshop:{roof:'shed',height:2.05,rise:.55,detail:'stack'},
 sawmill:{roof:'clerestory',height:1.95,rise:.95,detail:'vent'},
 barn:{roof:'gambrel',height:2.0,rise:1.25,detail:'loft'},
 mill:{roof:'hip',height:2.25,rise:.7,detail:'sails'},
 bakery:{roof:'gable',height:2.05,rise:.72,detail:'oven'},
 market:{roof:'gable',height:1.72,rise:.68,detail:'stalls',porch:.34},
 'fish-market':{roof:'shed',height:1.65,rise:.68,detail:'stalls',porch:.36},
 inn:{roof:'gambrel',height:2.55,rise:.85,detail:'chimney',porch:.17},
 caravanserai:{roof:'flat',height:2.1,rise:.45,detail:'parapet',porch:.25},
 'well-house':{roof:'hip',height:1.35,rise:.85,detail:'well',porch:.30}
});
export function facilityFaces(b){
 const s=FACILITY_SHAPES[b.type];if(!s)return null;
 const w=b.w,d=b.d,h=s.height,r=s.rise,l=-w/2,q=w/2,n=-d/2,f=d/2,wallF=f-d*(s.porch||0);
 const faces=[];
 const face=(part,...points)=>faces.push({part,points});
 const box=(cx,y,cz,ww,dd,hh,part='edge',cap='roof')=>{
   const a=cx-ww/2,e=cx+ww/2,k=cz-dd/2,j=cz+dd/2,t=y+hh;
   face(part,[a,y,j],[e,y,j],[e,t,j],[a,t,j]);
   face(part,[e,y,k],[a,y,k],[a,t,k],[e,t,k]);
   face(part,[e,y,j],[e,y,k],[e,t,k],[e,t,j]);
   face(part,[a,y,k],[a,y,j],[a,t,j],[a,t,k]);
   face(cap,[a,t,j],[e,t,j],[e,t,k],[a,t,k]);
 };
 const roofPoint=(x,y,z)=>[x*w,h+y*r,z];
 face('front',[l,0,wallF],[q,0,wallF],[q,h,wallF],[l,h,wallF]);
 face('side',[q,0,n],[l,0,n],[l,h,n],[q,h,n]);
 face('side',[q,0,wallF],[q,0,n],[q,h,n],[q,h,wallF]);
 face('side',[l,0,n],[l,0,wallF],[l,h,wallF],[l,h,n]);
 if(s.roof==='hip'){
   const a=[-w*.16,h+r,0],e=[w*.16,h+r,0];
   face('roof',[l,h,f],[q,h,f],e,a);
   face('roof',[q,h,n],[l,h,n],a,e);
   face('roof',[l,h,n],[l,h,f],a);face('roof',[q,h,f],[q,h,n],e);
 }else{
   const profiles={gable:[[-.5,0],[0,1],[.5,0]],shed:[[-.5,0],[.5,1]],gambrel:[[-.5,0],[-.31,.72],[0,1],[.31,.72],[.5,0]],clerestory:[[-.5,0],[-.15,.38],[-.15,1],[.5,.18]],flat:[[-.5,.17],[.5,.17]]};
   const profile=profiles[s.roof];
   for(let i=1;i<profile.length;i++){
     const [x,y]=profile[i-1],[xx,yy]=profile[i];
     face(s.roof==='clerestory'&&x===xx?'front':'roof',roofPoint(x,y,f),roofPoint(xx,yy,f),roofPoint(xx,yy,n),roofPoint(x,y,n));
     // Each sloped roof segment closes its two end walls down to the eave.
     for(const z of [n,wallF]){
       if(x!==xx&&(y||yy)){
         const a=roofPoint(x,0,z),b=roofPoint(xx,0,z),c=roofPoint(xx,yy,z),e=roofPoint(x,y,z);
         if(!y)face('gable',a,b,c);else if(!yy)face('gable',a,b,e);else face('gable',a,b,c,e);
       }
     }
   }
   // Shed/clerestory/flat end-height wall above the eave.
   for(const [x,y] of [profile[0],profile.at(-1)])if(y)face('side',roofPoint(x,0,f),roofPoint(x,0,n),roofPoint(x,y,n),roofPoint(x,y,f));
 }
 if(s.porch){
   const z=(wallF+f)/2,depth=f-wallF;
   // The recessed front provides shelter without extending into a street.
   for(const x of [-.41,.41])box(x*w,0,z,w*.075,depth*.30,h,'edge');
   if(s.detail==='platform'||s.detail==='stalls')box(0,0,z,w*.82,depth*.68,.11,'edge');
 }
 const top=h+r;
 switch(s.detail){
 case 'clock':box(0,top-.22,0,w*.34,d*.34,1.05,'front');break;
 case 'bell':box(0,top-.24,0,w*.21,d*.24,.72,'edge');break;
 case 'lantern':box(0,top-.27,0,w*.45,d*.3,.45,'front');break;
 case 'steeple':{
   box(0,top-.25,0,w*.22,d*.24,.78,'edge');
   const y=top+.53,a=w*.13,c=d*.14,t=[0,y+1,0];
   face('roof',[-a,y,c],[a,y,c],t);face('roof',[a,y,c],[a,y,-c],t);face('roof',[a,y,-c],[-a,y,-c],t);face('roof',[-a,y,-c],[-a,y,c],t);break;
 }
 case 'loading':box(0,.02,f-d*.08,w*.70,d*.14,.17,'edge');break;
 case 'gantry':box(-w*.34,h+r*.18,0,w*.12,d*.24,.85,'edge');box(0,h+r*.18+.7,0,w*.76,d*.16,.14,'edge');break;
 case 'stack':box(w*.27,h+r*.45,-d*.22,w*.14,d*.18,1.0,'edge');break;
 case 'vent':box(w*.18,top-.35,-d*.13,w*.22,d*.24,.50,'edge');break;
 case 'loft':box(0,h+.30,0,w*.28,d*.26,.90,'edge');break;
 case 'sails':{
   // Fixed windmill sail silhouette above the roof; no unverified moving collision.
   const y=top+.52,z=d*.22,span=w*.43,th=Math.min(w*.095,.16);
   box(0,top-.55,0,w*.28,d*.28,1.25,'edge');
   for(const a of [Math.PI/4,Math.PI*3/4]){
     const dx=Math.cos(a),dy=Math.sin(a),nx=-dy*th,nY=dx*th;
     face('edge',[-span*dx+nx,y-span*dy+nY,z],[span*dx+nx,y+span*dy+nY,z],[span*dx-nx,y+span*dy-nY,z],[-span*dx-nx,y-span*dy-nY,z]);
   }break;
 }
 case 'oven':box(w*.28,h+.15,-d*.19,w*.20,d*.24,1.0,'edge');break;
 case 'chimney':box(w*.28,h+.2,-d*.23,w*.15,d*.17,.9,'edge');break;
 case 'parapet':for(const x of [-.44,.44])box(x*w,h+r*.17,0,w*.10,d,.32,'edge');break;
 case 'well':box(0,0,wallF+(f-wallF)*.45,w*.38,(f-wallF)*.64,.52,'side');break;
 }
 return faces;
}

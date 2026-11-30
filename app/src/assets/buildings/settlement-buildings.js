import * as THREE from 'three';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { facilityFaces } from './facility-shapes.js';
import { assignResidentialShapes, residentialFaces, residentialFacade, residentialRoofFinish } from './residential-shapes.js';

const STYLE={
 timber:{wall:'#c9b38e',trim:'#644c37',roof:'#945a39',edge:'#6f533d',accent:'#456a69'},
 brick:{wall:'#aa735b',trim:'#e2cba2',roof:'#515d67',edge:'#684c41',accent:'#426c77'},
 stone:{wall:'#b8b7a6',trim:'#696b61',roof:'#617079',edge:'#797665',accent:'#a55f42'},
 farm:{wall:'#dfcc9a',trim:'#806244',roof:'#ac8245',edge:'#785836',accent:'#6c895b'},
 sand:{wall:'#d4b58a',trim:'#976846',roof:'#a96641',edge:'#885d43',accent:'#3f7776'},
};
const INDUSTRY=new Set(['warehouse','shipwright','workshop','sawmill','barn','mill']);
const PUBLIC=new Set(['town-hall','school','clinic','chapel','station']);
const MARKETS=new Set(['market','fish-market','bakery','inn','caravanserai']);
const SIGN={school:'SCHOOL',clinic:'CLINIC',bakery:'BAKE',workshop:'WORKS',market:'MARKET','fish-market':'FISH',inn:'INN',warehouse:'STORE',shipwright:'SHIP',sawmill:'TIMBER',mill:'MILL',barn:'FARM',station:'RAIL',chapel:'CHAPEL','town-hall':'HALL','well-house':'WELL',caravanserai:'REST'};
const W=128,N=16,SIZE=W*N;
function random(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
function makeAtlas(H){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;
 const g=canvas.getContext('2d'), tiles=new Map(),texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,H.renderer.capabilities.getMaxAnisotropy());
 texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
 const material=paperMaterial({map:texture,side:THREE.DoubleSide});
 function tile(style,type,part,variant=0){
   const key=[style,type,part,variant].join('/');if(tiles.has(key))return tiles.get(key);
   const n=tiles.size;if(n>=N*N)throw new Error('Settlement atlas capacity exceeded');
   const tx=(n%N)*W,ty=Math.floor(n/N)*W,p=STYLE[style]||STYLE.timber,rng=random(n+847);
   g.save();g.translate(tx,ty);g.beginPath();g.rect(0,0,W,W);g.clip();
   const roof=part==='roof',edge=part==='edge',side=part==='side',front=part==='front';
   const finishColors={terrace:'#c6ad82',thatch:'#b9a06b','standing-seam':'#657b7c',slate:'#626f78',shingle:'#936b4c'};
   g.fillStyle=roof?(finishColors[variant]||p.roof):edge?p.edge:p.wall;g.fillRect(0,0,W,W);
   const shade=g.createLinearGradient(0,0,0,W);shade.addColorStop(0,'rgba(255,250,228,.20)');shade.addColorStop(1,'rgba(49,32,21,.17)');g.fillStyle=shade;g.fillRect(0,0,W,W);
   // Printed fibre, masonry and roof seams are intentionally not photorealistic.
   for(let k=0;k<850;k++){g.fillStyle=rng()<.5?'rgba(255,246,213,.13)':'rgba(46,34,24,.075)';g.fillRect(rng()*W,rng()*W,.4+rng()*2,.5+rng()*1.1);}
   if(roof){
     g.strokeStyle='rgba(63,36,25,.3)';g.lineWidth=1.1;
     if(variant==='standing-seam'||variant==='thatch'){
       const step=variant==='thatch'?5:18;for(let x=step;x<W;x+=step){g.beginPath();g.moveTo(x,0);g.lineTo(x+(variant==='thatch'?2:0),W);g.stroke();}
     }else if(variant==='terrace'){
       for(let y=16;y<W;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();for(let x=16;x<W;x+=32){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke();}}
     }else{
       for(let y=8;y<W;y+=12){g.beginPath();g.moveTo(0,y);g.lineTo(W,y+1);g.stroke();for(let x=(y%24?9:0);x<W;x+=16){g.beginPath();g.moveTo(x,y);g.lineTo(x-2,y+12);g.stroke();}}
     }
     g.fillStyle='rgba(232,204,157,.4)';g.fillRect(0,0,W,3);g.fillRect(0,W-4,W,4);
   }else if(!edge){
     if(style==='brick'||style==='stone'||style==='sand'){
       g.strokeStyle=style==='brick'?'rgba(240,205,174,.34)':'rgba(86,73,58,.21)';g.lineWidth=1;
       for(let y=10;y<W;y+=13){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();for(let x=(y%26?10:0);x<W;x+=21){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+13);g.stroke();}}
     }else{
       g.fillStyle=p.trim;g.globalAlpha=.72;g.fillRect(2,0,5,W);g.fillRect(W-7,0,5,W);g.fillRect(0,5,W,4);g.fillRect(0,58,W,5);
       for(let x=40;x<W;x+=44)g.fillRect(x,0,3,W);g.globalAlpha=1;
     }
     const window=(x,y,w=21,h=24,lit=false)=>{
       g.fillStyle='rgba(41,31,23,.34)';g.fillRect(x+2,y+3,w+4,h+4);
       g.fillStyle=p.trim;g.fillRect(x-3,y-3,w+6,h+6);g.fillStyle=lit?'#e3b66c':'#344b50';g.fillRect(x,y,w,h);
       g.fillStyle='rgba(240,218,172,.65)';g.fillRect(x+w/2-1,y,2,h);g.fillRect(x,y+h/2-1,w,2);
       g.fillStyle='rgba(249,231,192,.55)';g.fillRect(x-4,y+h+1,w+8,3);
     };
     if(part==='gable'){window(54,49,20,24,variant===1);}
     else{
       const industrial=INDUSTRY.has(type),pub=PUBLIC.has(type);
       if(front){
         if(industrial){g.fillStyle=p.trim;g.fillRect(29,57,70,69);g.fillStyle='#66513d';g.fillRect(34,62,60,64);g.strokeStyle='#a58761';for(let x=42;x<94;x+=9){g.beginPath();g.moveTo(x,63);g.lineTo(x,126);g.stroke();}window(12,25,21,22);window(95,25,20,22);}
         else if(type==='house'&&variant>=3){
           const door=(x,y,w,h)=>{g.fillStyle=p.trim;g.fillRect(x-3,y-3,w+6,h+3);g.fillStyle='#58452f';g.fillRect(x,y,w,h);g.fillStyle='#d7b47b';g.fillRect(x+w-5,y+h*.6,3,3);};
           if(variant===3){window(13,44,38,28,true);window(87,50,23,22);door(58,72,21,56);}
           else if(variant===4){for(const y of [18,52])for(const x of [17,88])window(x,y,21,20,y===18);door(53,88,22,40);}
           else{window(16,43,29,30);window(80,23,27,24,true);door(50,77,26,51);}
         }else{
           window(14,variant===1?36:47,23,24,variant===2);window(91,variant===1?36:47,23,24,variant!==2);
           g.fillStyle=p.trim;g.fillRect(48,73,32,55);g.fillStyle='#58452f';g.fillRect(53,78,22,50);g.fillStyle='#d7b47b';g.fillRect(69,102,3,3);
           if(pub||variant===1){window(20,12,19,20);window(54,12,20,20,true);window(89,12,19,20);}
         }
         if(type!=='house'){
           g.fillStyle=MARKETS.has(type)?p.accent:p.trim;g.fillRect(15,3,98,15);g.strokeStyle='#f0d7aa';g.lineWidth=1;g.strokeRect(16,4,96,13);
           g.fillStyle='#fff0ca';g.font='bold 10px Georgia, serif';g.textAlign='center';g.textBaseline='middle';g.fillText(SIGN[type]||'WORK',64,11);
         }
       }else if(side){window(18,42,25,30,variant===1);window(84,42,25,30,variant===2);if(pub)window(53,10,22,22,true);}
       else {window(17,40,22,28);window(89,40,22,28,true);}
     }
     g.fillStyle='rgba(59,43,29,.16)';g.fillRect(0,W-6,W,6);
   }
   g.strokeStyle='rgba(238,218,181,.65)';g.lineWidth=2;g.strokeRect(2,2,W-4,W-4);
   g.restore();
   // Half-texel inset avoids neighbouring atlas colours on card edges.
   const t={u0:(tx+2)/SIZE,u1:(tx+W-2)/SIZE,v0:1-(ty+W-2)/SIZE,v1:1-(ty+2)/SIZE};
   tiles.set(key,t);texture.needsUpdate=true;return t;
 }
 return {tile,material,tiles,texture};
}

function shapeBuilder(atlas,b,residentialId){
 const pos=[],uv=[],index=[],w=b.w,d=b.d,industrial=INDUSTRY.has(b.type),pub=PUBLIC.has(b.type);
 const h=industrial?2.05:pub?2.75:2.0+.22*b.variant,roofH=industrial?.8:pub?1.05:.95+.12*b.variant;
 const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
 const point=p=>[b.x+c*p[0]+s*p[2],.055+p[1],b.z-s*p[0]+c*p[2]];
 function vertex(p,t,tex){
   const i=pos.length/3;pos.push(...point(p));uv.push(t.u0+(t.u1-t.u0)*tex[0],t.v0+(t.v1-t.v0)*tex[1]);return i;
 }
 function tri(a,e,f,t,tex=[[0,0],[1,0],[.5,1]]){
   index.push(vertex(a,t,tex[0]),vertex(e,t,tex[1]),vertex(f,t,tex[2]));
 }
 // Share only the four vertices of a planar card; preserve hard fold edges.
 function quad(a,e,f,g,t){
   const i=vertex(a,t,[0,0]);vertex(e,t,[1,0]);vertex(f,t,[1,1]);vertex(g,t,[0,1]);
   index.push(i,i+1,i+2,i,i+2,i+3);
 }
 const front=atlas.tile(b.style,b.type,'front',b.type==='house'?(residentialId?residentialFacade(residentialId):b.variant):0),side=atlas.tile(b.style,'house','side',b.variant),
   gable=atlas.tile(b.style,'house','gable',b.variant),roof=atlas.tile(b.style,'roof','roof',residentialId?residentialRoofFinish(residentialId):b.variant%2),edge=atlas.tile(b.style,'edge','edge');
 const facility=residentialId?residentialFaces(b,residentialId):facilityFaces(b);
 if(facility){
   const mats={front,side,gable,roof,edge};
   for(const {part,points} of facility){
     if(points.length===3)tri(...points,mats[part]);
     else quad(...points,mats[part]);
   }
   return {pos,uv,index};
 }
 function cuboid(cx,y,cz,ww,dd,hh,mat=side){
   const l=cx-ww/2,r=cx+ww/2,n=cz-dd/2,f=cz+dd/2,t=y+hh;
   quad([l,y,f],[r,y,f],[r,t,f],[l,t,f],mat);quad([r,y,n],[l,y,n],[l,t,n],[r,t,n],mat);
   quad([r,y,f],[r,y,n],[r,t,n],[r,t,f],mat);quad([l,y,n],[l,y,f],[l,t,f],[l,t,n],mat);
   quad([l,t,f],[r,t,f],[r,t,n],[l,t,n],roof);
 }
 const l=-w/2,r=w/2,n=-d/2,f=d/2;
 quad([l,0,f],[r,0,f],[r,h,f],[l,h,f],front);
 quad([r,0,n],[l,0,n],[l,h,n],[r,h,n],side);
 quad([r,0,f],[r,0,n],[r,h,n],[r,h,f],side);
 quad([l,0,n],[l,0,f],[l,h,f],[l,h,n],side);
 tri([l,h,f],[r,h,f],[0,h+roofH,f],gable);
 tri([r,h,n],[l,h,n],[0,h+roofH,n],gable);
 const e=.10,ridge=h+roofH,base=h-.055;
 quad([l-e,base,f+e],[0,ridge,f+e],[0,ridge,n-e],[l-e,base,n-e],roof);
 quad([0,ridge,f+e],[r+e,base,f+e],[r+e,base,n-e],[0,ridge,n-e],roof);
 // Visible folded cardstock edges / dark fascia strips.
 quad([l-e,base,f+e],[0,ridge,f+e],[0,ridge-.085,f+e],[l-e,base-.085,f+e],edge);
 quad([0,ridge,f+e],[r+e,base,f+e],[r+e,base-.085,f+e],[0,ridge-.085,f+e],edge);
 if(b.type==='town-hall'||b.type==='chapel'||b.type==='station')cuboid(0,ridge-.2,-.15,.7,.7,1.05,front);
 if(b.type==='bakery'||b.type==='workshop'||b.type==='sawmill'||(b.type==='house'&&b.variant===1))cuboid(w*.28,h+.24,-d*.2,.33,.4,.83,edge);
 if(MARKETS.has(b.type)){
   const awn=atlas.tile(b.style,b.type,'roof',0);
   quad([-w*.4,h*.66,f+.04],[w*.4,h*.66,f+.04],[w*.4,h*.48,f+.34],[-w*.4,h*.48,f+.34],awn);
 }
 return {pos,uv,index};
}

export function renderSettlementBuildings(H,plan){
 const atlas=makeAtlas(H);let meshCount=0,vertices=0;
 const chunks=new Map(),residential=assignResidentialShapes(plan);
 for(const b of plan.buildings){const key=Math.floor(b.x/32)+':'+Math.floor(b.z/32);
   if(!chunks.has(key))chunks.set(key,{pos:[],uv:[],index:[]});const chunk=chunks.get(key),g=shapeBuilder(atlas,b,residential.get(b.id));
   const offset=chunk.pos.length/3;chunk.pos.push(...g.pos);chunk.uv.push(...g.uv);for(const i of g.index)chunk.index.push(offset+i);}
 for(const [key,c] of chunks){
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(c.pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(c.uv,2));geo.setIndex(c.index);geo.computeVertexNormals();geo.computeBoundingSphere();
   const m=new THREE.Mesh(geo,atlas.material);m.name='living-buildings:'+key;m.castShadow=true;m.receiveShadow=true;H.scene.add(m);meshCount++;vertices+=c.pos.length/3;
 }
 return {meshCount,vertices,atlasTiles:atlas.tiles.size,batched:plan.buildings.length,residentialArchetypes:new Set(residential.values()).size,residentialCounts:Object.fromEntries([...new Set(residential.values())].map(id=>[id,[...residential.values()].filter(v=>v===id).length])),facilityArchetypes:new Set(plan.buildings.filter(b=>b.type!=='house').map(b=>b.type)).size};
}

import { PAGE } from './map-data.js';
import {cultivatedCells} from './field-expansion.js';
// Print planned streets, yards and footpaths directly onto the existing cardstock.
// No additional plane, texture, or geometry per parcel is needed.
export function printSettlements(sheet,plan){
 const tex=sheet.material.map,c=tex.image,g=c.getContext('2d'),sx=c.width/(PAGE.x1-PAGE.x0),sz=c.height/(PAGE.z1-PAGE.z0);
 g.save();g.setTransform(sx,0,0,sz,-PAGE.x0*sx,-PAGE.z0*sz);g.globalCompositeOperation='source-over';
 const path=(pts,width,color)=>{if(pts.length<2)return;g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.stroke();};
 for(const link of [...(plan.accessLinks||[]),...(plan.roadLinks||[])]){path(link.points,.90,'rgba(128,109,78,.83)');path(link.points,.68,'rgba(223,207,167,.97)');}
 for(const d of plan.districts){
   for(const b of d.buildings){const p=b.parcel;g.fillStyle=b.type==='house'?'rgba(177,159,115,.56)':'rgba(163,150,125,.72)';g.fillRect(p.x-p.w/2+.12,p.z-p.d/2+.12,p.w-.24,p.d-.24);
     g.strokeStyle='rgba(91,91,60,.43)';g.lineWidth=.09;g.strokeRect(p.x-p.w/2+.12,p.z-p.d/2+.12,p.w-.24,p.d-.24);
     // Small vegetable beds in residential yards, aligned with the building's footprint.
     if(b.type==='house'){g.save();g.translate(b.x,b.z);g.rotate(-b.yaw);g.fillStyle='rgba(91,113,61,.68)';const swap=Math.abs(Math.sin(b.yaw))>.5,half=(swap?p.d:p.w)/2-.18,edge=-(swap?p.w:p.d)/2+.08;g.fillRect(-half,edge,half*2,.28);g.strokeStyle='rgba(221,207,150,.7)';g.lineWidth=.065;for(let x=-half+.12;x<half;x+=.32){g.beginPath();g.moveTo(x,edge);g.lineTo(x,edge+.28);g.stroke();}g.restore();}
     path([b.entrance,b.road],.48,'rgba(220,204,166,.92)');
   }
   for(const line of d.roads){path(line,1.05,'rgba(128,109,78,.83)');path(line,.78,'rgba(223,207,167,.97)');}
 }
 // Agricultural patchwork: alternating crop rows, field boundaries and the working access track.
 const cropColors={wheat:['#b7a66a','#d0bd7c'],barley:['#a99d66','#c1b47e'],vegetables:['#68834c','#92a65e'],cabbage:['#75955b','#a5b576'],potatoes:['#967e52','#ab955c'],olive:['#889463','#a7af78'],vineyard:['#758a58','#9aa36b']};
 for(const f of plan.farms||[]){
   const [base,row]=cropColors[f.crop]||cropColors.wheat;
   const cells=cultivatedCells(f);
   if(cells){
     // Fill the true connected footprint, with continuous row alignment and only exterior boundary strokes.
     const occupied=new Set(cells.map(([x,z])=>x+':'+z));
     g.fillStyle=base;for(const [x,z] of cells)g.fillRect(x-.5,z-.5,1,1);
     g.strokeStyle=row;g.lineWidth=.18;g.beginPath();
     for(const [x,z] of cells)for(const dz of [-.24,.24]){g.moveTo(x-.46,z+dz);g.lineTo(x+.46,z+dz);}
     g.stroke();g.strokeStyle='#776d49';g.lineWidth=.11;g.beginPath();
     for(const [x,z] of cells){
       for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!occupied.has((x+dx)+':'+(z+dz))){
         const a=x+dx*.5,b=z+dz*.5;g.moveTo(a-dz*.5,b-dx*.5);g.lineTo(a+dz*.5,b+dx*.5);
       }
     }
     g.stroke();
   }else{
   g.save();g.translate(f.x,f.z);g.fillStyle=base;g.fillRect(-f.w/2,-f.d/2,f.w,f.d);
   g.strokeStyle='#776d49';g.lineWidth=.12;g.strokeRect(-f.w/2,-f.d/2,f.w,f.d);
   g.strokeStyle=row;g.lineWidth=.22;
   for(let z=-f.d/2+.38;z<f.d/2-.15;z+=.48){g.beginPath();g.moveTo(-f.w/2+.25,z);g.lineTo(f.w/2-.25,z);g.stroke();}
   g.fillStyle='rgba(244,225,177,.32)';g.fillRect(-f.w/2+.08,-f.d/2+.08,f.w-.16,.14);g.restore();
   }
   path(f.road,.8,'rgba(140,118,81,.7)');path(f.road,.55,'rgba(219,197,153,.9)');if(f.workPoint)path([f.gate,f.workPoint],.42,'#c5ad78');
 }
 g.restore();tex.needsUpdate=true;
}

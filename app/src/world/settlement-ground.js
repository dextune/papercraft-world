import { PAGE } from './map-data.js';
// Print planned streets, yards and footpaths directly onto the existing cardstock.
// No additional plane, texture, or geometry per parcel is needed.
export function printSettlements(sheet,plan){
 const tex=sheet.material.map,c=tex.image,g=c.getContext('2d'),sx=c.width/(PAGE.x1-PAGE.x0),sz=c.height/(PAGE.z1-PAGE.z0);
 g.save();g.setTransform(sx,0,0,sz,-PAGE.x0*sx,-PAGE.z0*sz);g.globalCompositeOperation='source-over';
 const path=(pts,width,color)=>{if(pts.length<2)return;g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.stroke();};
 for(const d of plan.districts){
   for(const b of d.buildings){const p=b.parcel;g.fillStyle=b.type==='house'?'rgba(177,159,115,.56)':'rgba(163,150,125,.72)';g.fillRect(p.x-p.w/2+.12,p.z-p.d/2+.12,p.w-.24,p.d-.24);
     g.strokeStyle='rgba(91,91,60,.43)';g.lineWidth=.09;g.strokeRect(p.x-p.w/2+.12,p.z-p.d/2+.12,p.w-.24,p.d-.24);
     // Small vegetable beds in residential yards, aligned with the building's footprint.
     if(b.type==='house'){g.save();g.translate(b.x,b.z);g.rotate(-b.yaw);g.fillStyle='rgba(91,113,61,.68)';g.fillRect(-1.45,-1.78,2.9,.36);g.strokeStyle='rgba(221,207,150,.7)';g.lineWidth=.065;for(let x=-1.32;x<1.4;x+=.32){g.beginPath();g.moveTo(x,-1.78);g.lineTo(x,-1.42);g.stroke();}g.restore();}
     path([b.entrance,b.road],.48,'rgba(220,204,166,.92)');
   }
   for(const line of d.roads){path(line,1.05,'rgba(128,109,78,.83)');path(line,.78,'rgba(223,207,167,.97)');}
 }
 g.restore();tex.needsUpdate=true;
}

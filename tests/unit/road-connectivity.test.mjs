import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {roadComponents,connectRoadComponents} from '../../app/src/world/road-connectivity.js';

test('safe short connector merges served networks without overwriting any occupied cell',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:16,z0:0,z1:12},classify:()=> 'developable'});
 g.reserveLine([[1.5,2.5],[1.5,8.5]],CELL.ROAD,.6);
 g.reserveLine([[11.5,2.5],[11.5,8.5]],CELL.ROAD,.6);
 g.reserve({x:6.5,z:5.5,w:1,d:5},CELL.LEGACY);g.sealBaseline();
 const p={buildings:[{road:[1.5,3.5]},{road:[11.5,3.5]}]};
 const before=g.cells.slice(),denominator=g.report().developableArea;
 const r=connectRoadComponents(g,p,{maxGap:18});
 assert.equal(r.before.servedComponents,2);assert.equal(r.after.servedComponents,1);
 assert.equal(r.links,1);assert.equal(r.after.largestServedBuildings,2);
 assert.equal(g.report().developableArea,denominator);
 assert.equal(g.report().occupiedArea,5);
 for(let i=0;i<before.length;i++)if(before[i]!==CELL.FREE)assert.equal(g.cells[i],before[i]);
 assert.ok(p.roadLinks[0].cells>0);
});
test('no connector crosses an impassable protected strip',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:14,z0:0,z1:10},classify:x=>x>=6&&x<=8?'protected':'developable'});
 g.reserveLine([[2.5,2.5],[2.5,7.5]],CELL.ROAD,.6);
 g.reserveLine([[11.5,2.5],[11.5,7.5]],CELL.ROAD,.6);
 const p={buildings:[{road:[2.5,3.5]},{road:[11.5,3.5]}]};
 const r=connectRoadComponents(g,p);
 assert.equal(r.links,0);assert.equal(r.after.servedComponents,2);
 assert.equal(roadComponents(g,p).summary.disconnectedBuildings,0);
});

test('shared boundary samples preserve exact full-cell safety classification',()=>{
 const bounds={x0:-4,x1:8,z0:-3,z1:7};
 const classify=(x,z)=>x*x+z*z<7?'water':x+z>9?'protected':'developable';
 for(const step of [1,.5,.7]){
   let calls=0;const g=new Occupancy({bounds,step,classify:(x,z)=>{calls++;return classify(x,z);}});
   let naiveCalls=0;
   for(let i=0;i<g.cells.length;i++){
     const [x,z]=g.center(i),c=classify(x,z);naiveCalls++;
     assert.equal(g.cells[i],c==='developable'?CELL.FREE:c==='water'?CELL.WATER:CELL.PROTECTED);
     let ok=c==='developable';
     if(ok)for(const dx of [-step/2,0,step/2])for(const dz of [-step/2,0,step/2])if(dx||dz){naiveCalls++;if(classify(x+dx,z+dz)!=='developable')ok=false;}
     assert.equal(g.safe[i],Number(ok));
   }
   if(step===1||step===.5)assert.ok(calls<naiveCalls*.7);
 }
});

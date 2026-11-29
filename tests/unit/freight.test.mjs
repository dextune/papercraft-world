import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {freightSchedule,freightSamples,freightConflict,FREIGHT_PERIOD} from '../../app/src/systems/transport/freight-schedule.js';
import {planFreight,auditFreight} from '../../app/src/world/freight-planner.js';

test('freight clock is periodic, bounded speed, and unloads only at destination',()=>{
 const route=[[1.5,2.5],[8.5,2.5],[8.5,5.5]],s=freightSchedule(route,7);
 let seen=new Set(),prev=s(0);
 for(let t=.05;t<=FREIGHT_PERIOD;t+=.05){
   const p=s(t);seen.add(p.state);
   assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<=.050001);
   if(p.state==='unloading')assert.deepEqual([p.x,p.z],[8.5,5.5]);
   if(p.state==='return')assert.equal(p.loaded,false);
   prev=p;
 }
 assert.equal(seen.size,4);assert.deepEqual(s(0),s(FREIGHT_PERIOD));assert.deepEqual(s(-1),s(FREIGHT_PERIOD-1));
});
test('separation catches continuous route conflicts including parked carts',()=>{
 const route=[[1.5,2.5],[8.5,2.5]];
 assert.equal(freightConflict(freightSamples(freightSchedule(route,0)),freightSamples(freightSchedule(route,5))),true);
 assert.equal(freightConflict(freightSamples(freightSchedule(route,0)),freightSamples(freightSchedule(route.map(([x,z])=>[x,z+2]),0))),false);
});
test('freight serves only reachable registered receivers and does not change land occupancy',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:22,z0:0,z1:12},classify:()=> 'developable'});
 g.reserveLine([[1.5,2.5],[18.5,2.5]],CELL.ROAD,.65);
 g.reserveLine([[1.5,8.5],[18.5,8.5]],CELL.ROAD,.65);
 const p={buildings:[{id:'m',type:'mill',road:[18.5,2.5]},{id:'h',type:'house',road:[18.5,8.5]}],farms:[{id:'f',crop:'wheat',gate:[1.5,2.5],workerId:'a'},{id:'g',crop:'barley',gate:[1.5,8.5],workerId:'b'}]};
 const before=g.cells.slice(),stats=planFreight(g,p);
 assert.equal(stats.vehicles,1);assert.equal(p.freight[0].destinationId,'m');
 assert.deepEqual(g.cells,before);assert.deepEqual(auditFreight(g,p),[]);
 g.cells[g.index(10.5,2.5)]=CELL.LEGACY;
 assert.ok(auditFreight(g,p).some(x=>x.endsWith(':clearance')));
});

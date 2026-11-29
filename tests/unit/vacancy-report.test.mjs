import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {vacancyReport} from '../../app/src/world/vacancy-report.js';
import {assignFarmWorkers} from '../../app/src/world/roadside-infill.js';

test('vacancy diagnosis accounts for the fixed area without mutating occupancy',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:10,z0:0,z1:8},classify:()=> 'developable'});
 g.reserveLine([[.5,.5],[.5,7.5]],CELL.ROAD,.6);g.sealBaseline();
 g.reserve({x:5.5,z:4,w:1,d:8},CELL.LEGACY);
 const before=g.cells.slice(),r=vacancyReport(g,{access:20});
 assert.equal(r.free,64);assert.equal(r.safe,64);assert.equal(r.reachable,32);assert.equal(r.rectangular,64);
 assert.equal(r.componentCount,2);assert.equal(r.blocks.reduce((s,b)=>s+b.eligible,0),g.report().developableArea);
 assert.deepEqual(g.cells,before);
});
test('farm workers are assigned once and saturated homes do not strand other connected farms',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:10,z0:0,z1:10},classify:()=> 'developable'});
 g.reserveLine([[.5,4.5],[9.5,4.5]],CELL.ROAD,.6);
 const buildings=[{id:'a',type:'house',road:[1.5,4.5],entrance:[1.5,3.5]},{id:'b',type:'house',road:[8.5,4.5],entrance:[8.5,3.5]}];
 const residents=[{id:'ra',homeId:'a',kind:'town'},{id:'rb',homeId:'b',kind:'town'}];
 const farms=[{id:'fa',x:2.5,z:6,gate:[2.5,4.5]},{id:'fb',x:3.5,z:6,gate:[3.5,4.5]}];
 assert.equal(assignFarmWorkers(g,{buildings,residents,farms}),2);
 assert.equal(new Set(farms.map(f=>f.workerId)).size,2);
 assert.deepEqual(residents.map(r=>r.jobId),['fa','fb']);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {reserveFrontierAccess} from '../../app/src/world/frontier-access.js';

test('frontier spur reserves an orthogonal legal path before allocating parcels',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:15,z0:0,z1:12},classify:()=> 'developable'});
 g.reserveLine([[1.5,2.5],[1.5,9.5]],CELL.ROAD,.6);
 g.reserve({x:6.5,z:5.5,w:1,d:5},CELL.LEGACY);
 g.reserve({x:8.5,z:4.5,w:1,d:3},CELL.FIELD);g.sealBaseline();
 const original=g.cells.slice(),before=g.report();
 const result=reserveFrontierAccess(g,{anchors:[[12.5,5.5]],budget:30});
 assert.equal(result.links.length,1);assert.ok(result.newRoadCells>0);
 assert.equal(g.at(12.5,5.5),CELL.ROAD);
 for(let i=0;i<original.length;i++)if(original[i]!==CELL.FREE)assert.equal(g.cells[i],original[i]);
 assert.equal(g.report().developableArea,before.developableArea);
 assert.equal(g.report().occupiedArea,before.occupiedArea);
 assert.ok(!g.canPlace({x:12.5,z:5.5,w:1,d:1}));
 for(const [i,a] of result.links[0].points.entries())if(i){
  const b=result.links[0].points[i-1];assert.ok(a[0]===b[0]||a[1]===b[1]);
 }
});
test('blocked, over-budget and already served goals never change occupancy',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:15,z0:0,z1:12},classify:x=>x>=6&&x<=8?'water':'developable'});
 g.reserveLine([[1.5,2.5],[1.5,9.5]],CELL.ROAD,.6);
 const original=g.cells.slice();
 const result=reserveFrontierAccess(g,{anchors:[[12.5,5.5],[4.5,5.5],[1.5,5.5]],budget:2});
 assert.deepEqual(result.skipped.map(x=>x.reason),['no safe route','budget','already served']);
 assert.equal(result.links.length,0);assert.deepEqual(g.cells,original);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {analyzeBarriers} from '../../tools/qa/analyze-vacancy-barriers.mjs';
test('vacancy barrier analysis separates occupied bottlenecks from impassable terrain without changing the grid',()=>{
 const grid=new Occupancy({bounds:{x0:0,x1:12,z0:0,z1:6},classify:(x)=>x>=8&&x<10?'protected':'developable'});
 grid.reserveLine([[.5,.5],[.5,5.5]],CELL.ROAD,.5);
 grid.reserve({x:3.5,z:3,w:1,d:6},CELL.LEGACY);
 grid.sealBaseline();const before=grid.cells.slice();
 const r=analyzeBarriers(grid);
 assert.ok(r.blockedByOccupiedArea>0);assert.ok(r.isolatedByTerrainArea>0);
 const occupied=r.clusters.find(c=>c.minimumOccupiedCells===1);
 assert.ok(occupied);assert.deepEqual(occupied.blockers,{legacy:1});
 assert.ok(r.clusters.some(c=>c.minimumOccupiedCells===null));
 assert.deepEqual(grid.cells,before);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {planIrregularFields} from '../../app/src/world/irregular-fields.js';

test('irregular field uses L-shaped vacant land, preserves blocked cell and gate',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:8,z0:0,z1:8},classify:()=> 'developable'});
 const allowed=new Set(['2:2','3:2','2:3','3:3','2:4','2:5','3:5','1:2']);
 for(let z=0;z<8;z++)for(let x=0;x<8;x++)if(!allowed.has(x+':'+z))g.reservePoint(x+.5,z+.5,CELL.LEGACY,.4);
 g.reservePoint(1.5,2.5,CELL.ROAD,.4);g.sealBaseline();
 const p={districts:[{x:2,z:2,region:'south'}],farms:[]},before=g.report();
 const result=planIrregularFields(g,p,{limit:1,minCells:6});
 assert.equal(result.count,1);assert.equal(result.area,7);assert.equal(g.at(3.5,4.5),CELL.LEGACY);
 const f=p.farms[0];assert.equal(g.at(...f.gate),CELL.ROAD);assert.equal(g.at(...f.workPoint),CELL.FIELD);
 assert.equal(g.report().developableArea,before.developableArea);
 assert.equal(g.report().occupiedArea,before.occupiedArea+7);
});
test('no invented isolated fields without accessible road',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:8,z0:0,z1:8},classify:()=> 'developable'});
 const p={districts:[{x:2,z:2,region:'south'}],farms:[]};
 assert.equal(planIrregularFields(g,p).count,0);assert.equal(p.farms.length,0);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {landClass,pointInPolygon} from '../../app/src/world/development-mask.js';
import {Occupancy,CELL,createDevelopmentGrid} from '../../app/src/world/occupancy.js';
import {routeToRoad,simplifyOrthogonal} from '../../app/src/world/road-network.js';

test('coast polygon and canal are correctly excluded',()=>{
  assert.equal(landClass(44,-10),'water');assert.equal(landClass(0,70),'water');
  assert.equal(landClass(-98,-62),'protected');assert.equal(landClass(20,-20),'developable');
  assert.equal(pointInPolygon(0,0,[[-1,-1],[1,-1],[1,1],[-1,1]]),true);
});
test('full footprint reservation rejects overlaps and boundaries',()=>{
  const g=new Occupancy({bounds:{x0:0,x1:12,z0:0,z1:12},classify:()=> 'developable'});
  const r={x:4,z:4,w:3,d:3};assert.ok(g.canPlace(r));g.reserve(r,CELL.BUILDING);
  assert.ok(!g.canPlace({x:6,z:4,w:3,d:3}));assert.ok(!g.canPlace({x:0,z:3,w:2,d:2}));
  assert.ok(g.canPlace({x:9,z:9,w:2,d:2}));
});
test('local route avoids blocked cells and joins an existing road',()=>{
  const g=new Occupancy({bounds:{x0:0,x1:12,z0:0,z1:12},classify:()=> 'developable'});
  g.reserve({x:9,z:6,w:1,d:12},CELL.ROAD);g.reserve({x:5,z:5,w:2,d:6},CELL.LEGACY);
  const path=routeToRoad(g,[2,5],25);assert.ok(path.length>0);
  assert.equal(g.at(...path.at(-1)),CELL.ROAD);assert.ok(path.every(p=>[CELL.FREE,CELL.ROAD].includes(g.at(...p))));
  assert.ok(simplifyOrthogonal(path).length<path.length);
});
test('development grid preserves original fields and roads',()=>{
  const g=createDevelopmentGrid();const m=g.report();
  assert.ok(m.counts.road>0);assert.ok(m.counts.field>0);assert.ok(m.counts.free>0);
});

test('coverage denominator remains fixed as new roads are added',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:12,z0:0,z1:12},classify:()=> 'developable'});g.reserve({x:2,z:6,w:1,d:12},CELL.ROAD);g.sealBaseline();
 const before=g.report();g.reserve({x:8,z:6,w:1,d:12},CELL.ROAD);const after=g.report();
 assert.equal(after.developableArea,before.developableArea);assert.equal(after.provisionalCoverage,before.provisionalCoverage);assert.ok(after.newRoadArea>0);
});

test('fast point reservation preserves original rectangular cell coverage',()=>{
 const config={bounds:{x0:0,x1:12,z0:0,z1:12},classify:()=> 'developable'};
 const a=new Occupancy(config),b=new Occupancy(config);
 for(const [x,z,r] of [[5.1,6.3,.55],[1,1,.45],[11.7,11.9,.5],[8,4,1.1]]){
  assert.equal(a.reservePoint(x,z,CELL.LEGACY,r),b.reserve({x,z,w:r*2,d:r*2},CELL.LEGACY));
 }
 assert.deepEqual(a.cells,b.cells);
});

test('terrain edge cells keep their baseline classification but reject new footprints and routes',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:12,z0:0,z1:12},classify:(x)=>x<5.7?'developable':'water'});
 assert.equal(g.at(5.5,3.5),CELL.FREE);
 assert.ok(!g.canPlace({x:5.5,z:3.5,w:.8,d:.8}));
 assert.ok(g.canPlace({x:4.5,z:3.5,w:.8,d:.8}));
 g.reserve({x:4.5,z:8.5,w:1,d:1},CELL.ROAD);
 assert.equal(routeToRoad(g,[5.5,3.5]),null);
});

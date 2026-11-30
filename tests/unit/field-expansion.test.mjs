import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Occupancy,CELL,createDevelopmentGrid} from '../../app/src/world/occupancy.js';
import {originalFieldCells,cultivatedCells,expandCultivatedFields} from '../../app/src/world/field-expansion.js';
import {createLivingPlan} from '../../app/src/world/living-plan.js';
import {routeProtectionCells} from '../../app/src/world/route-protection.js';
import {auditFreight} from '../../app/src/world/freight-planner.js';

test('field growth is connected, bounded, staffed, additive and does not cross occupied land',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:12,z0:0,z1:12},classify:()=> 'developable'});
 const f={id:'a',x:3,z:3,w:2,d:2,gate:[3.5,1.5],workPoint:[3.5,2.5],workerId:'r'};
 g.reserve(f,CELL.FIELD);g.reservePoint(...f.gate,CELL.ROAD,.4);
 g.reserve({x:5,z:3,w:2,d:4},CELL.LEGACY);g.sealBaseline();
 const old=g.cells.slice(),baseline=g.report(),before=structuredClone(f);
 const stats=expandCultivatedFields(g,{farms:[f]});
 assert.equal(stats.count,1);assert.equal(stats.area,4);
 assert.equal(g.report().occupiedArea,baseline.occupiedArea+4);
 assert.equal(g.report().developableArea,baseline.developableArea);
 assert.deepEqual({...f,extensionCells:undefined},{...before,extensionCells:undefined});
 assert.equal(cultivatedCells(f).length,8);
 assert.ok(f.extensionCells.every(p=>old[g.index(...p)]===CELL.FREE));
 assert.ok(old.every((v,i)=>v===CELL.FREE||v===g.cells[i]));
 assert.equal(expandCultivatedFields(g,{farms:[f]}).area,0);
 assert.equal(originalFieldCells({x:3,z:3,w:3,d:3}),null);
});

test('actual frozen legacy world keeps all prior occupied cells and freight while gaining working cultivation',()=>{
 const fixture=JSON.parse(gunzipSync(readFileSync(new URL('../fixtures/living-world/iteration-08-pre-irregular.json.gz',import.meta.url))));
 const make=()=>{const g=createDevelopmentGrid();for(let i=0;i<g.cells.length;i++)if(fixture.cells[i]===CELL.LEGACY)g.cells[i]=CELL.LEGACY;return g;};
 const a=make(),b=make(),before=createLivingPlan(a,{supplemental:false}),after=createLivingPlan(b);
 const p=before.plan,q=after.plan;
 assert.equal(p.farms.length,50);assert.equal(q.farms.length,60);
 assert.equal(after.farmWorkers,60);assert.equal(new Set(q.farms.map(f=>f.workerId)).size,60);
 assert.deepEqual(q.buildings,p.buildings);
 assert.deepEqual(q.freight.slice(0,p.freight.length),p.freight);
 assert.deepEqual(auditFreight(b,q),[]);
 assert.equal(after.connectivity.final.disconnectedFarms,0);
 assert.equal(after.connectivity.final.disconnectedBuildings,0);
 assert.deepEqual(a.eligible,b.eligible);
 assert.ok(a.cells.every((v,i)=>v===CELL.FREE||v===b.cells[i]));
 assert.ok([...routeProtectionCells(a,p.residents)].every(i=>b.cells[i]!==CELL.FIELD));
 for(let i=0;i<p.farms.length;i++){
   const {extensionCells,...rest}=q.farms[i];assert.deepEqual(rest,p.farms[i]);
 }
 const changed=q.residents.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(p.residents[i]));
 assert.equal(changed.length,10);
 assert.ok(changed.every(r=>q.farms.slice(50).some(f=>f.workerId===r.id)));
 assert.equal(b.report().occupiedArea-a.report().occupiedArea,after.supplementalFields.area+after.fieldExpansion.area);
 assert.ok(after.fieldExpansion.area>0);
});

test('resident route protection includes diagonal crossing and body clearance but not distant cells',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:8,z0:0,z1:8},classify:()=> 'developable'});
 const route=[{route:[[.5,.5],[5.5,5.5]]}];
 const blocked=routeProtectionCells(g,route);
 assert.ok(blocked.has(g.index(2.5,2.5)));
 assert.ok(blocked.has(g.index(2.5,3.5)));
 assert.ok(!blocked.has(g.index(2.5,5.5)));
 assert.equal(g.report().occupiedArea,0);
});

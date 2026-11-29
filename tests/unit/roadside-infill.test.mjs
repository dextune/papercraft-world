import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {destinationField,planRoadsideInfill} from '../../app/src/world/roadside-infill.js';
import {planSettlements} from '../../app/src/world/settlement-planner.js';
test('destination routing traverses registered roads only',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:12,z0:0,z1:12},classify:()=> 'developable'});
 g.reserveLine([[2.5,2.5],[2.5,8.5],[8.5,8.5]],CELL.ROAD,.8);
 const field=destinationField(g,[{id:'job',road:[8.5,8.5]}]);const a=field.find([2.5,2.5]);assert.equal(a.target.id,'job');assert.equal(a.distance,12);assert.equal(field.find([4.5,4.5]),null);
});
test('infill grows a real district without overwriting existing parcels',()=>{
 const g=new Occupancy({bounds:{x0:-140,x1:140,z0:-95,z1:75},classify:()=> 'developable'});
 g.reserveLine([[-100.5,-20.5],[100.5,-20.5]],CELL.ROAD,.8);g.sealBaseline();
 const p=planSettlements(g,{profiles:[{id:'central',bounds:[-47,29,-43,0],target:1,style:'timber',facilities:['school','market']}]});
 const before=p.buildings.length;const result=planRoadsideInfill(g,p,{maxAdditional:6});
 assert.equal(result.buildings,6);assert.equal(p.buildings.length,before+6);
 for(let i=0;i<p.buildings.length;i++)for(let j=0;j<i;j++){const a=p.buildings[i].parcel,b=p.buildings[j].parcel;assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.z-b.z)>=(a.d+b.d)/2);}
 const ids=new Set(p.buildings.map(x=>x.id));assert.ok(p.residents.every(r=>ids.has(r.homeId)&&ids.has(r.jobId)));
});

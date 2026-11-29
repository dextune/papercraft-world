import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {planSettlements} from '../../app/src/world/settlement-planner.js';
import {planAgriculture} from '../../app/src/world/agriculture-planner.js';
import {residentSchedule} from '../../app/src/systems/population/resident-schedule.js';
test('deterministic settlement connects to road, reserves plots, and links residents',()=>{
 const make=()=>{const g=new Occupancy({bounds:{x0:0,x1:50,z0:0,z1:40},classify:()=> 'developable'});g.reserveLine([[2,0.5],[2,39.5]],CELL.ROAD);return g;};
 const profiles=[{id:'test',bounds:[3,40,4,34],target:2,style:'stone',facilities:['school','market']}];
 const a=planSettlements(make(),{profiles}),b=planSettlements(make(),{profiles});
 assert.deepEqual(a,b);assert.ok(a.buildings.length>=10);assert.ok(a.residents.length>0);
 assert.equal(new Set(a.buildings.map(x=>x.id)).size,a.buildings.length);
 const ids=new Set(a.buildings.map(x=>x.id));assert.ok(a.residents.every(r=>ids.has(r.homeId)&&ids.has(r.jobId)));
 for(let i=0;i<a.buildings.length;i++)for(let j=0;j<i;j++){const x=a.buildings[i].parcel,y=a.buildings[j].parcel;assert.ok(Math.abs(x.x-y.x)>=(x.w+y.w)/2||Math.abs(x.z-y.z)>=(x.d+y.d)/2);}
});
test('resident clock is deterministic and returns to home without jumping through buildings',()=>{
 const s=residentSchedule([[0,0],[4,0],[4,3]],0,1);
 assert.equal(s(0).state,'home');assert.equal(s(7).x,2);assert.equal(s(12).state,'work');assert.equal(s(22).state,'return');assert.deepEqual(s(0),s(27));assert.deepEqual(s(9),s(9));
});

test('agriculture reserves connected land instead of counting vegetation scatter',()=>{
 const g=new Occupancy({bounds:{x0:-140,x1:140,z0:-95,z1:75},classify:()=> 'developable'});
 g.reserveLine([[-120,-20],[120,-20]],CELL.ROAD,1);g.sealBaseline();const plan={};const f=planAgriculture(g,plan,{maxFields:4});
 assert.equal(f.length,4);assert.ok(f.every(x=>g.at(x.x,x.z)===CELL.FIELD&&x.road.length>0));assert.ok(plan.after.occupiedArea>0);
});

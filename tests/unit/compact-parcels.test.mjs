import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Occupancy,CELL} from '../../app/src/world/occupancy.js';
import {roadDistanceField} from '../../app/src/world/road-network.js';
import {findCompactSite,planCompactParcels} from '../../app/src/world/compact-parcels.js';
import {planMarketGardens} from '../../app/src/world/market-gardens.js';
import {planSettlements} from '../../app/src/world/settlement-planner.js';

test('rectangular lot finds a two-wide strip and keeps its approach outside footprint',()=>{
 const g=new Occupancy({bounds:{x0:0,x1:15,z0:0,z1:15},classify:()=> 'developable'});
 for(let z=.5;z<15;z++)for(let x=.5;x<15;x++)if(!(x>=6&&x<8&&z>=4&&z<7)&&!(x>=6&&x<8&&z>=7&&z<10))g.reservePoint(x,z,CELL.LEGACY,.4);
 g.reserveLine([[6.5,7.5],[6.5,9.5]],CELL.ROAD,.7);
 const field=roadDistanceField(g,10);
 const s=findCompactSite(g,{bounds:[0,15,0,15]},[{x:7,z:5.5}],field);
 assert.ok(s);assert.equal(s.parcel.w*s.parcel.d,6);assert.ok(g.canPlace(s.parcel));assert.ok(s.route.every(([x,z])=>Math.abs(x-s.parcel.x)>=s.parcel.w/2+.34||Math.abs(z-s.parcel.z)>=s.parcel.d/2+.34));
});
test('compact expansion is additive and preserves all earlier footprints and resident references',()=>{
 const g=new Occupancy({bounds:{x0:-140,x1:140,z0:-95,z1:75},classify:()=> 'developable'});
 g.reserveLine([[-100.5,-20.5],[100.5,-20.5]],CELL.ROAD,.8);g.sealBaseline();
 const p=planSettlements(g,{profiles:[{id:'central',bounds:[-47,29,-43,0],target:1,style:'timber',facilities:['school','market']}]});
 p.farms=[];const before=p.buildings.length;
 const result=planCompactParcels(g,p,{limit:6});
 assert.equal(result.buildings,6);assert.equal(p.buildings.length,before+6);
 const fields=planMarketGardens(g,p,{maxFields:3});assert.equal(fields.count,3);
 const all=[...p.buildings.map(b=>b.parcel),...p.farms];
 for(let i=0;i<all.length;i++)for(let j=0;j<i;j++){const a=all[i],b=all[j];assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.z-b.z)>=(a.d+b.d)/2);}
 const homes=new Set(p.buildings.filter(b=>b.type==='house').map(b=>b.id)),jobs=new Set(p.buildings.filter(b=>b.type!=='house').map(b=>b.id));
 assert.ok(p.residents.every(r=>homes.has(r.homeId)&&jobs.has(r.jobId)));
});

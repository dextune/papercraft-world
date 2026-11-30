import test from 'node:test';
import assert from 'node:assert/strict';
import {auditComposition} from '../../tools/qa/audit-composition.mjs';
test('frontage repetition distinguishes aligned rows from rotated or distant neighbors',()=>{
 const districts=[{id:'a',region:'port'},{id:'b',region:'port'}];
 const buildings=[
 {id:'1',districtId:'a',x:0,z:0,yaw:0,type:'house'},
 {id:'2',districtId:'a',x:3,z:0,yaw:Math.PI,type:'market'},
 {id:'3',districtId:'a',x:30,z:0,yaw:.4,type:'house'},
 {id:'4',districtId:'b',x:0,z:1,yaw:.4,type:'house'}];
 const result=auditComposition({districts,buildings}).regions.port;
 assert.equal(result.axisAligned,2);
 assert.equal(result.nearestPairs,2);
 assert.equal(result.parallelPairs,2);
 assert.equal(result.alignedPairs,2);
 assert.equal(result.medianNeighborDistance,3);
 assert.equal(result.homesWithLocalFacility,2);
 assert.equal(result.medianLocalFacilityDistance,15);
 assert.deepEqual(result.facilityTypes,['market']);
 assert.deepEqual(auditComposition({districts,buildings:[...buildings].reverse()}).regions.port,result);
});
test('reject invalid district or pose instead of silently omitting them',()=>{
 assert.throws(()=>auditComposition({districts:[],buildings:[{id:'a'}]}),/Unknown district/);
 assert.throws(()=>auditComposition({districts:[{id:'a',region:'west'}],buildings:[{id:'b',districtId:'a',x:0,z:0,yaw:NaN}]}),/Invalid pose/);
});

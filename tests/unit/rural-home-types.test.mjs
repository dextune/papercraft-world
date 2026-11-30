import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RURAL_TYPES,ISLAND_TYPES,chooseRuralType,islandFootprint} from '../../app/src/assets/buildings/rural-home-types.js';
test('regional recipes stay inside original width, depth and wall envelope',()=>{
 for(const r of [...Object.values(RURAL_TYPES),...Object.values(ISLAND_TYPES)]) {
  assert.ok(r.w>0&&r.w<=1&&r.d>0&&r.d<=1&&r.wall>0&&r.wall<=1);
 }
 assert.equal(new Set(Object.values(RURAL_TYPES).map(r=>r.profile)).size,5);
 for(const r of Object.values(ISLAND_TYPES)){
  const pts=islandFootprint(2*r.w,1.6*r.d,r.cut);
  for(const [x,z] of pts)assert.ok(Math.abs(x)<=1&&z<=0&&z>=-1.6);
  assert.ok(pts.length===4||pts.length===6);
 }
});
test('deterministic assignment uses every recipe before repeating',()=>{
 for(const types of [RURAL_TYPES,ISLAND_TYPES]){
  const run=()=>{const out=[];for(let i=0;i<15;i++)out.push({x:i,z:0,type:chooseRuralType(out,types,i,0)});return out};
  const a=run();assert.deepEqual(a,run());
  assert.equal(new Set(a.slice(0,5).map(p=>p.type)).size,5);
  for(let i=1;i<a.length;i++)assert.notEqual(a[i].type,a[i-1].type);
 }
});

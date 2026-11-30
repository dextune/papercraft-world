import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ROOF_PROFILES,roofSection,assignLegacyRoofs} from '../../app/src/assets/buildings/legacy-roof-profiles.js';
test('five cross sections retain the exact depth and maximum height',()=>{
 const signatures=new Set();
 for(const k of Object.keys(ROOF_PROFILES)){
   const p=roofSection(k,3,1.5);
   assert.deepEqual(p[0],[0,0]);assert.equal(p.at(-1)[0],3);
   assert.equal(Math.max(...p.map(v=>v[1])),1.5);
   assert.ok(p.every(([x,y],i)=>Number.isFinite(y)&&y>=0&&(!i||x>p[i-1][0])));
   signatures.add(JSON.stringify(p));
 }
 assert.equal(signatures.size,5);
});
test('assignment is stable and suppresses nearest-neighbour duplicates',()=>{
 const spots=[[57,-16],[61.5,-15],[65.5,-14.5],[69.5,-13.5],[58.5,-19.5],[63,-19],[68,-18.5],[73,-15],[55,-23],[60,-24],[66,-23],[71,-21],[37.5,-12],[36,-17],[37.8,-22],[34.5,-8]];
 const a=assignLegacyRoofs(spots);
 assert.deepEqual(a,assignLegacyRoofs(spots));assert.equal(new Set(a).size,5);
 for(let i=0;i<spots.length;i++){
  const dist=j=>(spots[i][0]-spots[j][0])**2+(spots[i][1]-spots[j][1])**2;
  const j=spots.map((_,j)=>j).filter(j=>j!==i).sort((j,k)=>dist(j)-dist(k))[0];
  assert.notEqual(a[i],a[j]);
 }
});

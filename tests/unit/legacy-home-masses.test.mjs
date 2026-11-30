import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PORT_HOME_TYPES,portHomeMasses} from '../../app/src/assets/buildings/legacy-home-masses.js';
import {assignLegacyRoofs} from '../../app/src/assets/buildings/legacy-roof-profiles.js';
test('six recipes preserve the old footprint and height envelope',()=>{
 const shapes=new Set();
 for(const kind of Object.keys(PORT_HOME_TYPES)){
  for(const dims of [{w:2.9,d:2.4,wallH:2.2,roofH:1.1},{w:3.9,d:3.1,wallH:3,roofH:1.5}]){
   const parts=portHomeMasses(kind,dims);
   for(const p of parts){
    assert.ok(Math.abs(p.x)+p.w/2+p.overhang<=dims.w/2+.2+1e-9,kind);
    assert.ok(p.z>=0&&p.z+p.d<=dims.d+1e-9,kind);
    assert.ok(p.wallH+p.roofH<=dims.wallH+dims.roofH+1e-9,kind);
   }
   for(let i=1;i<parts.length;i++)assert.ok(Math.abs(parts[i].x-parts[i-1].x)>=(parts[i].w+parts[i-1].w)/2+parts[i].overhang+parts[i-1].overhang,kind);
   if(dims.w===2.9)shapes.add(JSON.stringify(parts.map(({x,z,w,d,wallH,roofH,profile})=>[x,z,w,d,wallH,roofH,profile])));
  }
 }
 assert.equal(shapes.size,6);
});
test('six mass types actually assigned, no nearest repeated types',()=>{
 const spots=[[57,-16],[61.5,-15],[65.5,-14.5],[69.5,-13.5],[58.5,-19.5],[63,-19],[68,-18.5],[73,-15],[55,-23],[60,-24],[66,-23],[71,-21],[37.5,-12],[36,-17],[37.8,-22],[34.5,-8]];
 const a=assignLegacyRoofs(spots,Object.keys(PORT_HOME_TYPES));
 assert.equal(new Set(a).size,6);assert.deepEqual(a,assignLegacyRoofs(spots,Object.keys(PORT_HOME_TYPES)));
 for(let i=0;i<a.length;i++){
  const dist=j=>(spots[i][0]-spots[j][0])**2+(spots[i][1]-spots[j][1])**2;
  const j=spots.map((_,j)=>j).filter(j=>j!==i).sort((j,k)=>dist(j)-dist(k))[0];assert.notEqual(a[i],a[j]);
 }
});

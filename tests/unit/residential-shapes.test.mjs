import test from 'node:test';
import assert from 'node:assert/strict';
import {RESIDENTIAL_SHAPES,REGION_HOUSES,residentialFaces,assignResidentialShapes,residentialFacade,residentialRoofFinish} from '../../app/src/assets/buildings/residential-shapes.js';
test('42 region-specific residential geometries, all finite, nondegenerate and within registered footprint',()=>{
 const signatures=new Set();
 for(const [id,recipe] of Object.entries(RESIDENTIAL_SHAPES)){
   const faces=residentialFaces({w:2,d:2.7},id);
   assert(faces.length>4,id);
   for(const {points} of faces){
     for(const [x,y,z] of points){assert([x,y,z].every(Number.isFinite),id);assert(Math.abs(x)<=1+1e-9&&Math.abs(z)<=1.35+1e-9&&y>=0,id);}
     for(let i=1;i<points.length-1;i++){
       const a=points[i].map((v,j)=>v-points[0][j]),b=points[i+1].map((v,j)=>v-points[0][j]);
       assert(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-8,id);
     }
   }
   // Compare normalized coordinate geometry, independent of texture or variant.
   const sig=JSON.stringify(faces.map(f=>f.points));assert(!signatures.has(sig),id);signatures.add(sig);
   const primary=recipe[0];assert(Math.abs(primary[2]+primary[4]/2-.5)<1e-9,id);
   assert(Math.abs(primary[0])<primary[3]/2,id);
 }
 assert.equal(signatures.size,42);
 assert.equal(new Set(Object.values(REGION_HOUSES).flat()).size,42);
});
test('regional assignment is deterministic, alternates nearest forms and leaves plan intact',()=>{
 const districts=Object.keys(REGION_HOUSES).map(id=>({id,region:id}));
 const buildings=districts.flatMap(d=>[0,1,2,3,4,5,6,7].map(i=>({id:d.id+i,districtId:d.id,type:'house',x:i,z:0})));
 const plan={districts,buildings},before=JSON.stringify(plan),first=assignResidentialShapes(plan);
 assert.equal(JSON.stringify(plan),before);
 assert.deepEqual(first,assignResidentialShapes({districts,buildings:[...buildings].reverse()}));
 for(const d of districts){
   const forms=buildings.filter(b=>b.districtId===d.id).map(b=>first.get(b.id));
   assert.deepEqual(new Set(forms),new Set(REGION_HOUSES[d.id]));
   assert.notEqual(forms[0],forms[1]);
 }
});

test('facade grammar follows primary mass, independent of palette',()=>{
 const values=Object.keys(RESIDENTIAL_SHAPES).map(residentialFacade);
 assert.deepEqual(new Set(values),new Set([3,4,5]));
 assert.equal(residentialFacade('forest-a-frame'),3);
 assert.equal(residentialFacade('canal-stepped'),4);
});

test('roof print grammar follows structural roof, without changing geometry',()=>{
 assert.equal(residentialRoofFinish('oasis-terrace'),'terrace');
 assert.equal(residentialRoofFinish('oasis-vault-annex'),'terrace');
 assert.equal(residentialRoofFinish('fisher-shed'),'standing-seam');
 assert.equal(residentialRoofFinish('courtyard-ell'),'slate');
 assert.equal(residentialRoofFinish('thatch-cottage'),'thatch');
 assert.equal(residentialRoofFinish('forest-a-frame'),'shingle');
});

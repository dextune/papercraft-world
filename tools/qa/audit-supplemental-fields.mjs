// Compare actual exported browser plans from the same seeded world.
// This audit independently samples the old routes instead of calling the
// planner's segment/AABB protection function.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=path=>{const d=JSON.parse(readFileSync(path,'utf8'));return d.plan??d;};
const before=read(process.argv[2]),after=read(process.argv[3]);
assert.deepEqual(after.buildings,before.buildings);
assert.deepEqual(after.freight.slice(0,before.freight.length),before.freight);
assert.equal(after.residents.length,before.residents.length);
assert.equal(after.after.developableArea,before.after.developableArea);
assert.equal(after.after.newRoadArea,before.after.newRoadArea);
const oldWorkers=new Set(before.farms.map(f=>f.workerId));
const newFarms=after.farms.slice(before.farms.length);
for(let i=0;i<before.farms.length;i++){
 const {extensionCells,...rest}=after.farms[i];
 assert.deepEqual(rest,before.farms[i]);
}
const added=newFarms.flatMap(f=>f.cells),expanded=after.farms.flatMap(f=>f.extensionCells||[]);
const newCells=[...added,...expanded],keys=new Set(newCells.map(p=>p.join(':')));
assert.equal(newCells.length,keys.size);
assert.equal(after.after.occupiedArea-before.after.occupiedArea,newCells.length);
const assigned=new Set(after.farms.map(f=>f.workerId));
assert.equal(assigned.size,after.farms.length);
assert.ok(newFarms.every(f=>f.workerId&&!oldWorkers.has(f.workerId)));
const changed=after.residents.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(before.residents[i]));
assert.equal(changed.length,newFarms.length);
assert.ok(changed.every(r=>newFarms.some(f=>f.workerId===r.id&&f.id===r.jobId)));
let samples=0;const collisions=[];
for(const r of before.residents)for(let j=1;j<r.route.length;j++){
 const [ax,az]=r.route[j-1],[bx,bz]=r.route[j],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.1));
 for(let k=0;k<=n;k++){
   const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n;samples++;
   // Cell half-width + conservative sampled clearance (0.20u); sample
   // spacing is 0.1u. A stricter exact 0.22u mask is applied in planning.
   for(let a=Math.floor(x-.20);a<=Math.floor(x+.20);a++)for(let b=Math.floor(z-.20);b<=Math.floor(z+.20);b++)
     if(keys.has((a+.5)+':'+(b+.5)))collisions.push({resident:r.id,x,z,cell:[a+.5,b+.5]});
 }
}
assert.deepEqual(collisions,[]);
console.log(JSON.stringify({buildingsPreserved:before.buildings.length,originalFarmsPreserved:before.farms.length,originalFreightPreserved:before.freight.length,addedFarms:newFarms.length,addedCultivationArea:added.length,extendedCultivationArea:expanded.length,uniqueWorkers:assigned.size,changedResidentJobs:changed.length,unchangedResidentRoutes:before.residents.length-changed.length,oldRouteSamples:samples,oldRouteCollisions:collisions,fixedDenominator:after.after.developableArea,occupiedBefore:before.after.occupiedArea,occupiedAfter:after.after.occupiedArea},null,2));

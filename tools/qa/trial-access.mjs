// Compare the same pre-development legacy reservations with and without access-first planning.
// Reconstruct the original legacy cells from the frozen actual pre-irregular browser fixture.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createDevelopmentGrid,CELL} from '../../app/src/world/occupancy.js';
import {createLivingPlan} from '../../app/src/world/living-plan.js';
import {ACCESS_ANCHORS} from '../../app/src/world/data/access-anchors.js';
const f=JSON.parse(gunzipSync(readFileSync(new URL('../../tests/fixtures/living-world/iteration-08-pre-irregular.json.gz',import.meta.url))));
const base=createDevelopmentGrid();
for(let i=0;i<base.cells.length;i++)if(f.cells[i]===CELL.LEGACY)base.cells[i]=CELL.LEGACY;
const cells=base.cells.slice();
for(const mask of (process.argv.length>2?process.argv.slice(2).map(Number):[0,255])){
 base.cells.set(cells);base.records=[];
 const anchors=ACCESS_ANCHORS.filter((_,i)=>mask&(1<<i));
 const {plan:p,access,connectivity,farmWorkers}=createLivingPlan(base,{anchors});
 const r=base.report(),c=connectivity.final;
 if(cells.some((v,i)=>v!==CELL.FREE&&v!==base.cells[i]))throw new Error('Original occupancy changed');
 console.log(JSON.stringify({mask,paths:access.links.length,road:access.newRoadCells,homes:p.buildings.filter(b=>b.type==='house').length,facilities:p.buildings.filter(b=>b.type!=='house').length,farms:p.farms.length,workers:farmWorkers,districts:p.districts.filter(d=>!d.outpost).length,residents:p.residents.length,occupied:r.occupiedArea,denominator:r.developableArea,components:c.servedComponents,disconnected:c.disconnectedBuildings+c.disconnectedFarms}));
}

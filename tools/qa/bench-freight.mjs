// Paired benchmark against a checked-out reference freight planner, using the
// complete final occupancy and all farms/buildings from a real frozen world.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createDevelopmentGrid,CELL} from '../../app/src/world/occupancy.js';
import {createLivingPlan} from '../../app/src/world/living-plan.js';
import {planFreight,auditFreight} from '../../app/src/world/freight-planner.js';

const {planFreight:reference}=await import(pathToFileURL(resolve(process.argv[2])).href);
const runs=Number(process.argv[3]||9);
const f=JSON.parse(gunzipSync(readFileSync(new URL('../../tests/fixtures/living-world/iteration-08-pre-irregular.json.gz',import.meta.url))));
const g=createDevelopmentGrid();
for(let i=0;i<g.cells.length;i++)if(f.cells[i]===CELL.LEGACY)g.cells[i]=CELL.LEGACY;
const {plan}=createLivingPlan(g);
const cells=g.cells.slice();
const execute=fn=>{
 const p={buildings:plan.buildings,farms:plan.farms};
 const t=performance.now(),stats=fn(g,p),ms=performance.now()-t;
 const digest=createHash('sha256').update(JSON.stringify({stats,freight:p.freight})).digest('hex');
 assert.deepEqual(g.cells,cells);
 return {ms,digest,stats,p};
};
const warm=execute(reference),afterWarm=execute(planFreight);
assert.equal(afterWarm.digest,warm.digest);
assert.deepEqual(auditFreight(g,afterWarm.p),[]);
const before=[],after=[];
for(let i=0;i<runs;i++){
 for(const [fn,list] of (i%2?[[planFreight,after],[reference,before]]:[[reference,before],[planFreight,after]])){
   const r=execute(fn);assert.equal(r.digest,warm.digest);list.push(r.ms);
 }
}
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
console.log(JSON.stringify({runs,node:process.version,digest:warm.digest,stats:warm.stats,beforeMs:before,afterMs:after,beforeMedianMs:median(before),afterMedianMs:median(after)},null,2));

// Reproducible paired CPU benchmark on a pre-irregular-stage occupancy snapshot.
// Usage: node tools/qa/bench-irregular-fields.mjs fixture.json reference-module.mjs [repetitions]
// Reference module must export planIrregularFields and resolve its own dependencies.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Occupancy} from '../../app/src/world/occupancy.js';
import {planIrregularFields} from '../../app/src/world/irregular-fields.js';
const input=readFileSync(process.argv[2]);
const raw=process.argv[2].endsWith('.gz')?gunzipSync(input):input;
const fixture=JSON.parse(raw.toString('utf8'));
const {planIrregularFields:reference}=await import(pathToFileURL(resolve(process.argv[3])).href);
const runs=Number(process.argv[4]||7);
function execute(fn){
 const grid=new Occupancy({bounds:fixture.bounds,step:fixture.step,classify:()=> 'developable'});
 grid.cells.set(fixture.cells);grid.safe.set(fixture.safe);grid.eligible=Uint8Array.from(fixture.eligible);
 const plan={districts:structuredClone(fixture.districts),farms:structuredClone(fixture.farms)};
 const start=performance.now(),stats=fn(grid,plan),ms=performance.now()-start;
 const digest=createHash('sha256').update(JSON.stringify({stats,plan,cells:Array.from(grid.cells),records:grid.records})).digest('hex');
 return {ms,digest,stats};
}
const warm=execute(reference);assert.equal(execute(planIrregularFields).digest,warm.digest);
const before=[],after=[];
for(let i=0;i<runs;i++){
 const entries=i%2===0?[[reference,before],[planIrregularFields,after]]:[[planIrregularFields,after],[reference,before]];
 for(const [fn,list] of entries){const r=execute(fn);assert.equal(r.digest,warm.digest);list.push(r.ms);}
}
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
console.log(JSON.stringify({runs,node:process.version,fixtureSha256:createHash('sha256').update(raw).digest('hex'),digest:warm.digest,stats:warm.stats,beforeMs:before,afterMs:after,beforeMedianMs:median(before),afterMedianMs:median(after)},null,2));

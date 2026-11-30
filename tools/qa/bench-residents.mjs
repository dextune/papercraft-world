import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {residentSchedule} from '../../app/src/systems/population/resident-schedule.js';
const [referencePath,fixturePath]=process.argv.slice(2);
if(!referencePath||!fixturePath)throw new Error('usage: node bench-residents.mjs /baseline/resident-schedule.js /living-plan.json');
const {residentSchedule:reference}=await import(pathToFileURL(referencePath));
const fixture=JSON.parse(fs.readFileSync(fixturePath,'utf8')),residents=(fixture.plan||fixture).residents;
const schedules=f=>residents.map(r=>f(r.route,r.phase,r.kind==='child'?1.3:1.02));
const old=schedules(reference),next=schedules(residentSchedule);
const times=Array.from({length:600},(_,i)=>(i*2.317)%251-35);
const poses=residents.map(()=>({}));
let checked=0;
for(const t of times)for(let i=0;i<residents.length;i++){
 assert.deepEqual(next[i].sampleInto(t,poses[i]),old[i](t));checked++;
}
function run(candidate){
 let sum=0;const start=performance.now();
 for(const t of times)for(let i=0;i<residents.length;i++){
  const p=candidate?next[i].sampleInto(t,poses[i]):Object.assign(poses[i],old[i](t));
  sum+=p.x+p.z+p.yaw;
 }
 return {ms:performance.now()-start,sum};
}
for(let i=0;i<3;i++){run(false);run(true);}
const samples=[];
for(let i=0;i<9;i++){
 let before,after;if(i%2){after=run(true);before=run(false);}else{before=run(false);after=run(true);}
 assert.equal(before.sum,after.sum);samples.push({beforeMs:before.ms,afterMs:after.ms});
}
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
console.log(JSON.stringify({residents:residents.length,checked,frames:times.length,samples,beforeMedianMs:median(samples.map(s=>s.beforeMs)),afterMedianMs:median(samples.map(s=>s.afterMs))},null,2));

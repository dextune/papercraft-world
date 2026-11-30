import {test} from 'node:test';
import assert from 'node:assert/strict';
import {residentSchedule} from '../../app/src/systems/population/resident-schedule.js';
import {routeChunkKey,sweptChunkBounds} from '../../app/src/shared/rendering/swept-chunks.js';

function reference(route,phase=0,speed=1.05){
 const pts=route.filter((p,i)=>!i||Math.hypot(p[0]-route[i-1][0],p[1]-route[i-1][1])>1e-6);
 const lengths=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]));
 const distance=lengths.reduce((a,b)=>a+b,0),walk=distance/speed,home=5,work=8,cycle=2*walk+home+work;
 function sample(s,dir){
  let i=0;while(i<lengths.length-1&&s>lengths[i])s-=lengths[i++];
  const a=pts[i],b=pts[i+1],u=Math.max(0,Math.min(1,s/lengths[i]));
  return {x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,yaw:Math.atan2((b[0]-a[0])*dir,(b[1]-a[1])*dir),moving:true};
 }
 return t=>{
  let u=((t+phase*cycle)%cycle+cycle)%cycle;
  if(u<home)return {...sample(0,1),moving:false,state:'home'};u-=home;
  if(u<walk)return {...sample(u*speed,1),state:'commute'};u-=walk;
  if(u<work)return {...sample(distance,1),moving:false,state:'work'};u-=work;
  return {...sample(distance-u*speed,-1),state:'return'};
 };
}
test('resident output reuse preserves reference pose and exact corner/seek semantics',()=>{
 const routes=[[[0,0],[4,0],[4,3],[1,3]],[[1.23,-3.4],[5.2,7.5],[5.2,7.5],[-14.2,18.3],[15,-3]],[[0,0],[-4,0],[-4,-2],[0,-2]]];
 for(const route of routes)for(const phase of [0,.317,.99])for(const speed of [1,1.02,1.3]){
  const a=reference(route,phase,speed),b=residentSchedule(route,phase,speed),out={};
  for(let t=-100;t<200;t+=.25){assert.equal(b.sampleInto(t,out),out);assert.deepEqual(out,a(t));}
  for(const t of [0,5,9,12,13,20,25,40])assert.deepEqual(b(t),a(t));
 }
});
test('swept chunks enclose the full route and all permitted animated body offsets',()=>{
 const items=[{y:0,schedule:residentSchedule([[-60,-3],[-20,18],[5,2]])},{y:1,schedule:residentSchedule([[-26,9],[1,10]])}];
 const box=sweptChunkBounds(items);assert.deepEqual(box,{min:[-62,-2,-5],max:[7,3,20]});
 assert.equal(routeChunkKey(items[0].schedule.bounds),'-1:0');
 for(const it of items)for(let t=-100;t<200;t+=.33){
  const p=it.schedule(t);
  assert.ok(p.x>=box.min[0]+2&&p.x<=box.max[0]-2&&p.z>=box.min[2]+2&&p.z<=box.max[2]-2);
 }
});

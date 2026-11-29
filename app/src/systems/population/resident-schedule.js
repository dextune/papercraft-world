// A deterministic home -> work/school -> home cycle with pauses and path-length based walking.
// Time derives from the world clock, so seek/restart cannot desynchronize residents.
export function residentSchedule(route,phase=0,speed=1.05){
  const pts=route.filter((p,i)=>!i||Math.hypot(p[0]-route[i-1][0],p[1]-route[i-1][1])>1e-6);
  if(pts.length<2)throw new Error('resident route requires two distinct points');
  const lengths=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]));
  const distance=lengths.reduce((a,b)=>a+b,0),walk=distance/speed,home=5,work=8,cycle=2*walk+home+work;
  function sample(s,dir){
    let i=0;while(i<lengths.length-1&&s>lengths[i])s-=lengths[i++];
    const a=pts[i],b=pts[i+1],u=Math.max(0,Math.min(1,s/lengths[i]));
    return {x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,yaw:Math.atan2((b[0]-a[0])*dir,(b[1]-a[1])*dir),moving:true};
  }
  return t=>{
    let u=((t+phase*cycle)%cycle+cycle)%cycle;
    if(u<home){const p=sample(0,1);return {...p,moving:false,state:'home'};}u-=home;
    if(u<walk)return {...sample(u*speed,1),state:'commute'};u-=walk;
    if(u<work){const p=sample(distance,1);return {...p,moving:false,state:'work'};}u-=work;
    return {...sample(distance-u*speed,-1),state:'return'};
  };
}

// Fixed-period deterministic delivery, with explicit loading and unloading dwell.
export const FREIGHT_PERIOD=160, FREIGHT_SPEED=1.0, FREIGHT_SAMPLE=.5;
// A .35u bounding radius per cart and at most 1u/s per center: distance
// can drop by at most .5u between any time and its nearest half-second sample.
export const FREIGHT_SEPARATION=1.25;
export function freightSchedule(route,phase=0){
 const points=route.filter((p,i)=>!i||p[0]!==route[i-1][0]||p[1]!==route[i-1][1]);
 const lengths=[],yaws=[],ends=[];let total=0;
 for(let i=1;i<points.length;i++){
   const [a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dz=b[1]-a[1];
   lengths.push(Math.hypot(dx,dz));total+=lengths.at(-1);ends.push(total);yaws.push(Math.atan2(dx,dz));
 }
 if(!total||2*total/FREIGHT_SPEED+8>FREIGHT_PERIOD)throw new Error('Invalid freight route length');
 const travel=total/FREIGHT_SPEED,load=FREIGHT_PERIOD-2*travel-4;
 function sample(s,back,loaded,state){
   let i=0;while(i<ends.length-1&&s>ends[i])i++;
   const u=Math.max(0,Math.min(1,(s-(ends[i-1]||0))/lengths[i])),a=points[i],b=points[i+1];
   return {x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,yaw:yaws[i]+(back?Math.PI:0),loaded,state};
 }
 return t=>{
   let u=((t+phase)%FREIGHT_PERIOD+FREIGHT_PERIOD)%FREIGHT_PERIOD;
   if(u<load)return sample(0,false,false,'loading');u-=load;
   if(u<travel)return sample(u*FREIGHT_SPEED,false,true,'outbound');u-=travel;
   if(u<4)return sample(total,true,true,'unloading');u-=4;
   return sample(total-u*FREIGHT_SPEED,true,false,'return');
 };
}
export function freightSamples(schedule){
 const result=new Float32Array(FREIGHT_PERIOD/FREIGHT_SAMPLE*2);
 for(let i=0;i<result.length/2;i++){const p=schedule(i*FREIGHT_SAMPLE);result[2*i]=p.x;result[2*i+1]=p.z;}
 return result;
}
export function freightConflict(a,b,separation=FREIGHT_SEPARATION){
 for(let i=0;i<a.length;i+=2)if((a[i]-b[i])**2+(a[i+1]-b[i+1])**2<separation**2)return true;
 return false;
}


// Each candidate's complete cycle is sampled once, not once per phase.
// The planner tries phase offsets that are exact multiples of FREIGHT_SAMPLE.
// Rotating a periodic sample buffer preserves the original float32 samples.
export function freightTrack(route){
 const samples=freightSamples(freightSchedule(route)),bounds=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<samples.length;i+=2){
   const x=samples[i],z=samples[i+1];
   if(x<bounds[0])bounds[0]=x;if(z<bounds[1])bounds[1]=z;
   if(x>bounds[2])bounds[2]=x;if(z>bounds[3])bounds[3]=z;
 }
 return {samples,bounds};
}
export function freightPhaseOffset(track,phase){
 const step=phase/FREIGHT_SAMPLE;
 if(!Number.isInteger(step))throw new RangeError('Freight phase must align with sample interval');
 const n=track.samples.length;return ((2*step%n)+n)%n;
}
// The closest possible positions of two entire swept bounding boxes give a
// lower bound on separation at every phase. No route pair is skipped if its
// true sampled separation could be smaller than the required distance.
export function freightTracksMayConflict(a,b,separation=FREIGHT_SEPARATION){
 const x=a.bounds,z=b.bounds;
 const dx=Math.max(0,x[0]-z[2],z[0]-x[2]),dz=Math.max(0,x[1]-z[3],z[1]-x[3]);
 return dx*dx+dz*dz<separation*separation;
}
export function freightTrackConflict(a,offsetA,b,offsetB,separation=FREIGHT_SEPARATION){
 const x=a.samples,z=b.samples,n=x.length,threshold=separation*separation;
 let i=offsetA,j=offsetB;
 for(let k=0;k<n;k+=2){
   const dx=x[i]-z[j],dz=x[i+1]-z[j+1];
   if(dx*dx+dz*dz<threshold)return true;
   i+=2;j+=2;if(i===n)i=0;if(j===n)j=0;
 }
 return false;
}

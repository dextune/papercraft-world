// Absolute world time determines a resident's position; no integration state.
export function residentSchedule(route,phase=0,speed=1.05){
  const pts=route.filter((p,i)=>!i||Math.hypot(p[0]-route[i-1][0],p[1]-route[i-1][1])>1e-6);
  if(pts.length<2)throw new Error('resident route requires two distinct points');
  const segments=[];let distance=0;
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for(const [x,z] of pts){minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);}
  for(let i=0;i<pts.length-1;i++){
    const [x,z]=pts[i],[bx,bz]=pts[i+1],dx=bx-x,dz=bz-z,length=Math.hypot(dx,dz);
    segments.push({x,z,dx,dz,length,yaw:Math.atan2(dx,dz),reverseYaw:Math.atan2(-dx,-dz)});
    distance+=length;
  }
  const walk=distance/speed,home=5,work=8,cycle=2*walk+home+work,offset=phase*cycle;
  // Preserve the original sequential subtraction, including its tie behavior at
  // corners. Lengths and headings are invariant and evaluated just once.
  function sample(s,reverse,out){
    let i=0;while(i<segments.length-1&&s>segments[i].length)s-=segments[i++].length;
    const a=segments[i],u=Math.max(0,Math.min(1,s/a.length));
    out.x=a.x+a.dx*u;out.z=a.z+a.dz*u;out.yaw=reverse?a.reverseYaw:a.yaw;
  }
  const homePose={},workPose={};
  sample(0,false,homePose);sample(distance,false,workPose);
  function sampleInto(t,out){
    let u=((t+offset)%cycle+cycle)%cycle;
    if(u<home){out.x=homePose.x;out.z=homePose.z;out.yaw=homePose.yaw;out.moving=false;out.state='home';return out;}u-=home;
    if(u<walk){sample(u*speed,false,out);out.moving=true;out.state='commute';return out;}u-=walk;
    if(u<work){out.x=workPose.x;out.z=workPose.z;out.yaw=workPose.yaw;out.moving=false;out.state='work';return out;}u-=work;
    sample(distance-u*speed,true,out);out.moving=true;out.state='return';return out;
  }
  const schedule=t=>sampleInto(t,{});
  schedule.sampleInto=sampleInto;
  schedule.bounds=Object.freeze({minX,minZ,maxX,maxZ});
  return schedule;
}

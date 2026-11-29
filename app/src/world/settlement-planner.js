import { CELL } from './occupancy.js';
import { routeToRoad, simplifyOrthogonal } from './road-network.js';
import { PROFILES } from './data/settlement-profiles.js';

const PLOT=3.8, GAP=5, OFFSET=3.4;
function layoutAt(grid,x,z,axis,n){
  const street={x,z,w:axis?n*GAP+1:.8,d:axis?.8:n*GAP+1};
  if(!grid.canPlace(street,[CELL.FREE,CELL.ROAD]))return null;
  const plots=[];
  for(let i=0;i<n;i++)for(const side of [-1,1]){
    const along=(i-(n-1)/2)*GAP;
    const px=x+(axis?along:side*OFFSET),pz=z+(axis?side*OFFSET:along);
    const rect={x:px,z:pz,w:PLOT,d:PLOT};
    if(!grid.canPlace(rect))continue;
    const entrance=[px-(axis?0:side*1.45),pz-(axis?side*1.45:0)];
    const road=[px-(axis?0:side*OFFSET),pz-(axis?side*OFFSET:0)];
    const yaw=axis?(side<0?0:Math.PI):(side<0?Math.PI/2:-Math.PI/2);
    plots.push({...rect,entrance,road,yaw,along,side});
  }
  if(plots.length<Math.max(5,n))return null;
  return {x,z,axis,n,street,plots,score:plots.length};
}
function selectLayout(grid,profile,previous){
  const [x0,x1,z0,z1]=profile.bounds;const choices=[];
  for(let z=z0+2.5;z<z1-2;z+=3)for(let x=x0+2.5;x<x1-2;x+=3){
    if(previous.some(s=>Math.hypot(s.x-x,s.z-z)<10))continue;
    for(const axis of [0,1])for(const n of [5,4,3]){
      const l=layoutAt(grid,x,z,axis,n);
      if(l)choices.push(l);
    }
  }
  choices.sort((a,b)=>b.score-a.score||b.n-a.n||a.z-b.z||a.x-b.x);
  for(const l of choices.slice(0,100)){
    const ends=[-1,1].map(sign=>[l.x+(l.axis?sign*l.n*GAP/2:0),l.z+(l.axis?0:sign*l.n*GAP/2)]);
    const routes=ends.map(p=>routeToRoad(grid,p,28)).filter(Boolean).sort((a,b)=>a.length-b.length);
    if(!routes.length)continue;
    const route=routes[0];const end=route[0];
    // The connector must not cut through any planned parcel.
    const plots=l.plots.filter(p=>!route.some(([x,z])=>Math.abs(x-p.x)<p.w/2+.6&&Math.abs(z-p.z)<p.d/2+.6));
    if(plots.length<5)continue;
    const spine=ends.map(p=>grid.center(grid.index(...p)));
    if(spine.some(p=>!p.every(Number.isFinite)))continue;
    return {...l,plots,connector:simplifyOrthogonal(route),spine};
  }
  return null;
}

export function planSettlements(grid,{profiles=PROFILES,maxDistricts=20}={}){
  const before=grid.report(),districts=[],buildings=[],residents=[],failed=[];
  for(const profile of profiles)for(let k=0;k<profile.target&&districts.length<maxDistricts;k++){
    const chosen=selectLayout(grid,profile,districts);
    if(!chosen){failed.push({region:profile.id,attempt:k,reason:'no connected free street with five plots'});continue;}
    const id=profile.id+'-'+(k+1);
    grid.reserve(chosen.street,CELL.ROAD);
    grid.reserveLine(chosen.connector,CELL.ROAD,.8);
    const district={id,region:profile.id,style:profile.style,x:chosen.x,z:chosen.z,roads:[chosen.spine,chosen.connector],buildings:[],residents:[]};
    const slots=chosen.plots.filter(p=>grid.canPlace(p));
    // Reserve all footprints before allocating residents; two or three useful facilities per village.
    const facilityCount=Math.min(3,Math.max(2,Math.floor(slots.length/3)));
    for(let i=0;i<slots.length;i++){
      const p=slots[i],facility=i<facilityCount;
      const type=facility?profile.facilities[(k*2+i)%profile.facilities.length]:'house';
      const building={id:id+'-b'+(i+1),districtId:id,type,style:profile.style,x:p.x,z:p.z,w:facility?3.0:2.7,d:facility?2.9:2.5,yaw:p.yaw,entrance:p.entrance,road:p.road,variant:(i+k)%3,parcel:{x:p.x,z:p.z,w:p.w,d:p.d}};
      grid.reserve(p,CELL.GARDEN,{id:building.id+'-parcel'});
      // Grid cells are conservative; register real footprint separately from yard.
      const swap=Math.abs(Math.sin(p.yaw))>.5;
      grid.reserve({x:p.x,z:p.z,w:swap?building.d:building.w,d:swap?building.w:building.d},CELL.BUILDING,{id:building.id,overwrite:true});
      buildings.push(building);district.buildings.push(building);
    }
    const homes=district.buildings.filter(b=>b.type==='house'),jobs=district.buildings.filter(b=>b.type!=='house');
    if(jobs.length)for(let i=0;i<homes.length;i++){
      const home=homes[i];
      for(let j=0;j<3;j++){
        const job=jobs[(i+j)%jobs.length],r={id:home.id+'-r'+j,homeId:home.id,jobId:job.id,districtId:id,kind:j===0?'merchant':j===2?'child':'town',
          route:[home.entrance,home.road,job.road,job.entrance],phase:(i*.173+j*.31+k*.13)%1};
        residents.push(r);district.residents.push(r);
      }
    }
    if(district.buildings.length)districts.push(district);
  }
  return {districts,buildings,residents,failed,before,after:grid.report()};
}

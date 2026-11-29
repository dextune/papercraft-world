import { CELL } from './occupancy.js';
import { roadDistanceField, simplifyOrthogonal } from './road-network.js';
import { PROFILES } from './data/settlement-profiles.js';

const LARGE={plot:3.8,gap:5,offset:3.4,ns:[5,4,3],min:5,stride:3,spacing:10};
const COMPACT={plot:3.0,gap:4,offset:2.6,ns:[3,2],min:3,stride:1,spacing:7};
function layoutAt(grid,x,z,axis,n,config){
  const {plot,gap,offset,min}=config;
  const street={x,z,w:axis?n*gap+1:.8,d:axis?.8:n*gap+1};
  if(!grid.canPlace(street,[CELL.FREE,CELL.ROAD]))return null;
  const plots=[];
  for(let i=0;i<n;i++)for(const side of [-1,1]){
    const along=(i-(n-1)/2)*gap;
    const px=x+(axis?along:side*offset),pz=z+(axis?side*offset:along);
    const rect={x:px,z:pz,w:plot,d:plot};
    if(!grid.canPlace(rect))continue;
    const road=[px-(axis?0:side*offset),pz-(axis?side*offset:0)];
    const yaw=axis?(side<0?0:Math.PI):(side<0?Math.PI/2:-Math.PI/2);
    plots.push({...rect,road,yaw,along,side});
  }
  if(plots.length<min)return null;
  return {x,z,axis,n,street,plots};
}
function selectLayout(grid,profile,previous,config){
  const [x0,x1,z0,z1]=profile.bounds,{gap,ns,min,stride,spacing}=config,choices=[],field=roadDistanceField(grid,34);
  for(let z=z0+2.5;z<z1-2;z+=stride)for(let x=x0+2.5;x<x1-2;x+=stride){
    if(previous.some(s=>Math.hypot(s.x-x,s.z-z)<spacing))continue;
    for(const axis of [0,1])for(const n of ns){
      const l=layoutAt(grid,x,z,axis,n,config);if(!l)continue;
      const ends=[-1,1].map(sign=>[l.x+(axis?sign*n*gap/2:0),l.z+(axis?0:sign*n*gap/2)]);
      const ds=ends.map(p=>field.distance(...p));const d=Math.min(...ds);if(!Number.isFinite(d))continue;
      choices.push({...l,ends,end:ends[ds[0]<=ds[1]?0:1],score:l.plots.length*12-d*.3+n*.1});
    }
  }
  choices.sort((a,b)=>b.score-a.score||a.z-b.z||a.x-b.x);
  for(const l of choices){
    const route=field.route(...l.end);if(!route)continue;
    const plots=l.plots.filter(p=>!route.some(([x,z])=>Math.abs(x-p.x)<p.w/2+.55&&Math.abs(z-p.z)<p.d/2+.55));
    if(plots.length<min)continue;
    const spine=l.ends.map(p=>grid.center(grid.index(...p)));
    if(spine.some(p=>!p.every(Number.isFinite)))continue;
    return {...l,plots,connector:simplifyOrthogonal(route),spine};
  }
  return null;
}

export function planSettlements(grid,{profiles=PROFILES,maxDistricts=20}={}){
  const before=grid.report(),districts=[],buildings=[],residents=[],failed=[];
  function addDistrict(profile,chosen,k,compact){
    const id=profile.id+'-'+(k+1);
    grid.reserve(chosen.street,CELL.ROAD);
    grid.reserveLine(chosen.connector,CELL.ROAD,.8);
    const district={id,region:profile.id,style:profile.style,x:chosen.x,z:chosen.z,compact,roads:[chosen.spine,chosen.connector],buildings:[],residents:[]};
    const slots=chosen.plots.filter(p=>grid.canPlace(p));
    const facilityCount=Math.min(3,Math.max(1,Math.floor(slots.length/3)));
    for(let i=0;i<slots.length;i++){
      const p=slots[i];if(!grid.canPlace(p))continue;
      const facility=i<facilityCount,type=facility?profile.facilities[(k*2+i)%profile.facilities.length]:'house';
      const w=compact?(facility?2.45:2.3):(facility?3.0:2.7),d=compact?(facility?2.25:2.1):(facility?2.9:2.5);
      const entrance=[p.x+Math.sin(p.yaw)*(d/2+.18),p.z+Math.cos(p.yaw)*(d/2+.18)];
      const building={id:id+'-b'+(i+1),districtId:id,type,style:profile.style,x:p.x,z:p.z,w,d,yaw:p.yaw,entrance,road:p.road,variant:(i+k)%3,parcel:{x:p.x,z:p.z,w:p.w,d:p.d}};
      grid.reserve(p,CELL.GARDEN,{id:building.id+'-parcel'});
      const swap=Math.abs(Math.sin(p.yaw))>.5;
      grid.reserve({x:p.x,z:p.z,w:swap?building.d:building.w,d:swap?building.w:building.d},CELL.BUILDING,{id:building.id,overwrite:true});
      buildings.push(building);district.buildings.push(building);
    }
    const homes=district.buildings.filter(b=>b.type==='house'),jobs=district.buildings.filter(b=>b.type!=='house');
    if(jobs.length)for(let i=0;i<homes.length;i++){
      const home=homes[i];for(let j=0;j<3;j++){
        const job=jobs[(i+j)%jobs.length],r={id:home.id+'-r'+j,homeId:home.id,jobId:job.id,districtId:id,kind:j===0?'merchant':j===2?'child':'town',
          route:[home.entrance,home.road,job.road,job.entrance],phase:(i*.173+j*.31+k*.13)%1};
        residents.push(r);district.residents.push(r);
      }
    }
    if(district.buildings.length){districts.push(district);return true;}return false;
  }
  // Largest coherent streets first, then compact hamlets on irregular vacant parcels.
  for(const config of [LARGE,COMPACT])for(const profile of profiles){
    let k=districts.filter(d=>d.region===profile.id).length;
    while(k<profile.target&&districts.length<maxDistricts){
      const chosen=selectLayout(grid,profile,districts,config);
      if(!chosen||!addDistrict(profile,chosen,k,config===COMPACT))break;
      k++;
    }
  }
  for(const profile of profiles){
    const count=districts.filter(d=>d.region===profile.id).length;
    if(count<profile.target)failed.push({region:profile.id,missing:profile.target-count,reason:'no connected vacant large or compact block'});
  }
  return {districts,buildings,residents,failed,before,after:grid.report()};
}

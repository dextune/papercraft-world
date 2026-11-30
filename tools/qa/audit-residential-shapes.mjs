import fs from 'node:fs';
import {assignResidentialShapes,REGION_HOUSES} from '../../app/src/assets/buildings/residential-shapes.js';
const raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),plan=raw.plan??raw;
const shapes=assignResidentialShapes(plan),homes=plan.buildings.filter(b=>b.type==='house'),regions=new Map(plan.districts.map(d=>[d.id,d.region]));
const stats={homes:homes.length,regional:{},nearestRepeat:0,nearestPairs:0,baselinePrimaryRoof:'gable',baselinePrimaryRoofRepeat:1};
for(const b of homes){
 const region=regions.get(b.districtId)||'unknown',r=stats.regional[region]??={homes:0,shapes:{},nearestRepeat:0,nearestPairs:0};
 r.homes++;const id=shapes.get(b.id);
 r.shapes[id]=(r.shapes[id]||0)+1;
 let nearest=null,dist=Infinity;
 for(const a of homes){
  if(a.id===b.id||regions.get(a.districtId)!==region)continue;
  const d=(a.x-b.x)**2+(a.z-b.z)**2;
  if(d<dist||(d===dist&&a.id<nearest?.id)){dist=d;nearest=a;}
 }
 if(nearest){r.nearestPairs++;stats.nearestPairs++;if(shapes.get(nearest.id)===id){r.nearestRepeat++;stats.nearestRepeat++;}}
}
for(const r of Object.values(stats.regional)){r.dominantShare=Math.max(...Object.values(r.shapes))/r.homes;r.repeatRate=r.nearestPairs?r.nearestRepeat/r.nearestPairs:null;}
stats.repeatRate=stats.nearestPairs?stats.nearestRepeat/stats.nearestPairs:null;
console.log(JSON.stringify(stats,null,2));

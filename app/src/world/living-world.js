import { createDevelopmentGrid, CELL } from './occupancy.js';
import { inventoryLegacy } from './legacy-inventory.js';
import { planAgriculture } from './agriculture-planner.js';
import { planSettlements } from './settlement-planner.js';
import { renderSettlementBuildings } from '../assets/buildings/settlement-buildings.js';
import { printSettlements } from './settlement-ground.js';
import { residentSchedule } from '../systems/population/resident-schedule.js';

export function buildLivingWorld(H,folk,sheet,{ignored=new Set()}={}){
 const grid=createDevelopmentGrid(),legacy=inventoryLegacy(H,grid,ignored);
 const plan=planSettlements(grid);planAgriculture(grid,plan);
 const render=renderSettlementBuildings(H,plan);printSettlements(sheet,plan);
 for(const r of plan.residents){
   const schedule=residentSchedule(r.route,r.phase,r.kind==='child'?1.3:1.02);
   const pose=schedule(0);folk.add(pose.x,pose.z,{kind:r.kind,yaw:pose.yaw,schedule});
 }
 const stats={districts:plan.districts.length,buildings:plan.buildings.length,houses:plan.buildings.filter(b=>b.type==='house').length,
   facilities:plan.buildings.filter(b=>b.type!=='house').length,residents:plan.residents.length,farms:plan.farms.length,legacy,render,
   regionCounts:Object.fromEntries([...new Set(plan.districts.map(d=>d.region))].map(r=>[r,plan.districts.filter(d=>d.region===r).length])),
   before:plan.before,after:plan.after,failed:plan.failed};
 return {grid,plan,stats,occupied:(x,z)=>[CELL.BUILDING,CELL.GARDEN,CELL.PLAZA,CELL.FIELD].includes(grid.at(x,z))};
}

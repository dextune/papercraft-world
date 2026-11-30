import { createDevelopmentGrid, CELL } from './occupancy.js';
import { createLivingPlan } from './living-plan.js';
import { inventoryLegacy } from './legacy-inventory.js';
import { renderSettlementBuildings } from '../assets/buildings/settlement-buildings.js';
import { printSettlements } from './settlement-ground.js';
import {renderFreight} from '../assets/vehicles/freight-cart.js';
import { residentSchedule } from '../systems/population/resident-schedule.js';

export function buildLivingWorld(H,folk,sheet,{ignored=new Set()}={}){
 const stageMs={};let last=performance.now();
 const stage=name=>{const t=performance.now();stageMs[name]=Math.round(t-last);last=t;};
 const grid=createDevelopmentGrid();stage('grid');
 const legacy=inventoryLegacy(H,grid,ignored);stage('legacyInventory');
 const {plan,access,connectivity,finalGardens,finalParcels,irregularFields,supplementalFields,fieldExpansion,farmWorkers,freight,vacancy}=createLivingPlan(grid,{stage});
 const render=renderSettlementBuildings(H,plan);const freightRender=renderFreight(H,plan.freight);printSettlements(sheet,plan);stage('renderAndPrint');
 for(const r of plan.residents){
   const schedule=residentSchedule(r.route,r.phase,r.kind==='child'?1.3:1.02);
   const pose=schedule(0);folk.add(pose.x,pose.z,{kind:r.kind,yaw:pose.yaw,schedule});
 }
 stage('population');
 const stats={districts:plan.districts.filter(d=>!d.outpost).length,buildings:plan.buildings.length,houses:plan.buildings.filter(b=>b.type==='house').length,
   facilities:plan.buildings.filter(b=>b.type!=='house').length,residents:plan.residents.length,farms:plan.farms.length,farmWorkers,infill:plan.infill,compactParcels:plan.compactParcels,marketGardens:plan.marketGardens,frontierParcels:plan.frontierParcels,frontierGardens:plan.frontierGardens,connectivity,finalParcels,finalGardens,access,irregularFields,supplementalFields,fieldExpansion,freight,freightRender,vacancy,legacy,render,stageMs,
   regionCounts:Object.fromEntries([...new Set(plan.districts.map(d=>d.region))].map(r=>[r,plan.districts.filter(d=>d.region===r).length])),
   before:plan.before,after:plan.after,failed:plan.failed};
 return {grid,plan,stats,occupied:(x,z)=>[CELL.BUILDING,CELL.GARDEN,CELL.PLAZA,CELL.FIELD].includes(grid.at(x,z)) || (grid.at(x,z)===CELL.ROAD&&grid.eligible?.[grid.index(x,z)])};
}

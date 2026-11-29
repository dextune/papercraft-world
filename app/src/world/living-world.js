import { createDevelopmentGrid, CELL } from './occupancy.js';
import { connectRoadComponents, roadComponents } from './road-connectivity.js';
import { vacancyReport } from './vacancy-report.js';
import { inventoryLegacy } from './legacy-inventory.js';
import { planRoadsideInfill, assignFarmWorkers } from './roadside-infill.js';
import { planCompactParcels } from './compact-parcels.js';
import { planIrregularFields } from './irregular-fields.js';
import { planMarketGardens } from './market-gardens.js';
import { planAgriculture } from './agriculture-planner.js';
import { planSettlements } from './settlement-planner.js';
import { renderSettlementBuildings } from '../assets/buildings/settlement-buildings.js';
import { printSettlements } from './settlement-ground.js';
import { residentSchedule } from '../systems/population/resident-schedule.js';

export function buildLivingWorld(H,folk,sheet,{ignored=new Set()}={}){
 const stageMs={};let last=performance.now();
 const stage=name=>{const t=performance.now();stageMs[name]=Math.round(t-last);last=t;};
 const grid=createDevelopmentGrid();stage('grid');
 const legacy=inventoryLegacy(H,grid,ignored);stage('legacyInventory');
 const plan=planSettlements(grid);stage('settlements');
 planAgriculture(grid,plan);stage('agriculture');
 planRoadsideInfill(grid,plan);stage('infill');
 planAgriculture(grid,plan,{maxFields:55,stride:1,compact:true});stage('compactFields');
 planCompactParcels(grid,plan);stage('compactParcels');
 planMarketGardens(grid,plan);stage('marketGardens');
 planCompactParcels(grid,plan,{limit:75,perRegion:20,margin:12,maxDistance:38,maxRadius:45,shapes:[[4,4],[3,3],[2,3]],allowNewDistrict:true,label:'frontier'});stage('frontierParcels');
 planMarketGardens(grid,plan,{maxFields:48,perRegion:8,margin:12,maxDistance:30,maxRadius:42,shapes:[[7,5],[5,4],[4,3],[3,4],[3,2],[2,3]]});stage('frontierGardens');
 const connectivity=connectRoadComponents(grid,plan);stage('roadConnectivity');
 // Preserve actual crop sites before spending the remaining small plots on houses.
 const finalGardens=planMarketGardens(grid,plan,{maxFields:44,perRegion:8,margin:20,maxDistance:50,maxRadius:60,record:false,shapes:[[8,5],[5,4],[4,3],[3,3],[3,2],[2,3]]});stage('connectorGardens');
 const finalParcels=planCompactParcels(grid,plan,{limit:48,perRegion:12,margin:20,maxDistance:60,maxRadius:60,shapes:[[3,3],[2,3],[2,2]],label:'connector'});stage('connectorParcels');
 const irregularFields=planIrregularFields(grid,plan);stage('irregularFields');
 connectivity.final=roadComponents(grid,plan).summary;
 const farmWorkers=assignFarmWorkers(grid,plan);stage('farmWorkers');
 const vacancy=vacancyReport(grid);stage('vacancyReport');
 const render=renderSettlementBuildings(H,plan);printSettlements(sheet,plan);stage('renderAndPrint');
 for(const r of plan.residents){
   const schedule=residentSchedule(r.route,r.phase,r.kind==='child'?1.3:1.02);
   const pose=schedule(0);folk.add(pose.x,pose.z,{kind:r.kind,yaw:pose.yaw,schedule});
 }
 stage('population');
 const stats={districts:plan.districts.filter(d=>!d.outpost).length,buildings:plan.buildings.length,houses:plan.buildings.filter(b=>b.type==='house').length,
   facilities:plan.buildings.filter(b=>b.type!=='house').length,residents:plan.residents.length,farms:plan.farms.length,farmWorkers,infill:plan.infill,compactParcels:plan.compactParcels,marketGardens:plan.marketGardens,frontierParcels:plan.frontierParcels,frontierGardens:plan.frontierGardens,connectivity,finalParcels,finalGardens,irregularFields,vacancy,legacy,render,stageMs,
   regionCounts:Object.fromEntries([...new Set(plan.districts.map(d=>d.region))].map(r=>[r,plan.districts.filter(d=>d.region===r).length])),
   before:plan.before,after:plan.after,failed:plan.failed};
 return {grid,plan,stats,occupied:(x,z)=>[CELL.BUILDING,CELL.GARDEN,CELL.PLAZA,CELL.FIELD].includes(grid.at(x,z)) || (grid.at(x,z)===CELL.ROAD&&grid.eligible?.[grid.index(x,z)])};
}

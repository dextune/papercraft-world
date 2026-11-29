import { connectRoadComponents, roadComponents } from './road-connectivity.js';
import { vacancyReport } from './vacancy-report.js';
import { planRoadsideInfill, assignFarmWorkers } from './roadside-infill.js';
import { planCompactParcels } from './compact-parcels.js';
import { planIrregularFields } from './irregular-fields.js';
import { planMarketGardens } from './market-gardens.js';
import { planAgriculture } from './agriculture-planner.js';
import { planSettlements } from './settlement-planner.js';
import {reserveFrontierAccess} from './frontier-access.js';
import {planFreight} from './freight-planner.js';
import {ACCESS_ANCHORS} from './data/access-anchors.js';

// Shared pure planning pipeline for the browser and repeatable offline QA.
export function createLivingPlan(grid,{anchors=ACCESS_ANCHORS,stage=()=>{}}={}){
 const access=reserveFrontierAccess(grid,{anchors});stage('frontierAccess');
 const plan=planSettlements(grid);
 plan.accessLinks=access.links;stage('settlements');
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
 const freight=planFreight(grid,plan);stage('freight');
 const vacancy=vacancyReport(grid);stage('vacancyReport');
 return {plan,access,connectivity,finalGardens,finalParcels,irregularFields,farmWorkers,freight,vacancy};
}

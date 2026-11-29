import { PAGE, ROADS, ROADS_EXT, FIELD_PATCHES } from './map-data.js';
import { landClass } from './development-mask.js';

export const CELL = Object.freeze({ FREE:0, WATER:1, PROTECTED:2, LEGACY:3, ROAD:4, FIELD:5, BUILDING:6, PLAZA:7, GARDEN:8 });
export class Occupancy {
  constructor({bounds=PAGE,step=1,classify=landClass}={}) {
    this.bounds=bounds;this.step=step;this.w=Math.ceil((bounds.x1-bounds.x0)/step);this.h=Math.ceil((bounds.z1-bounds.z0)/step);
    this.cells=new Uint8Array(this.w*this.h);
    this.safe=new Uint8Array(this.cells.length);
    this.records=[];
    // Adjacent cells share corner and edge samples. Cache the half-step lattice
    // only for exact integer/half-integer spacing and integer origins; preserve
    // the original floating-point sample coordinates for other custom grids.
    const exact=Number.isSafeInteger(step*2)&&Number.isSafeInteger(bounds.x0)&&Number.isSafeInteger(bounds.z0);
    const pitch=2*this.w+1,cache=exact?new Uint8Array(pitch*(2*this.h+1)):null,h=step*.5;
    for(let i=0;i<this.cells.length;i++){
      const [x,z]=this.center(i),c=classify(x,z);this.cells[i]=c==='developable'?CELL.FREE:c==='water'?CELL.WATER:CELL.PROTECTED;
      if(c!=='developable')continue;
      let ok=true;const cx=2*(i%this.w)+1,cz=2*Math.floor(i/this.w)+1;
      check:for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
        if(!dx&&!dz)continue;
        const k=(cz+dz)*pitch+cx+dx;
        let v=cache?cache[k]:0;
        if(!v){v=classify(x+dx*h,z+dz*h)==='developable'?1:2;if(cache)cache[k]=v;}
        if(v!==1){ok=false;break check;}
      }
      this.safe[i]=ok?1:0;
    }
  }
  index(x,z){const a=Math.floor((x-this.bounds.x0)/this.step),b=Math.floor((z-this.bounds.z0)/this.step);return a<0||a>=this.w||b<0||b>=this.h?-1:b*this.w+a;}
  center(i){return [this.bounds.x0+(i%this.w+.5)*this.step,this.bounds.z0+(Math.floor(i/this.w)+.5)*this.step];}
  at(x,z){const i=this.index(x,z);return i<0?CELL.PROTECTED:this.cells[i];}
  indices(rect){
    const {x,z,w,d}=rect;
    const a=Math.floor((x-w/2-this.bounds.x0)/this.step),b=Math.floor((x+w/2-1e-8-this.bounds.x0)/this.step);
    const c=Math.floor((z-d/2-this.bounds.z0)/this.step),e=Math.floor((z+d/2-1e-8-this.bounds.z0)/this.step);
    if(a<0||c<0||b>=this.w||e>=this.h)return [];
    const out=[];for(let j=c;j<=e;j++)for(let i=a;i<=b;i++)out.push(j*this.w+i);return out;
  }
  canPlace({x,z,w,d},allowed=[CELL.FREE]){
    const a=Math.floor((x-w/2-this.bounds.x0)/this.step),b=Math.floor((x+w/2-1e-8-this.bounds.x0)/this.step);
    const c=Math.floor((z-d/2-this.bounds.z0)/this.step),e=Math.floor((z+d/2-1e-8-this.bounds.z0)/this.step);
    if(!Number.isFinite(a+b+c+e)||a<0||c<0||b>=this.w||e>=this.h||a>b||c>e)return false;
    for(let j=c;j<=e;j++)for(let i=a;i<=b;i++)if(!this.safe[j*this.w+i]||!allowed.includes(this.cells[j*this.w+i]))return false;
    return true;
  }
  reserve(rect,kind,{id=null,overwrite=false}={}){
    const indices=this.indices(rect);let n=0;
    for(const i of indices)if(this.cells[i]===CELL.FREE||(overwrite&&this.cells[i]!==CELL.WATER&&this.cells[i]!==CELL.PROTECTED)){this.cells[i]=kind;n++;}
    if(id)this.records.push({id,kind,...rect});return n;
  }
  reservePoint(x,z,kind,r=.45){
    const a=Math.floor((x-r-this.bounds.x0)/this.step),b=Math.floor((x+r-1e-8-this.bounds.x0)/this.step);
    const c=Math.floor((z-r-this.bounds.z0)/this.step),e=Math.floor((z+r-1e-8-this.bounds.z0)/this.step);
    if(!Number.isFinite(a+b+c+e)||a<0||c<0||b>=this.w||e>=this.h)return 0;
    let n=0;for(let j=c;j<=e;j++)for(let i=a;i<=b;i++){const k=j*this.w+i;if(this.cells[k]===CELL.FREE){this.cells[k]=kind;n++;}}
    return n;
  }
  reserveLine(pts,kind,width=1.6){
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(this.step*.4));
      for(let k=0;k<=n;k++){const u=n?k/n:0;this.reservePoint(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,kind,width/2);}}
  }
  sealBaseline(){this.eligible=Uint8Array.from(this.cells,c=>[CELL.FREE,CELL.LEGACY,CELL.FIELD,CELL.BUILDING,CELL.PLAZA,CELL.GARDEN].includes(c)?1:0);}
  report(){
    const counts=Object.fromEntries(Object.keys(CELL).map(k=>[k.toLowerCase(),0]));
    const keys=Object.keys(CELL).map(k=>k.toLowerCase());for(const c of this.cells)counts[keys[c]]++;
    let developable=0,occupied=0,newRoad=0;
    for(let i=0;i<this.cells.length;i++){
      const c=this.cells[i],valid=this.eligible?this.eligible[i]:[CELL.FREE,CELL.LEGACY,CELL.FIELD,CELL.BUILDING,CELL.PLAZA,CELL.GARDEN].includes(c);
      if(!valid)continue;developable++;
      if([CELL.LEGACY,CELL.FIELD,CELL.BUILDING,CELL.PLAZA,CELL.GARDEN].includes(c))occupied++;
      if(c===CELL.ROAD)newRoad++;
    }
    return {counts,cellArea:this.step**2,developableArea:developable*this.step**2,occupiedArea:occupied*this.step**2,
      newRoadArea:newRoad*this.step**2,provisionalCoverage:developable?occupied/developable:0};
  }
}
export function createDevelopmentGrid(){
  const grid=new Occupancy();
  for(const line of [...ROADS,...ROADS_EXT])grid.reserveLine(line,CELL.ROAD,2.2);
  for(const [x,z,w,d] of FIELD_PATCHES)grid.reserve({x,z,w,d},CELL.FIELD);
  grid.sealBaseline();
  return grid;
}

import { PAGE, COAST } from './map-data.js';
import { segDist, inEllipse } from '../shared/spatial/polyline.js';

const CONTINENT = [...COAST, [140,-12],[140,-95],[-140,-95],[-140,16]];
const CANAL = [[42,8],[46,8],[48,-30],[44,-30]];
const HARBOUR = [[34,12],[38,7],[46,6],[54,8],[60,12],[58,16],[50,17],[42,17],[36,15]];
export function pointInPolygon(x,z,polygon) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [ax,az]=polygon[i], [bx,bz]=polygon[j];
    if((az>z)!==(bz>z) && x < (bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}
function distanceToBoundary(x,z,poly) {
  let best=Infinity;
  for(let i=0;i<poly.length;i++)best=Math.min(best,segDist(x,z,poly[i],poly[(i+1)%poly.length]));
  return best;
}
export function landClass(x,z) {
  if(x<PAGE.x0+1||x>PAGE.x1-1||z<PAGE.z0+1||z>PAGE.z1-1)return 'edge';
  if(!pointInPolygon(x,z,CONTINENT)||distanceToBoundary(x,z,CONTINENT)<1.5)return 'water';
  if(pointInPolygon(x,z,CANAL)||distanceToBoundary(x,z,CANAL)<1.5||
     pointInPolygon(x,z,HARBOUR)||distanceToBoundary(x,z,HARBOUR)<1.5)return 'water';
  // Preserve landmark footprints and scenic belts, not arbitrary empty inland cells.
  if(inEllipse(x,z,-98,-62,46,30)||inEllipse(x,z,102,-60,40,27)||
     inEllipse(x,z,-8,-68,44,25)||inEllipse(x,z,122,-2,19,21)||z<-90)return 'protected';
  return 'developable';
}

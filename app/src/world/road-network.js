import { CELL } from './occupancy.js';

// Grid breadth-first search for local streets, 4-neighbour movement prevents cutting occupied corners.
// Existing ROAD cells are valid destinations but never WATER/PROTECTED/LEGACY/FIELD.
export function routeToRoad(grid,start,maxDistance=30){
  const source=grid.index(...start); if(source<0||!grid.safe[source]||![CELL.FREE,CELL.ROAD].includes(grid.cells[source]))return null;
  const queue=[source],parent=new Int32Array(grid.cells.length).fill(-1),depth=new Uint16Array(grid.cells.length);
  parent[source]=source;let found=-1;
  for(let q=0;q<queue.length;q++){
    const i=queue[q];if(grid.cells[i]===CELL.ROAD){found=i;break;}
    if(depth[i]>=maxDistance/grid.step)continue;
    const x=i%grid.w,z=Math.floor(i/grid.w);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,nz=z+dz;if(nx<0||nx>=grid.w||nz<0||nz>=grid.h)continue;
      const j=nz*grid.w+nx;if(parent[j]!==-1||!grid.safe[j]||![CELL.FREE,CELL.ROAD].includes(grid.cells[j]))continue;
      parent[j]=i;depth[j]=depth[i]+1;queue.push(j);
    }
  }
  if(found<0)return null;
  const path=[];for(let j=found;;j=parent[j]){path.push(grid.center(j));if(j===source)break;}
  return path.reverse();
}
export function simplifyOrthogonal(points){
  if(points.length<3)return points.slice();const out=[points[0]];
  for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1];if((a[0]===b[0]&&b[0]===c[0])||(a[1]===b[1]&&b[1]===c[1]))continue;out.push(b);}
  out.push(points.at(-1));return out;
}

export function roadDistanceField(grid,maxDistance=34){
  const n=grid.cells.length,dist=new Int16Array(n).fill(-1),parent=new Int32Array(n).fill(-1),queue=new Int32Array(n);let head=0,tail=0;
  for(let i=0;i<n;i++)if(grid.safe[i]&&grid.cells[i]===CELL.ROAD){dist[i]=0;parent[i]=i;queue[tail++]=i;}
  while(head<tail){
    const i=queue[head++];if(dist[i]>=maxDistance/grid.step)continue;
    const x=i%grid.w,z=Math.floor(i/grid.w);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,nz=z+dz;if(nx<0||nx>=grid.w||nz<0||nz>=grid.h)continue;
      const j=nz*grid.w+nx;if(dist[j]!==-1||!grid.safe[j]||grid.cells[j]!==CELL.FREE)continue;
      dist[j]=dist[i]+1;parent[j]=i;queue[tail++]=j;
    }
  }
  return {
    distance(x,z){const i=grid.index(x,z);return i<0||dist[i]<0?Infinity:dist[i]*grid.step;},
    route(x,z){let i=grid.index(x,z);if(i<0||dist[i]<0)return null;const out=[];
      while(true){out.push(grid.center(i));if(parent[i]===i)break;i=parent[i];}
      return out;}
  };
}

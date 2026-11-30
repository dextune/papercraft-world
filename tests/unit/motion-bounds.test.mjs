import {test} from 'node:test';
import assert from 'node:assert/strict';
import {faunaBounds,flockBounds,chunkByPosition,positionBounds} from '../../app/src/shared/rendering/motion-bounds.js';

test('animal bounds include initial pose, entire path and maximum bob/scale',()=>{
 const r=faunaBounds([{x:1,z:2,y:3,scale:1.2,path:{pts:[[-8,4],[6,-9]]}},{x:10,z:8,y:0,scale:.8}]);
 assert.deepEqual(r,{min:[-8,0,-9],max:[10,3.02,8],maxScale:1.2});
});
test('bird envelopes include every formation and altitude jitter',()=>{
 const b={flank:-3,jx:-2,jz:4,ja:-1},base={center:[5,-7],radius:10,alt:[2,4],stretch:2,birds:[b]};
 for(const formation of ['v','pairs','cloud']){
   const f={...base,formation},r=flockBounds([f]);
   for(let i=0;i<720;i++){
     const a=i*Math.PI/360,side=b.flank*1.8;
     let x,z,y;
     if(formation==='v'){x=5+Math.cos(a)*20+Math.cos(a+Math.PI/2)*side;z=-7+Math.sin(a)*10+Math.sin(a+Math.PI/2)*side;y=3+Math.sin(a);}
     else if(formation==='pairs'){x=5+Math.cos(a)*5+Math.sin(a*7)*3+b.jx;z=-7+Math.sin(a*1.3)*4+b.jz;y=3+Math.sin(a)+b.ja;}
     else{x=5+Math.cos(a)*(5+b.jx);z=-7+Math.sin(a)*(4+b.jz);y=3+Math.sin(a)+b.ja;}
     for(const [k,v] of [x,y,z].entries())assert.ok(v>=r.min[k]-1e-9&&v<=r.max[k]+1e-9);
   }
 }
});

test('spatial bins preserve every instance exactly once and include negative coordinates',()=>{
 const items=[{x:-1,z:0},{x:0,z:0},{x:65,z:-1},{x:5,z:7},{x:-65,z:5}];
 const bins=chunkByPosition(items);
 assert.deepEqual(bins.map(([k])=>k),['-1:0','0:0','1:-1','-2:0']);
 assert.equal(bins.flatMap(([,a])=>a).length,items.length);
 assert.deepEqual(positionBounds(bins[1][1],.04),{min:[0,.04,0],max:[5,.04,7]});
});

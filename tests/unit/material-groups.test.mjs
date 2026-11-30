import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compactIndexGroups} from '../../app/src/shared/geometry/material-groups.js';

test('group compaction preserves every triangle, material ID and per-material ordering',()=>{
 const src=new Uint32Array([0,1,2, 3,4,5, 6,7,8, 9,10,11, 12,13,14]);
 const gs=[{start:0,count:3,materialIndex:2},{start:3,count:3,materialIndex:0},{start:6,count:3,materialIndex:2},{start:9,count:3,materialIndex:1},{start:12,count:3,materialIndex:0}];
 const packed=compactIndexGroups(src,gs);
 assert.deepEqual(packed.groups,[{start:0,count:6,materialIndex:2},{start:6,count:6,materialIndex:0},{start:12,count:3,materialIndex:1}]);
 assert.deepEqual([...packed.index],[0,1,2,6,7,8,3,4,5,12,13,14,9,10,11]);
 assert.ok(packed.index instanceof Uint32Array);
 assert.deepEqual([...src],[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]);
});
test('unsafe geometry layouts are rejected rather than silently losing triangles',()=>{
 const src=new Uint16Array(12);
 assert.equal(compactIndexGroups(src,[{start:0,count:3,materialIndex:0},{start:6,count:6,materialIndex:0}]),null);
 assert.equal(compactIndexGroups(src,[{start:0,count:6,materialIndex:0},{start:3,count:9,materialIndex:0}]),null);
 assert.equal(compactIndexGroups(src,[{start:0,count:6,materialIndex:0},{start:6,count:6,materialIndex:0}],{start:3,count:9}),null);
 assert.equal(compactIndexGroups(src,[{start:0,count:6,materialIndex:0},{start:6,count:6,materialIndex:1}]),null);
 assert.equal(compactIndexGroups(src,[{start:0,count:6,materialIndex:0},{start:6,count:6,materialIndex:0}],{start:0,count:9}),null);
});

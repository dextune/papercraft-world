import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFrameBudget} from '../../app/src/shared/rendering/frame-budget.js';
test('sustained overload reduces live resolution, but not a single slow frame',()=>{
 const b=createFrameBudget();assert.equal(b.observe(80),null);assert.equal(b.scale,1);
 for(let i=0;i<7;i++)b.observe(80);assert.equal(b.scale,.84);
 for(let i=0;i<150;i++)b.observe(80);
 assert.equal(b.scale,.65);
});
test('recovery is slower than downscaling and bounded; pause resets history',()=>{
 const b=createFrameBudget({initial:.65});
 for(let i=0;i<100;i++)b.observe(16);assert.equal(b.scale,.65);
 for(let i=0;i<40;i++)b.observe(16);assert.equal(b.scale,.73);
 b.reset();assert.equal(b.observe(0),null);assert.equal(b.scale,.73);
 for(let i=0;i<1000;i++)b.observe(16);assert.equal(b.scale,1);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { segDist, pathDist, inEllipse } from '../../app/src/shared/spatial/polyline.js';
import { follower } from '../../app/src/systems/transport/polyline-follower.js';

test('point to segment: interior, endpoint, and degenerate segment', () => {
  assert.equal(segDist(2, 3, [0, 0], [4, 0]), 3);
  assert.equal(segDist(7, 0, [0, 0], [4, 0]), 3);
  assert.equal(segDist(3, 4, [0, 0], [0, 0]), 5);
});
test('polyline chooses nearest segment; ellipse boundary remains excluded', () => {
  assert.equal(pathDist([[0,0], [4,0], [4,5]], 3, 4), 1);
  assert.equal(inEllipse(0, 0, 0, 0, 2, 1), true);
  assert.equal(inEllipse(2, 0, 0, 0, 2, 1), false);
});
test('transport follows a path and reverses at its endpoint', () => {
  const path = follower([[0,0],[4,0],[4,3]], { speed: 1, pause: 0 });
  path.advance(2);
  assert.equal(path.pose().x, 2);
  assert.equal(path.pose().z, 0);
  path.advance(5);
  assert.equal(path.pose().x, 4);
  assert.equal(path.pose().z, 3);
  path.advance(2);
  assert.equal(path.pose().z, 1);
  assert.ok(Number.isFinite(path.pose().yaw));
});

import { ROADS, ROADS_EXT } from './map-data.js';
import { pathDist } from '../shared/spatial/polyline.js';

const ALL_TRACKS = [...ROADS, ...ROADS_EXT];
export function nearRoad(x, z, r = 2) {
  for (const t of ALL_TRACKS) if (pathDist(t, x, z) < r) return true;
  return false;
}

import { coastAt } from './map-data.js';
import { inEllipse } from '../shared/spatial/polyline.js';

export function landBlocked(x, z) {
  if (z > coastAt(x) - 1.5) return true;                       // the sea and the surf line
  if (inEllipse(x, z, -98, -62, 46, 30)) return true;          // the ice shelf
  if (inEllipse(x, z, 102, -60, 42, 29)) return true;          // the desert
  if (inEllipse(x, z, -8, -68, 46, 26)) return true;           // the train valley
  if (x > 41 && x < 49.5 && z > -31 && z < 9) return true;     // the canal cut
  if (inEllipse(x, z, 122, -2, 19, 21)) return true;           // the volcano cape rock
  return false;
}

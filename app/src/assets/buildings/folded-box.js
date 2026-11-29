import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';

// One folded-box construction; options preserve the legacy regional variations.
export function createFoldedBox(cardM, { useRimLight = true, exposeParts = false, customBack = false } = {}) {
  function boxShared(opts) {
    const { w = 4, d = 3, wallH = 3, roofH = 1.8, overhang = 0.2, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, rimLight, print = {}, cacheKey = 'b', back = 'kraft' } = opts;
    const g = new THREE.Group();
    const base = { paper, thickness, edgeWidth, back: customBack ? back : 'kraft', ...(useRimLight && rimLight ? { rimLight } : {}), pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
    const front = cardM(P2.shape.rect(w, wallH), `${cacheKey}:front`, { ...base, seed, paint: paints.front, folds: ['bottom', 'left', 'right'] });
    const gable = (side) => {
      const pts = [[-d / 2, 0], [d / 2, 0], [d / 2, wallH], [0, wallH + roofH], [-d / 2, wallH]].map(([x, y]) => [(x + d / 2) * side, y]);
      const ordered = side > 0 ? pts : pts.slice().reverse();
      const m = cardM(ordered, `${cacheKey}:gable${side > 0 ? 'R' : 'L'}`, { ...base, seed: seed + (side > 0 ? 3 : 5), paint: paints.gable,
        folds: (x0, y0, x1, y1) => (Math.abs(x0) < 1e-6 && Math.abs(x1) < 1e-6) || (Math.abs(y0) < 1e-6 && Math.abs(y1) < 1e-6) });
      const pv = new THREE.Group(); pv.position.set(side * w / 2, 0, -thickness); pv.add(m);
      return pv;
    };
    const right = gable(1), left = gable(-1);
    const phi = Math.atan2(roofH, d / 2), S = Math.hypot(d / 2, roofH), L = S + overhang;
    const roofF = new THREE.Group(); roofF.position.set(0, wallH, thickness * 1.1);
    roofF.add(cardM(P2.shape.rect(w + 2 * overhang, L).map(([x, y]) => [x, y - overhang]), `${cacheKey}:roofF`, { ...base, seed: seed + 7, paint: paints.roof, folds: ['top'] }));
    const roofB = new THREE.Group(); roofB.position.set(0, S, 0);
    roofB.add(cardM(P2.shape.rect(w + 2 * overhang, L), `${cacheKey}:roofB`, { ...base, seed: seed + 9, paint: paints.roof, folds: ['bottom'] }));
    roofF.add(roofB);
    const ridge = new THREE.Group(); ridge.position.set(0, S, thickness * 1.5); roofF.add(ridge);
    g.add(front, right, left, roofF);
    if (exposeParts) {
      g.userData.parts = { front, right, left, roofFront: roofF, roofBack: roofB, ridge };
      g.userData.ridge = ridge;
    }
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    g.userData.follow = (p) => {
      const k1 = sm(0.1, 0.6, p), k2 = sm(0.45, 0.95, p);
      right.rotation.y = Math.PI - (Math.PI / 2) * k1;
      left.rotation.y = -Math.PI + (Math.PI / 2) * k1;
      roofF.rotation.x = -(Math.PI / 2 - phi) * k2;
      roofB.rotation.x = -2 * phi * k2;
      ridge.rotation.x = -roofF.rotation.x;
    };
    g.userData.follow(1);
    return g;
  }
  return boxShared;
}

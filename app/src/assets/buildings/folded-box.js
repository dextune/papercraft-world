import * as THREE from 'three';
import { roofSection } from './legacy-roof-profiles.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';

// One folded-box construction; options preserve the legacy regional variations.
export function createFoldedBox(cardM, { useRimLight = true, exposeParts = false, customBack = false } = {}) {
  function boxShared(opts) {
    const { w = 4, d = 3, wallH = 3, roofH = 1.8, overhang = 0.2, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, paints = {}, rimLight, print = {}, cacheKey = 'b', back = 'kraft', roofProfile = 'gable' } = opts;
    const g = new THREE.Group();
    const section = roofSection(roofProfile, d, roofH);
    const base = { paper, thickness, edgeWidth, back: customBack ? back : 'kraft', ...(useRimLight && rimLight ? { rimLight } : {}), pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
    const front = cardM(P2.shape.rect(w, wallH), `${cacheKey}:front`, { ...base, seed, paint: paints.front, folds: ['bottom', 'left', 'right'] });
    const gable = (side) => {
      const pts = roofProfile === "gable" ? [[-d / 2, 0], [d / 2, 0], [d / 2, wallH], [0, wallH + roofH], [-d / 2, wallH]].map(([x, y]) => [(x + d / 2) * side, y]) : [[0,0],[d*side,0],...section.slice().reverse().map(([x,y])=>[x*side,wallH+y])];
      const ordered = side > 0 ? pts : pts.slice().reverse();
      const m = cardM(ordered, `${cacheKey}:${roofProfile === "gable" ? "" : roofProfile + ":"}gable${side > 0 ? 'R' : 'L'}`, { ...base, seed: seed + (side > 0 ? 3 : 5), paint: paints.gable,
        folds: (x0, y0, x1, y1) => (Math.abs(x0) < 1e-6 && Math.abs(x1) < 1e-6) || (Math.abs(y0) < 1e-6 && Math.abs(y1) < 1e-6) });
      const pv = new THREE.Group(); pv.position.set(side * w / 2, 0, -thickness); pv.add(m);
      return pv;
    };
    const right = gable(1), left = gable(-1);
    const phi = Math.atan2(roofH, d / 2), S = Math.hypot(d / 2, roofH), L = S + overhang;
    const roofF = new THREE.Group(); roofF.position.set(0, wallH, thickness * 1.1);
    if(roofProfile==='gable')roofF.add(cardM(P2.shape.rect(w + 2 * overhang, L).map(([x, y]) => [x, y - overhang]), `${cacheKey}:roofF`, { ...base, seed: seed + 7, paint: paints.roof, folds: ['top'] }));
    const roofB = new THREE.Group(); roofB.position.set(0, S, 0);
    if(roofProfile==='gable')roofB.add(cardM(P2.shape.rect(w + 2 * overhang, L), `${cacheKey}:roofB`, { ...base, seed: seed + 9, paint: paints.roof, folds: ['bottom'] }));
    roofF.add(roofB);
    const ridge = new THREE.Group(); ridge.position.set(0, S, thickness * 1.5); roofF.add(ridge);
    g.add(front, right, left, roofF);
    if (exposeParts) {
      g.userData.parts = { front, right, left, roofFront: roofF, roofBack: roofB, ridge };
      g.userData.ridge = ridge;
    }
    // The legacy gable stays byte-for-byte in its original folding mechanism.
    // Alternative roofs are hinged card chains with absolute open angles.
    let segments = null;
    if (roofProfile !== 'gable') {
      g.remove(roofF);
      segments = [];
      let parent = g, prevLen = 0;
      // Match the original horizontal eave projection; never extend the plan footprint.
      const eave = overhang * Math.cos(phi);
      for(let i=0;i<section.length-1;i++){
        const [a,b]=section[i], [c,e]=section[i+1];
        const length=Math.hypot(c-a,e-b), angle=Math.atan2(a-c,e-b);
        const pad=eave*length/(c-a);
        const first=i===0,last=i===section.length-2;
        const start=first?-pad:0, end=length+(last?pad:0);
        const group=new THREE.Group();
        if(first)group.position.set(0,wallH,thickness*1.1);
        else group.position.y=prevLen;
        group.add(cardM(P2.shape.rect(w+2*overhang,end-start).map(([x,y])=>[x,y+start]),
          `${cacheKey}:${roofProfile}:panel${i}`,{...base,seed:seed+7+i*2,paint:paints.roof,folds:['bottom','top']}));
        parent.add(group);parent=group;prevLen=length;
        segments.push({group,angle});
      }
    }
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    g.userData.follow = (p) => {
      const k1 = sm(0.1, 0.6, p), k2 = sm(0.45, 0.95, p);
      right.rotation.y = Math.PI - (Math.PI / 2) * k1;
      left.rotation.y = -Math.PI + (Math.PI / 2) * k1;
      roofF.rotation.x = -(Math.PI / 2 - phi) * k2;
      roofB.rotation.x = -2 * phi * k2;
      ridge.rotation.x = -roofF.rotation.x;
      if(segments)for(let i=0;i<segments.length;i++)segments[i].group.rotation.x=(segments[i].angle-(i?segments[i-1].angle:0))*k2;
    };
    g.userData.follow(1);
    return g;
  }
  return boxShared;
}

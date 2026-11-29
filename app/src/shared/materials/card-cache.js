import { makeCard } from 'papercraft/lib/paperkit-3d.js';

// Each factory has its own key namespace. Identical keys from unrelated regions must not alias.
export function createCardFactory({ rebuildOnMiss = false } = {}) {
  const cache = new Map();
  return function cardM(pts, key, opts) {
    const hit = cache.get(key);
    if (hit) return makeCard(pts, { ...opts, materials: hit });
    const card = makeCard(pts, opts);
    cache.set(key, card.material);
    return rebuildOnMiss ? makeCard(pts, { ...opts, materials: card.material }) : card;
  };
}

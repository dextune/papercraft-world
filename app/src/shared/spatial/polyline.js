export function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}

export function pathDist(pts, x, z) {
  let d = 1e9;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, z, pts[i], pts[i + 1]));
  return d;
}

export function inEllipse(x, z, cx, cz, rx, rz) { return ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1; }

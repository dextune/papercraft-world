import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const PI = Math.PI;

export function alphaMat(pts, draw, res = 44) {
  const bb = P2.bbox(pts);
  const W = Math.max(4, Math.round(bb.w * res)), Hh = Math.max(4, Math.round(bb.h * res));
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const q = c.getContext('2d');
  q.setTransform(res, 0, 0, -res, -bb.x0 * res, bb.y1 * res);
  draw(q, bb);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}

export function flatGeoUV(pts) {
  const bb = P2.bbox(pts);
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.x0) / (bb.w || 1), (pos.getY(i) - bb.y0) / (bb.h || 1));
  g.rotateX(-PI / 2);
  return g;
}

export function flatGeo(pts) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 1);
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  g.rotateX(-PI / 2);
  return g;
}

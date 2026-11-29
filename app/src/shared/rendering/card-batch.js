import * as THREE from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { mergeNonIndexed as mergeGeoms, mergeIndexed } from '../geometry/merge.js';
const PI = Math.PI;

export function cardGeometry(node) {
  node.updateMatrixWorld(true);
  const parts = [];
  node.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  return mergeGeoms(parts);
}

export function batchCards(H, template, mats, placements) {
  const base = template.isBufferGeometry ? template : cardGeometry(template);
  const geos = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  for (const pl of placements) {
    e.set(0, pl.yaw || 0, 0); q.setFromEuler(e);
    const sc = pl.scale || 1; sv.set(sc, sc, sc);
    pv.set(pl.x, pl.y || 0, pl.z);
    m.compose(pv, q, sv);
    geos.push(base.clone().applyMatrix4(m));
  }
  const mat = Array.isArray(mats) ? mats[0] : mats;
  if (!mat.userData._batchDS) { mat.userData._batchDS = true; mat.side = THREE.DoubleSide; }
  const mesh = new THREE.Mesh(mergeGeoms(geos), mat);
  mesh.castShadow = false; mesh.receiveShadow = true;   // batched small props: the shadow map is the bottleneck
  H.scene.add(mesh);
  return mesh;
}

export function triGeometry(cardPts, mats, { thickness = 0.06, spread = Math.PI / 3 } = {}) {
  const one = makeCard(cardPts, { materials: mats, thickness, edgeWidth: 0.05, folds: [] });
  const geos = [];
  for (const a of [0, spread, spread * 2]) {
    const g = one.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(a));
    geos.push(g);
  }
  return mergeGeoms(geos);
}

export function batchFlat(H, templateMesh, mats, placements) {
  const src = templateMesh.geometry;
  const geos = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  for (const pl of placements) {
    e.set(0, pl.yaw || 0, 0); q.setFromEuler(e);
    const sc = pl.scale || 1; sv.set(sc, sc, sc);
    pv.set(pl.x, pl.y || 0, pl.z);
    m.compose(pv, q, sv);
    geos.push(src.clone().applyMatrix4(m));
  }
  const mat2 = Array.isArray(mats) ? mats[0] : mats;
  if (!mat2.userData._batchDS) { mat2.userData._batchDS = true; mat2.side = THREE.DoubleSide; }
  const mesh = new THREE.Mesh(mergeGeoms(geos), mat2);
  mesh.castShadow = false; mesh.receiveShadow = true;
  H.scene.add(mesh);
  return mesh;
}

export function stripShadows(node, r = 1.6) {
  const v = new THREE.Vector3();
  node.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const sc = o.getWorldScale(v).length() / Math.sqrt(3) || 1;
    if (o.geometry.boundingSphere.radius * sc < r) o.castShadow = false;
  });
}

export function batchCrosses(pts, mats, items, H, { shadow = false } = {}) {
  const tpl = makeCard(pts, { materials: mats }).geometry;
  const geos = [];
  for (const it of items) {
    const sc = it.scale ?? 1, ang = ((it.angle ?? 90) * PI) / 180;
    const world = new THREE.Matrix4().makeRotationY(it.yaw ?? 0).setPosition(it.x, it.y ?? 0, it.z);
    for (const q of [0, ang]) {
      const g = tpl.clone();
      const local = new THREE.Matrix4().makeRotationY(q).multiply(new THREE.Matrix4().makeScale(sc, sc, sc));
      local.premultiply(world);
      g.applyMatrix4(local);
      geos.push(g);
    }
  }
  const mesh = new THREE.Mesh(mergeIndexed(geos), mats);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  H.scene.add(mesh);
  return mesh;
}

export function batchFlats(pts, mats, items, H) {
  const tpl = makeCard(pts, { materials: mats }).geometry;
  const geos = [];
  for (const it of items) {
    const sc = it.scale ?? 1;
    const g = tpl.clone();
    const m = new THREE.Matrix4().makeRotationY(it.yaw ?? 0).multiply(new THREE.Matrix4().makeScale(sc, sc, sc));
    m.premultiply(new THREE.Matrix4().setPosition(it.x, it.y ?? 0, it.z));
    if (it.lean) m.multiply(new THREE.Matrix4().makeRotationX(it.lean));
    g.applyMatrix4(m);
    geos.push(g);
  }
  const mesh = new THREE.Mesh(mergeIndexed(geos), mats);
  mesh.castShadow = false;   // batched small props stay out of the shadow pass (the draw-call budget)
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  H.scene.add(mesh);
  return mesh;
}

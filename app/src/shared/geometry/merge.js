import * as THREE from 'three';

// Indexed merge: preserve each card's front/back/edge material groups.
export function mergeIndexed(geos, { defaultGroup = false } = {}) {
  let vCount = 0, iCount = 0;
  for (const g of geos) { vCount += g.getAttribute('position').count; iCount += g.getIndex() ? g.getIndex().count : g.getAttribute('position').count; }
  const pos = new Float32Array(vCount * 3), norm = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), idx = new Uint32Array(iCount);
  const out = new THREE.BufferGeometry();
  let vo = 0, io = 0;
  for (const g of geos) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    pos.set(p.array, vo * 3); norm.set(n.array, vo * 3); uv.set(u.array, vo * 2);
    const ni = ix ? ix.count : p.count;
    for (let i = 0; i < ni; i++) idx[io + i] = (ix ? ix.getX(i) : i) + vo;
    if (g.groups.length) for (const gr of g.groups) out.addGroup(gr.start + io, gr.count, gr.materialIndex);
    else if (defaultGroup) out.addGroup(io, ni, 0);
    vo += p.count; io += ni;
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

export function mergeIndexedWithDefaultGroup(geos) { return mergeIndexed(geos, { defaultGroup: true }); }

// Reorder indices by material, with fallback UVs for older card geometry.
export function mergeByMaterial(list) {
  const items = [];
  for (const g of list) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    const groups = g.groups.length ? g.groups : [{ start: 0, count: ix ? ix.count : p.count, materialIndex: 0 }];
    const part = { pos: [], norm: [], uv: [], groups: [] };
    for (let i = 0; i < p.count; i++) {
        part.pos.push(p.getX(i), p.getY(i), p.getZ(i));
        part.norm.push(n ? n.getX(i) : 0, n ? n.getY(i) : 0, n ? n.getZ(i) : 1);
        // extruded card geometries carry no uv attribute: the print maps shape coordinates, so positions ARE the uvs
        part.uv.push(u ? u.getX(i) : p.getX(i), u ? u.getY(i) : p.getY(i));
      }
    for (const grp of groups) {
      if (ix) for (let i = grp.start; i < grp.start + grp.count; i++) part.groups.push([grp.materialIndex, ix.getX(i)]);
      else for (let i = grp.start; i < grp.start + grp.count; i++) part.groups.push([grp.materialIndex, i]);
    }
    items.push(part);
  }
  const pos = [], norm = [], uv = [], idx = [];
  let vOff = 0;
  const geo = new THREE.BufferGeometry();
  const order = [];
  for (const part of items) for (const [mi] of part.groups) if (!order.includes(mi)) order.push(mi);
  for (const mi of order) {
    const start = idx.length;
    for (const part of items) {
      if (!part._written) {
        for (const v of part.pos) pos.push(v);
        for (const v of part.norm) norm.push(v);
        for (const v of part.uv) uv.push(v);
        part._vOff = vOff; vOff += part.pos.length / 3; part._written = true;
      }
      for (const [g2, vi] of part.groups) if (g2 === mi) idx.push(vi + part._vOff);
    }
    if (idx.length > start) geo.addGroup(start, idx.length - start, mi);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

// Expand indices for single-material static batches.
export function mergeNonIndexed(list) {
  const pos = [], norm = [], uv = [];
  for (const g of list) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv');
    const ix = g.getIndex();
    const push = (i) => { pos.push(p.getX(i), p.getY(i), p.getZ(i)); norm.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); };
    if (ix) for (let i = 0; i < ix.count; i++) push(ix.getX(i));
    else for (let i = 0; i < p.count; i++) push(i);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

// Existing indexed cross-card variants retain their attribute behavior.
export function mergeCrossPlanes(list) {
  // minimal 2-plane merge: positions, normals, uvs, index
  let idxOff = 0;
  const pos = [], norm = [], uv = [], idx = [];
  for (const g of list) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), ix = g.getIndex();
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u.getX(i), u.getY(i));
    }
    for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + idxOff);
    idxOff += p.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

export function mergeFolkGeometry(list) {
  // minimal merge for identical non-indexed-use PlaneGeometries: concat positions/normals/uvs with offsets
  const geo = new THREE.BufferGeometry();
  const attrs = ['position', 'normal', 'uv'];
  const merged = {};
  for (const name of attrs) {
    const arrs = list.map((g) => g.getAttribute(name));
    const size = arrs[0].itemSize, total = arrs.reduce((n, a) => n + a.count, 0);
    const out = new Float32Array(total * size);
    let off = 0;
    for (const a of arrs) { out.set(a.array, off); off += a.array.length; }
    merged[name] = new THREE.BufferAttribute(out, size);
  }
  for (const name of attrs) geo.setAttribute(name, merged[name]);
  const idx = [];
  let base = 0;
  for (const g of list) {
    const gi = g.getIndex();
    for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + base);
    base += g.getAttribute('position').count;
  }
  geo.setIndex(idx);
  return geo;
}

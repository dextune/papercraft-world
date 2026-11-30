import { mergeFolkGeometry as mergeGeoms } from '../../shared/geometry/merge.js';
import { routeChunkKey, sweptChunkBounds } from '../../shared/rendering/swept-chunks.js';
// folk.js — the paper people of the wide world. Printed cross-cards in shared batches: townsfolk,
// sailors, soldiers, cameleers. Zones place them with folk.add(...) during build; the scene calls folk.finish()
// once before start(). Walkers follow looping waypoint paths with a paper bob; standers sway gently.
// API:
//   const folk = makeFolk(H);
//   folk.add(x, z, { y, yaw, kind, path })   kind: 'town'|'sailor'|'soldier'|'robed'|'child'  (tint + cut)
//     path: { pts: [[x,z],...], speed, pause } — the figure walks the loop forever (y auto from first y)
//   folk.finish()  — bakes figures into instanced silhouette and route-chunk batches (call once)
//   folk.update(dt, t)  — legacy movement from H.onStep
//   folk.prepareRender(t, lights, refreshShadow) — visible scheduled poses from H.onRender
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const KINDS = {
  town:    { body: '#8a5f4a', trim: '#e8dcc2', legs: '#4a4440' },
  sailor:  { body: '#3f5d78', trim: '#e8dcc2', legs: '#2e3844' },
  soldier: { body: '#5d6b52', trim: '#c8b890', legs: '#3c4436' },
  robed:   { body: '#b04a3c', trim: '#e8c87c', legs: '#6e3a30' },
  child:   { body: '#c8873c', trim: '#f2e8d2', legs: '#5a4a3c', scale: 0.72 },
  herder:  { body: '#7a6242', trim: '#d8c8a0', legs: '#4a4034' },
  monk:    { body: '#6e6a64', trim: '#c8c0ae', legs: '#6e6a64' },
  nomad:   { body: '#3c4a6e', trim: '#c8a04a', legs: '#2e3850' },
  whaler:  { body: '#2e4a52', trim: '#d8d0b8', legs: '#24333a' },
  merchant:{ body: '#8a3c6e', trim: '#f2d88a', legs: '#4a3340' },
};

function paintPerson(P, kind) {
  const K = KINDS[kind] || KINDS.town, { box } = P;
  P.gradient(P2.shade(K.body, 0.08), P2.shade(K.body, -0.12), 0.3); P.felt(0.5);
  // head
  P.layer((q) => { q.beginPath(); q.arc(0, box.h * 0.855, box.w * 0.20, 0, 7); q.fill(); }, '#e8c8a0', { lip: 0.5, shadow: 0.4 });
  // trousers / robe hem
  P.layer((q) => { q.fillRect(-box.w * 0.3, 0, box.w * 0.6, box.h * (kind === 'robed' ? 0.68 : 0.45)); }, kind === 'robed' ? K.body : K.legs, { lip: 0.4, shadow: 0.3 });
  // trim sash / collar
  P.layer((q) => { q.fillRect(-box.w * 0.34, box.h * (kind === 'robed' ? 0.68 : 0.45), box.w * 0.68, box.h * 0.08); }, K.trim, { lip: 0.4, shadow: 0.3 });
}

// paper-cut person silhouettes in world units (x right, y up, feet at y=0; ~0.42 wide, ~1.44 tall).
// chunky papercraft proportions: big round head, shoulder bulge, two legs with a crotch notch.
function personShapePts(robed) {
  // wider papercraft proportions (~0.62 wide, 1.35 tall): arms akimbo bulge at the shoulders,
  // big round head, two legs clearly parted with feet. narrow strips read as flags — these read as people.
  const head = [[-0.115, 1.10], [-0.15, 1.19], [-0.115, 1.30], [0, 1.35], [0.115, 1.30], [0.15, 1.19], [0.115, 1.10]];
  if (robed) {
    // bell robe: wide flaring skirt, shoulders + big head — pilgrims/monks
    return [
      [-0.27, 0.0], [-0.22, 0.32], [-0.19, 0.55], [-0.24, 0.72], [-0.27, 0.88], [-0.25, 0.98], [-0.07, 1.02],
      ...head,
      [0.07, 1.02], [0.25, 0.98], [0.27, 0.88], [0.24, 0.72], [0.19, 0.55], [0.22, 0.32], [0.27, 0.0],
    ];
  }
  return [
    // clockwise from the left foot outer edge: leg, hip, arm bulge (akimbo), shoulder, head, mirrored, legs
    [-0.21, 0.0], [-0.20, 0.42], [-0.19, 0.62], [-0.26, 0.72], [-0.28, 0.86], [-0.24, 0.97], [-0.07, 1.02],
    ...head,
    [0.07, 1.02], [0.24, 0.97], [0.28, 0.86], [0.26, 0.72], [0.19, 0.62], [0.20, 0.42], [0.21, 0.0],
    [0.08, 0.0], [0.06, 0.44], [0, 0.42], [-0.06, 0.44], [-0.08, 0.0],
  ];
}

export function makeFolk(H) {
  const items = [];
  const walkers = [];
  const scheduled = [], legacyItems=[], legacyMeshes=[], routeChunks=[];
  const stats={legacy:0,residents:0,chunks:0,activeChunks:0,updatedResidents:0,skippedResidents:0};
  const H_H = 1.55, H_W = 0.6;

  function add(x, z, { y = 0, yaw = null, kind = 'town', path = null, schedule = null } = {}) {
    const it = { x, z, y, yaw: yaw ?? Math.random() * 0.6 - 0.3, kind, path, schedule, phase: (items.length * 0.37) % 1 };
    if (path && path.pts.length >= 2) {
      it.path = { pts: path.pts, speed: path.speed ?? 1.1, pause: path.pause ?? 0.8, seg: 0, u: it.phase, dir: 1, wait: 0 };
      it.x = path.pts[0][0]; it.z = path.pts[0][1];
    }
    items.push(it);
    return it;
  }

  const ROBED_KINDS = new Set(['robed', 'monk']);

  function buildShapeGeo(robed) {
    const pts = personShapePts(robed);
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g1 = new THREE.ShapeGeometry(sh, 1);
    const g2 = g1.clone(); g2.rotateY(Math.PI / 2);
    for (const g of [g1, g2]) {
      const pos = g.getAttribute('position');
      if (!g.getAttribute('uv')) {
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
      }
      const uv = g.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
    }
    return mergeGeoms([g1, g2]);
  }

  const meshes = [];

  function finish() {
    if (!items.length) return;
    const printedMats = H.printed([[-H_W / 2, 0], [H_W / 2, 0], [H_W / 2, H_H], [-H_W / 2, H_H]], (P) => paintPerson(P, 'town'), { res: 1, cross: false });
    const mat = Array.isArray(printedMats) ? printedMats[0] : printedMats;
    mat.side = THREE.DoubleSide;
    const col = new THREE.Color(), tintFor = { town: '#ffffff', sailor: '#b8ccee', soldier: '#b8ccae', robed: '#e8a898', child: '#f2d8b0', herder: '#e8d0a8', monk: '#c8c4bc', nomad: '#a8b8e8', whaler: '#a8ccd8', merchant: '#f0c0e0' };
    // Legacy folk may be moved externally (ship crews, caravans); keep their
    // existing unrestricted batches. Only absolute-time scheduled residents
    // with known complete paths are assigned conservative spatial chunks.
    const geoStd = buildShapeGeo(false), geoRobed = buildShapeGeo(true);
    for (const [robed, geo] of [[false, geoStd], [true, geoRobed]]) {
      const groups = new Map();
      for(const it of items){
        if(ROBED_KINDS.has(it.kind)!==robed)continue;
        const route=it.schedule?.sampleInto && it.schedule.bounds;
        const key=route?routeChunkKey(route):'legacy';
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(it);
      }
      for(const [key,group] of groups){
        const legacy=key==='legacy',m=new THREE.InstancedMesh(geo,mat,group.length);
        m.castShadow=true;m.frustumCulled=!legacy;
        m.name='folk'+(robed?'-robed':'')+(legacy?'':':residents:'+key);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        group.forEach((it,gi)=>{
          it.mesh=m;it.slot=gi;col.set(tintFor[it.kind]||'#ffffff');m.setColorAt(gi,col);
          writeMat(it,gi,0);
          if(legacy){
            legacyItems.push(it);
            if(it.path)walkers.push(it);
            if(it.schedule)scheduled.push(it);
          }
        });
        if(m.instanceColor)m.instanceColor.needsUpdate=true;
        if(legacy){legacyMeshes.push(m);stats.legacy+=group.length;}
        else{
          const {min,max}=sweptChunkBounds(group),box=new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max));
          // Immutable full-path bounds include all body/bob/rock offsets.
          m.boundingBox=box;m.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
          routeChunks.push({mesh:m,group});stats.residents+=group.length;
        }
        meshes.push(m);H.scene.add(m);
      }
    }
    stats.chunks=routeChunks.length;
  }

  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function writeMat(it, i, t) {
    const moving=it.path||it.moving, wave=Math.sin(t*(moving?7:1.7)+it.phase*20);
    const bob=moving?Math.abs(wave)*.05:wave*.015,rock=wave*(moving?.06:.03);
    const sc = (KINDS[it.kind]?.scale || 1);
    _p.set(it.x, it.y + bob * sc, it.z);
    _e.set(0, it.yaw, rock);
    _q.setFromEuler(_e);
    _s.set(sc, sc * (1 + bob * 0.35), sc);
    _m.compose(_p, _q, _s);
    it.mesh.setMatrixAt(i, _m);
  }

  function update(dt, t) {
    if (!meshes.length) return;
    for (const it of walkers) {
      const p = it.path;
      if (p.wait > 0) { p.wait -= dt; }
      else {
        const a = p.pts[p.seg], b = p.pts[(p.seg + p.dir + p.pts.length) % p.pts.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        p.u += (p.speed * dt) / len;
        if (p.u >= 1) {
          p.u = 0; p.seg = (p.seg + p.dir + p.pts.length) % p.pts.length;
          if (p.seg === 0 || p.seg === p.pts.length - 1) p.dir *= -1;   // ping-pong at the ends
          p.wait = p.pause;
        }
        const a2 = p.pts[p.seg], b2 = p.pts[(p.seg + p.dir + p.pts.length) % p.pts.length];
        it.x = a2[0] + (b2[0] - a2[0]) * p.u; it.z = a2[1] + (b2[1] - a2[1]) * p.u;
        it.yaw = Math.atan2(b2[0] - a2[0], b2[1] - a2[1]);
      }
    }
    for (const it of scheduled) Object.assign(it,it.schedule(t));
    for (const it of legacyItems) writeMat(it, it.slot, t);
    for (const m of legacyMeshes) m.instanceMatrix.needsUpdate = true;
  }

  const cameraFrustum=new THREE.Frustum(),projectionView=new THREE.Matrix4();
  function prepareRender(t,lights,refreshShadow){
    if(!routeChunks.length)return;
    // The current view is final at render time, after camera controls/shot cuts.
    H.camera.updateMatrixWorld();
    cameraFrustum.setFromProjectionMatrix(projectionView.multiplyMatrices(H.camera.projectionMatrix,H.camera.matrixWorldInverse),H.camera.coordinateSystem);
    let shadowFrustum=null;
    if(refreshShadow&&lights.key.castShadow){
      // Never alter a cached shadow map's matrix on a frame that reuses it.
      lights.key.updateMatrixWorld();lights.key.target.updateMatrixWorld();
      lights.key.shadow.updateMatrices(lights.key);
      shadowFrustum=lights.key.shadow.getFrustum();
    }
    stats.activeChunks=0;stats.updatedResidents=0;
    for(const {mesh,group} of routeChunks){
      if(!cameraFrustum.intersectsSphere(mesh.boundingSphere)&&!shadowFrustum?.intersectsSphere(mesh.boundingSphere))continue;
      stats.activeChunks++;stats.updatedResidents+=group.length;
      for(const it of group){it.schedule.sampleInto(t,it);writeMat(it,it.slot,t);}
      mesh.instanceMatrix.needsUpdate=true;
    }
    stats.skippedResidents=stats.residents-stats.updatedResidents;
  }
  return { add, finish, update, prepareRender, stats, get count() { return items.length; } };
}

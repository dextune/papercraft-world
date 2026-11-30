import * as THREE from 'three';

// Build the view and shadow frustums once, after all camera controllers.
// A cached shadow map must not have its projection mutated between refreshes.
export function createRenderVisibility(camera){
 const view=new THREE.Frustum(),vp=new THREE.Matrix4();
 let shadow=null;
 return {
   begin(lights,refreshShadow){
     camera.updateMatrixWorld();
     view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem);
     shadow=null;
     if(refreshShadow&&lights.key.castShadow){
       lights.key.updateMatrixWorld();lights.key.target.updateMatrixWorld();
       lights.key.shadow.updateMatrices(lights.key);
       shadow=lights.key.shadow.getFrustum();
     }
   },
   intersects(mesh){
     return view.intersectsObject(mesh)||(mesh.castShadow&&shadow!==null&&shadow.intersectsObject(mesh));
   }
 };
}
// Bounds include the *entire* translation envelope and a sphere about the
// model origin, expanded for arbitrary rotation, scale and vertical bob.
export function setSweptBounds(mesh,min,max,padding=0){
 const box=new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max));
 box.expandByScalar(padding);
 mesh.boundingBox=box;mesh.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
 mesh.frustumCulled=true;
}
export function originRadius(geometry){
 if(!geometry.boundingSphere)geometry.computeBoundingSphere();
 return geometry.boundingSphere.center.length()+geometry.boundingSphere.radius;
}

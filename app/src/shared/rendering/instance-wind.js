// Grass consists of fixed instanced transforms and a procedural local Z-axis bend.
// Only a single time uniform changes per frame; no per-instance matrices are uploaded.
export function installInstanceWind(material){
 const uniform={value:0},previous=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material);
 material.onBeforeCompile=function(shader,renderer){
   previous?.call(this,shader,renderer);
   shader.uniforms.uMeadowTime=uniform;
   shader.vertexShader='uniform float uMeadowTime; attribute float aWindPhase;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      float wind = sin(uMeadowTime * 1.1 + aWindPhase) * 0.16;
      float wc = cos(wind), ws = sin(wind);
      mat2 windRotation = mat2(wc, ws, -ws, wc);
      objectNormal.xy = windRotation * objectNormal.xy;`);
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.xy = windRotation * transformed.xy;`);
 };
 material.customProgramCacheKey=()=>key()+'|instance-wind-v1';
 material.needsUpdate=true;
 return uniform;
}

import * as T from 'three'
import { bindReveal, revealTest } from '../engine/reveal.js'

export function amber(night) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.SrcColorFactor,
    blendEquation: T.AddEquation,
    uniforms: { night, presence: { value: 1 } },
    vertexShader: `
      varying vec3 local;
      varying float inside;
      void main() {
        local=position;
        vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        vec3 q=abs(eye-vec3(307.73,49.12,65.35))-vec3(8.58,2.99,2.6);
        inside=1.-smoothstep(.0,1.86,max(max(q.x,q.y),q.z));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 local;
      varying float inside;
      uniform float night, presence;
      void main() {
        ${revealTest}
        float band=smoothstep(.53,.85,abs(local.y-49.1));
        vec3 color=vec3(1.,mix(.342,.552,inside),mix(.007,.022,inside));
        float light=mix(.32,1.,band)*(.74+.92*night);
        gl_FragColor=vec4(color*mix(1.42,1.,inside),mix(light,mix(.113,.012,night),inside));
      }`,
  })
  material.onBeforeRender = (renderer, scene, camera, geometry, object) => bindReveal(material, object)
  return material
}

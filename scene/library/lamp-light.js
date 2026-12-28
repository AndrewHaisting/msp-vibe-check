import * as T from 'three'
import { bindReveal, revealTest } from '../engine/reveal.js'

export function lampMaterials(night = { value: 1 }) {
  const lens = new T.MeshStandardMaterial({ color: 0xbfc3c2, roughness: 0.2, metalness: 0.16 })
  lens.userData.keepLights = true
  const plate = lens.clone()
  plate.emissive = lens.emissive
  plate.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
        float facing=abs(dot(normal,normalize(vViewPosition)));
        float down=max(0.,-inverseTransformDirection(normal,viewMatrix).y);
        totalEmissiveRadiance*=vColor.rgb*(.048+down*smoothstep(.04,.53,facing));`,
    )
  }
  const glow = new T.ShaderMaterial({
    uniforms: { night, presence: { value: 1 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
   varying vec3 tint;
   varying vec2 offset;
   void main(){

     offset=position.xy*2.;
     vec4 eye=modelViewMatrix*instanceMatrix[3];
     float w=length(instanceMatrix[0].xyz);
     float angle=w*projectionMatrix[1][1]/max(.1,-eye.z);
     tint=instanceColor*mix(1.,.053,smoothstep(.192,.74,angle));
     eye.xy+=position.xy*max(w,-.006*eye.z);
     eye.xyz*=max(.25,1.-min(.6,.158*w)/max(.1,-eye.z));
     gl_Position=projectionMatrix*eye;
   }`,
    fragmentShader: `
   uniform float night, presence;
   varying vec3 tint;
   varying vec2 offset;
   void main(){
    float r=length(offset);
    float air=pow(max(.0,1.-r),3.);
    float glow=.22*air+1.21*exp(-12.*r);
    float axis=min(abs(offset.x),abs(offset.y));
    glow+=.079*exp(-.12*axis*axis/(.00006+fwidth(r)*.004)-4.*r)*air;
    gl_FragColor=vec4(tint*glow*presence*night,1.);
   }`,
  })
  lens.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       totalEmissiveRadiance*=vColor.rgb;`,
    )
  }
  glow.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(glow, mesh)
  return { lens, plate, glow }
}

export function lampLight(night) {
  const { lens, plate, glow } = lampMaterials(night)
  for (const material of [lens, plate]) {
    const presence = { value: 1 }
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '|lamp'
    material.onBeforeCompile = shader => {
      compile(shader)
      shader.uniforms.presence = presence
      shader.fragmentShader = 'uniform float presence;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + revealTest)
    }
    material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => {
      presence.value = mesh.userData.opacity ?? 1
      material.emissive.setScalar(night.value * 19)
    }
  }
  return { lampLens: lens, lampPlate: plate, lampFlare: glow }
}

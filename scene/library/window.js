import * as T from 'three'
import { bindReveal, revealTest } from '../engine/reveal.js'
import reflection from './reflection.glsl'

export function windowGlass(light) {
  const { uniforms, vertexShader, fragmentShader } = T.ShaderLib.basic
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, fog: true, vertexShader, fragmentShader,
    uniforms: { ...T.UniformsUtils.clone(uniforms), presence: { value: 1 } },
  })
  material.forceSinglePass = true
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => {
    bindReveal(material, mesh)
    const inputs = mesh.userData.inputs
    if (!inputs) return
    for (const name of ['noiseBook', 'night', 'skySun']) light.uniforms[name].value = inputs[name].value
  }
  material.onBeforeCompile = shader => {
    const { noiseBook, night, skySun } = light.uniforms
    Object.assign(shader.uniforms, { noiseBook, night, skySun })
    const inputs = 'varying vec3 vSight, vSurface, vTint;\n'
    shader.vertexShader = inputs + 'attribute vec4 paint;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vSight=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        vSurface=mat3(modelMatrix)*normal;
        vTint=paint.rgb;
      `)
    shader.fragmentShader = inputs + 'uniform float presence, night; uniform sampler2D noiseBook;\n' + reflection + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', revealTest)
      .replace('#include <opaque_fragment>', `
        vec3 ray=normalize(vSight);
        vec3 face=normalize(vSurface);
        float angle=abs(dot(ray,face));
        float glare=.09+.9*pow(1.-angle,4.);
        vec3 mirror=reflect(ray,face);
        vec3 sky=skyward(mirror);
        float dust=haze2((vSight+cameraPosition).xy*.34);
        float a=glare+.06*dust;
        gl_FragColor=vec4(mix(sky,vTint*vTint,.1)*mix(1.,.55,night),a);
      `)
  }
  return material
}

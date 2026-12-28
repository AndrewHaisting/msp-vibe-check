import { DoubleSide, ShaderMaterial } from 'three'
import { bindReveal, revealTest } from '../engine/reveal.js'
import { waveMap } from '../current.js'
import coating from './bluff.glsl'

const vertexShader = `
  attribute vec3 profile;
  varying vec3 p;
  varying vec3 site;
  void main(){
    site=position;
    p=profile;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

export function tunnelLining(scene, night) {
  const material = new ShaderMaterial({
    uniforms: { night, grit: { value: waveMap }, aggregate: { value: scene.userData.gravel }, presence: { value: 1 } },
    vertexShader,
    fragmentShader: coating.replace('#include <reveal_test>', revealTest),
    side: DoubleSide,
  })
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh)
  return material
}

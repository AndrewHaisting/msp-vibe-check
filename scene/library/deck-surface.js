import { DoubleSide, ShaderMaterial } from 'three'
import { bindReveal, revealTest } from '../engine/reveal.js'
import { hazeGLSL } from '../environment/haze.js'
import { toSun } from '../environment/sky.js'
import { sunGLSL } from '../environment/sun.js'
import { waveMap } from '../current.js'
import paving from './deck.glsl'

const vertexShader = `
  attribute vec4 axis;
  attribute vec4 profile;
  attribute vec4 directions;
  uniform vec3 sun;
  varying vec3 site;
  varying vec4 section;
  varying vec4 lamps;
  void main(){
    site=position;
    section=axis;
    lamps=profile;
    lamps.y+=dot(directions.xy,sun.xz);
    lamps.z+=dot(directions.zw,sun.xz);
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
  }`

export function wearingCourse(scene, night, casting = null) {
  const material = new ShaderMaterial({
    uniforms: {
      ...scene.userData.sun,
      night,
      presence: { value: 1 },
      grit: { value: waveMap },
      aggregate: { value: scene.userData.gravel },
      casting: { value: casting },
      sun: { value: toSun },
    },
    vertexShader,
    fragmentShader: sunGLSL + '\n#define mist ' + hazeGLSL.trim().replaceAll('\n', '') + '\n' +
      paving.replace('#include <reveal_test>', revealTest),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    side: DoubleSide,
  })
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh)
  return material
}

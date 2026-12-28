import { bindReveal, revealTest } from '../engine/reveal.js'
import * as T from 'three'
import { toSun, cloudProjection } from '../environment/sky.js'
import { sunGLSL } from '../environment/sun.js'
import { hazeGLSL } from '../environment/haze.js'
import { waveMap } from '../current.js'
import reflected from './stainless.glsl'

const vertexShader = `
  attribute float gain;
  varying vec3 p, n, sheet;
  void main() {
    sheet = vec3(uv, gain);
    p = (modelMatrix * vec4(position,1.)).xyz;
    n = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * (modelViewMatrix * vec4(position,1.));
  }`

export function stainless(scene, maps, night) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: cloudProjection,
    uniforms: {
      ...scene.userData.sun,
      night,
      presence: { value: 1 },
      sun: { value: toSun },
      sky: maps.cloudField,
      grain: { value: waveMap },
    },
    vertexShader,
    fragmentShader: sunGLSL + '\n#define haze ' + hazeGLSL.trim().replaceAll('\n', '') + '\n' +
      reflected.replace('#include <reveal_test>', revealTest),
  })
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh)
  return material
}

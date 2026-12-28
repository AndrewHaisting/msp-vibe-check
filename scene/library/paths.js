import { bindReveal, revealTest } from '../engine/reveal.js'
import pitch from './pitch.glsl'
import { sunGLSL } from '../environment/sun.js'
import { poolsGLSL } from '../environment/path-light.js'
import * as T from 'three'
import { waveMap } from '../current.js'
import { hazeGLSL } from '../environment/haze.js'
import { shadeGLSL } from '../environment/woodland-shade.js'
import paving from './paving.glsl'

export function pathMaterial(scene, night) {
  const material = new T.ShaderMaterial({
    uniforms: {
      ...scene.userData.sun,
      night,
      presence: { value: 1 },
      grit: { value: waveMap },
      aggregate: { value: scene.userData.gravel },
      trussShade: { value: scene.userData.trussShade },
      pathLight: { value: scene.userData.pathLight },
      woodlandShade: { value: scene.userData.woodlandShade },
    },
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -3,
    vertexShader: `
      attribute vec4 layoutData;
      varying vec3 site;
      varying vec4 section;
      void main() {
        site = (modelMatrix * vec4(position, 1.)).xyz;
        section = layoutData;
        gl_Position = projectionMatrix * (viewMatrix * vec4(site, 1.));
      }`,
    fragmentShader:
      sunGLSL + poolsGLSL + shadeGLSL + '\n#define density ' + hazeGLSL.trim().replaceAll('\n', '') + '\n' + pitch +
      paving.replace('#include <reveal_test>', revealTest),
  })
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh)
  return material
}

import { earthRadius } from './globe.js'
import { opening as camera } from './opening.js'
import air from './air.glsl'
import survey from './survey.glsl'
import planet from './planet.glsl'

export const mapShader = `
  const float R = ${earthRadius};
  const vec2 column = vec2(${camera.position.x}, ${camera.position.z.toFixed(1)});
  ${survey}
  ${air}
`

export const earthShader = mapShader + planet

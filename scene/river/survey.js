import { mapShader } from '../environment/earth.js'
import { streetsUV } from '../environment/street-map.js'
import cityDepth from '../environment/city-depth.glsl'
import upland from './upland.glsl'
import { toSun } from '../environment/sky.js'

export function district(maps, shadows, night) {
  return {
    ...shadows.uniforms, toSun: { value: toSun }, night,
    meridian: maps.meridian, lamps: maps.lamps, streetMap: maps.streetMap,
  }
}

export const surface = `
  uniform sampler2D streetMap;
  uniform vec3 toSun;
  ${streetsUV}
  ${mapShader}
  ${cityDepth}
  ${upland}
`

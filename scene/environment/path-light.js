import { brushes, width, height } from '../geography/path-light.js'
import * as T from 'three'

export const poolsGLSL = `
  uniform sampler2D pathLight;
  vec2 pathExposure(vec2 p) {
    vec2 uv=(p+vec2(1320.,1640.))/vec2(3840.,2304.);
    return texture2D(pathLight,clamp(uv,vec2(0.),vec2(1.))).rg;
  }
`

export function lightField(scene) {
  const pixels = new Uint8Array(width * height * 2)
  const map = new T.DataTexture(pixels, width, height, T.RGFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  scene.userData.pathLight = map
  const { dab, pool } = brushes((x, y, channel, value) => {
    const n = 2 * (y * width + x) + channel
    pixels[n] = Math.min(255, pixels[n] + value)
  })
  const gardens = (scene.userData.gardens = [])
  const grasses = (scene.userData.grasses = [])
  const plantings = (scene.userData.plantings = [])
  return { dab, pool, gardens, grasses, plantings }
}

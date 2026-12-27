import * as T from 'three'

export const poolsGLSL = `
  uniform sampler2D pathLight;
  vec2 pathExposure(vec2 p) {
    vec2 uv=(p+vec2(1320.,1640.))/vec2(3840.,2304.);
    return texture2D(pathLight,clamp(uv,vec2(0.),vec2(1.))).rg;
  }
`

export function lightField(scene) {
  const width = 3840,
    height = 2304
  const pixels = new Uint8Array(width * height * 2)
  const map = new T.DataTexture(pixels, width, height, T.RGFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  scene.userData.pathLight = map
  function dab(x, z, r, k = 1, c = 0) {
    x += 1319.5
    z += 1639.5
    const rr = r * r
    for (let i = Math.max(1, Math.ceil(z - r)); i <= Math.min(height - 2, z + r); i++)
      for (let j = Math.max(1, Math.ceil(x - r)); j <= Math.min(width - 2, x + r); j++) {
        const d = ((x - j) ** 2 + (z - i) ** 2) / rr
        if (d >= 1) continue
        const n = 2 * (i * width + j) + c
        pixels[n] = Math.min(255, pixels[n] + 255 * k * (1 - d) ** 2)
      }
  }
  function pool(x, z, size = 1) {
    dab(x, z, 12 * size, 0.24, 1)
    dab(x, z, 6.6 * size, 0.58, 1)
    dab(x, z, 3 * size, 0.25, 1)
    for (let i = 0; i < 10; i++) dab(x + i * 0.41 * size, z - i * 0.74 * size, 0.91, 0.19)
  }
  const gardens = (scene.userData.gardens = [])
  const grasses = (scene.userData.grasses = [])
  const plantings = (scene.userData.plantings = [])
  return { dab, pool, gardens, grasses, plantings }
}

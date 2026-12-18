// Static indirect and directional transmittance. At four metres per texel
// this catches whole stands and their edges. The sign grove keeps its
// own voxel light volume and the opening's much finer projected shadow.
import * as T from 'three'
const width = 4096,
  height = 1024
export function shadowField() {
  const pixels = new Uint8Array(2 * width * height).fill(255)
  // Crown projected onto the floodplain. Approximate the longer afternoon
  // shadow by stretching the footprint in the direction away from the sun.
  function stamp(i, j, r, stretch, density, channel) {
    const reach = r * stretch
    const x0 = Math.max(0, Math.ceil(i - reach)),
      x1 = Math.min(width - 1, i + reach)
    const y0 = Math.max(0, Math.ceil(j - reach)),
      y1 = Math.min(height - 1, j + reach)
    const inv = 1 / (r * r),
      scale = inv / (stretch * stretch)
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = (x - i) * 0.87 + (y - j) * 0.494
        const v = (x - i) * 0.494 - (y - j) * 0.87
        const weight = 1 - (u * u * inv + v * v * scale)
        if (weight <= 0) continue
        pixels[(y * width + x) * 2 + channel] *= 1 - density * weight
      }
  }
  function tree(x, z, h, w) {
    const i = x * 0.25 + 1540 - 0.5,
      j = z * 0.25 + 746 - 0.5
    stamp(i, j, Math.max(1.4, (h * 0.158 + 0.41) * w), 1, 0.97, 0)
    stamp(i + h * 0.138, j - h * 0.245, Math.max(1.34, h * 0.122 * w), 2.24, 0.94, 1)
  }
  const map = new T.DataTexture(pixels, width, height, T.RGFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return { map, tree }
}

export const shadeGLSL = `
  uniform sampler2D woodlandShade;
  vec2 visibility(vec2 p){
    return texture2D(woodlandShade,(p*.25+vec2(1540.,746.))/vec2(4096.,1024.)).rg;
  }
`

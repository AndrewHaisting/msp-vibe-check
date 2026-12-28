import { Matrix3 } from 'three'
import { bilinear } from '../library/heights.mjs'
import { slope } from './slope.js'

export const maximumPlaces = typeof BENCH_PLACES === 'number' ? BENCH_PLACES : 4

export function elevation([cols, rows, code], floor, surveyed = false) {
  if (!Number.isSafeInteger(cols) || !Number.isSafeInteger(rows) || cols < 2 || rows < 2)
    throw Error('Invalid surface resolution')
  const bytes = atob(code)
  if (bytes.length !== cols * rows * (surveyed ? 2 : 1)) throw Error('Invalid surface grid')
  const height = new Float32Array(cols * rows)
  let cm = 0
  for (let i = 0; i < height.length; i++) {
    if (surveyed) {
      if (!(i % cols)) cm = 0
      cm += (bytes.charCodeAt(i * 2) | bytes.charCodeAt(i * 2 + 1) << 8) << 16 >> 16
      height[i] = floor + cm * .01
    } else height[i] = floor + ((bytes.charCodeAt(i) >> 2) - 32) * .2
  }
  const sample = bilinear(height, cols, rows)
  return (u, v) => sample(u * (cols - 1), v * (rows - 1))
}

export const cutUniforms = `
  uniform int surfaceCount;
  uniform mat3 surfaceUV[${maximumPlaces}];
`

export const replaceSurface = `
  if(soil.z>=0.)for(int i=0;i<surfaceCount;i++){
    vec2 uv=(surfaceUV[i]*vec3(site.xz,1.)).xy;
    if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))discard;
  }
`

function interval([x, z, width, depth]) {
  return [x, z, x + width, z + depth]
}

function rectangle([x, z, u, v], m) {
  const w = u - x, h = v - z
  return new Matrix3().set(
    m[0] / w, m[8] / w, (m[12] - x) / w,
    m[2] / h, m[10] / h, (m[14] - z) / h,
    0, 0, 1,
  )
}

export function surveyFloor({ extent, surround, floor }, grid) {
  return { bounds: surround ?? interval(extent), at: elevation(grid, floor, true) }
}

export function districtGround(land, material) {
  const surfaces = new Set()
  const surfaceCount = { value: 0 }
  const surfaceUV = { value: Array.from({ length: maximumPlaces }, () => new Matrix3()) }

  function refresh() {
    let count = 0
    for (const surface of surfaces) surfaceUV.value[count++].copy(surface.matrix)
    surfaceCount.value = count
  }

  function add(site) {
    if (surfaces.size >= maximumPlaces) throw Error('Too many surface replacements')
    const { coverage, inverse, pavingGrid, floor } = site
    const surface = { matrix: rectangle(coverage, inverse.elements), at: elevation(pavingGrid, floor) }
    surfaces.add(surface)
    refresh()
    return {
      survey(fields) {
        const floor = surveyFloor(site, fields)
        const patch = site.surround ? slope(floor, site.frame, land, material) : floor
        surface.matrix = rectangle(patch.bounds, inverse.elements)
        surface.at = patch.at
        refresh()
        return patch
      },
      release() {
        surfaces.delete(surface)
        refresh()
      },
    }
  }

  function height(x, z) {
    for (const surface of surfaces) {
      const m = surface.matrix.elements
      const u = m[0] * x + m[3] * z + m[6]
      const v = m[1] * x + m[4] * z + m[7]
      if (u >= 0 && u < 1 && v >= 0 && v < 1) return surface.at(u, v)
    }
  }
  return { add, height, uniforms: { surfaceCount, surfaceUV, vergeGrain: { value: null } } }
}

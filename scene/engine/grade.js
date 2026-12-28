import { DataTexture, FloatType, Matrix3, RGBAFormat } from 'three'
import { bilinear } from '../library/heights.mjs'
import { slope } from './slope.js'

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
  uniform highp sampler2D surfaceCuts;
`

export const replaceSurface = `
  if(soil.z>=0.)for(int i=0;i<surfaceCount;i++){
    vec4 bounds=texelFetch(surfaceCuts,ivec2(0,i),0);
    if(any(lessThan(site.xz,bounds.xy))||any(greaterThanEqual(site.xz,bounds.zw)))continue;
    vec3 p=vec3(site.xz,1.);
    vec2 uv=vec2(dot(texelFetch(surfaceCuts,ivec2(1,i),0).xyz,p),dot(texelFetch(surfaceCuts,ivec2(2,i),0).xyz,p));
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
  const texture = rows => new DataTexture(new Float32Array(rows * 12), 3, rows, RGBAFormat, FloatType)
  const surfaceCuts = { value: texture(1) }
  surfaceCuts.value.needsUpdate = true

  function refresh() {
    if (surfaces.size > surfaceCuts.value.image.height) {
      surfaceCuts.value.dispose()
      surfaceCuts.value = texture(2 ** Math.ceil(Math.log2(surfaces.size)))
    }
    const data = surfaceCuts.value.image.data
    let offset = 0
    for (const { matrix: { elements: m }, clip } of surfaces) {
      data.set(clip ?? [-1e10, -1e10, 1e10, 1e10], offset)
      data.set([m[0], m[3], m[6], 0, m[1], m[4], m[7], 0], offset + 4)
      offset += 12
    }
    surfaceCuts.value.needsUpdate = true
    surfaceCount.value = surfaces.size
  }

  function register(surface) {
    surfaces.add(surface)
    refresh()
    return () => {
      if (surfaces.delete(surface)) refresh()
    }
  }

  function cut(bounds, inverse, clip) {
    return register({ matrix: rectangle(bounds, inverse.elements), clip })
  }

  function survey(site, fields) {
    const floor = surveyFloor(site, fields)
    const patch = site.surround ? slope(floor, site.frame, land, material) : floor
    const matrix = rectangle(patch.bounds, site.inverse.elements)
    return { ...patch, claim: clip => register({ matrix, at: patch.at, clip }) }
  }

  function add(site) {
    const { coverage, inverse, pavingGrid, floor, clip } = site
    const surface = { matrix: rectangle(coverage, inverse.elements), at: elevation(pavingGrid, floor), clip }
    const release = register(surface)
    return {
      survey(fields) {
        const floor = surveyFloor(site, fields)
        const patch = site.surround ? slope(floor, site.frame, land, material) : floor
        surface.matrix = rectangle(patch.bounds, inverse.elements)
        surface.at = patch.at
        refresh()
        return patch
      },
      release,
    }
  }

  function height(x, z) {
    for (const { matrix: { elements: m }, at, clip } of surfaces) {
      if (!at || clip && (x < clip[0] || z < clip[1] || x >= clip[2] || z >= clip[3])) continue
      const u = m[0] * x + m[3] * z + m[6]
      const v = m[1] * x + m[4] * z + m[7]
      if (u >= 0 && u < 1 && v >= 0 && v < 1) return at(u, v)
    }
  }
  return { add, survey, height, cut, uniforms: { surfaceCount, surfaceCuts, vergeGrain: { value: null } } }
}

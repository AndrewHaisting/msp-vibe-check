import { DataTexture, FloatType, Matrix3, RGBAFormat } from 'three'
import { bilinear } from '../library/heights.mjs'
import { screenSample } from './reveal.js'
import { slope } from './slope.js'

function complete(steps) {
  let state
  do state = steps.next()
  while (!state.done)
  return state.value
}

export function elevation(grid, floor, surveyed = false) {
  return complete(decode(grid, floor, surveyed))
}

function* decode([cols, rows, code], floor, surveyed) {
  if (!Number.isSafeInteger(cols) || !Number.isSafeInteger(rows) || cols < 2 || rows < 2)
    throw Error('Invalid surface resolution')
  const bytes = atob(code)
  if (bytes.length !== cols * rows * (surveyed ? 2 : 1)) throw Error('Invalid surface grid')
  const height = new Float32Array(cols * rows)
  let cm = 0
  for (let i = 0; i < height.length; i++) {
    if (i && !(i % 4096)) yield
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
    vec4 cut=texelFetch(surfaceCuts,ivec2(1,i),0);
    if(cut.w<1.&&${screenSample}>=cut.w)continue;
    vec2 uv=vec2(dot(cut.xyz,p),dot(texelFetch(surfaceCuts,ivec2(2,i),0).xyz,p));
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

function join(clips, along) {
  const across = 1 - along
  clips.sort((a, b) => a[across] - b[across] || a[across + 2] - b[across + 2] || a[along] - b[along])
  const merged = []
  for (const box of clips) {
    const end = merged.at(-1)
    if (end && end[across] === box[across] && end[across + 2] === box[across + 2] && end[along + 2] === box[along])
      end[along + 2] = box[along + 2]
    else merged.push(box)
  }
  return merged
}

function combine(surfaces) {
  const groups = new Map()
  const rows = []
  for (const { matrix, clip, opacity = 1 } of surfaces) {
    const box = clip?.slice() ?? [-1e10, -1e10, 1e10, 1e10]
    if (opacity < 1) {
      if (opacity > 0) rows.push({ matrix, clip: box, opacity })
      continue
    }
    if (!groups.has(matrix)) groups.set(matrix, [])
    groups.get(matrix).push(box)
  }
  for (const [matrix, boxes] of groups)
    for (const clip of join(join(boxes, 0), 1)) rows.push({ matrix, clip, opacity: 1 })
  return rows
}

export function districtGround(land, material) {
  const surfaces = new Set()
  const texture = rows => new DataTexture(new Float32Array(rows * 12), 3, rows, RGBAFormat, FloatType)
  let map = texture(1), count = 0, dirty = true
  const surfaceCount = { get value() { flush(); return count } }
  const surfaceCuts = { get value() { flush(); return map } }

  function flush() {
    if (!dirty) return
    dirty = false
    const rows = combine(surfaces)
    if (rows.length > map.image.height) {
      map.dispose()
      map = texture(2 ** Math.ceil(Math.log2(rows.length)))
    }
    const data = map.image.data
    let offset = 0
    for (const { matrix: { elements: m }, clip, opacity } of rows) {
      data.set(clip, offset)
      data.set([m[0], m[3], m[6], opacity, m[1], m[4], m[7], 0], offset + 4)
      offset += 12
    }
    map.needsUpdate = true
    count = rows.length
  }

  function register(surface) {
    surfaces.add(surface)
    dirty = true
    function release() {
      if (surfaces.delete(surface)) dirty = true
    }
    release.show = opacity => {
      if (surface.opacity === opacity) return
      surface.opacity = opacity
      dirty = true
    }
    return release
  }

  function cut(bounds, inverse, clip) {
    return register({ matrix: rectangle(bounds, inverse.elements), clip })
  }

  function* prepare(site, fields) {
    const at = yield* decode(fields, site.floor, true)
    const floor = { at, bounds: site.surround ?? interval(site.extent) }
    const patch = site.surround ? yield* slope(floor, site.frame, land, material) : floor
    const matrix = rectangle(patch.bounds, site.inverse.elements)
    return { ...patch, claim: clip => register({ matrix, at: patch.at, clip }) }
  }

  function survey(site, fields) {
    return complete(prepare(site, fields))
  }

  function add(site) {
    const { coverage, inverse, pavingGrid, floor, clip } = site
    const surface = { matrix: rectangle(coverage, inverse.elements), at: elevation(pavingGrid, floor), clip }
    const release = register(surface)
    return {
      survey(fields) {
        const patch = survey(site, fields)
        surface.matrix = rectangle(patch.bounds, inverse.elements)
        surface.at = patch.at
        dirty = true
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
  return { add, survey, prepare, height, cut, uniforms: { surfaceCount, surfaceCuts, vergeGrain: { value: null } } }
}

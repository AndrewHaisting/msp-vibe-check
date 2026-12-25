import data from './terrain.json' with { type: 'json' }
import * as T from 'three'
import { upperFaces } from './upper-pools.js'
import { level, lower, ford, chambers } from './course.js'

// Keep the reflecting surface inside the valley. The original flat
// reaches run far past their banks. Clip each face to a strip spanning
// both sides of the actual channel, interpolating Y on the same plane.
function trim(vertices, indices) {
  const positions = [], faces = []
  const point = k => new T.Vector3().fromArray(vertices, indices[k] * 3)
  function clip(polygon, distance) {
    if (!polygon.length) return polygon
    const result = []
    let a = polygon.at(-1)
    let from = distance(a)
    for (const b of polygon) {
      const to = distance(b)
      if (from < 0 !== to < 0) result.push(a.clone().lerp(b, from / (from - to)))
      if (to >= 0) result.push(b)
      a = b
      from = to
    }
    return result
  }
  const { envelope } = data
  for (let i = 0; i < indices.length; i += 3) {
    const tri = [point(i), point(i + 1), point(i + 2)]
    const left = Math.min(tri[0].x, tri[1].x, tri[2].x)
    const right = Math.max(tri[0].x, tri[1].x, tri[2].x)
    // Strip edges increase downstream. Most triangles overlap just one.
    let first = 1, end = envelope.length
    while (first < end) {
      const mid = (first + end) >> 1
      if (envelope[mid][0] <= left) first = mid + 1
      else end = mid
    }
    for (let j = first; j < envelope.length && envelope[j - 1][0] < right; ++j) {
      const [x, a, b] = envelope[j - 1], [u, c, d] = envelope[j]
      let poly = clip(tri, p => p.x - x)
      poly = clip(poly, p => u - p.x)
      poly = clip(poly, p => p.z - T.MathUtils.lerp(a, c, (p.x - x) / (u - x)))
      poly = clip(poly, p => T.MathUtils.lerp(b, d, (p.x - x) / (u - x)) - p.z)
      if (poly.length < 3) continue
      const k = positions.length / 3
      for (const p of poly) positions.push(p.x, p.y, p.z)
      for (let n = 2; n < poly.length; n++) faces.push(k, k + n - 1, k + n)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

// Align the narrow rows to the oblique crests. Each reach shares its
// boundary vertices with the next, including the lock approaches.
export function pools() {
  const vertices = [],
    indices = []
  const rows = [
    -5100, -1200, -807, -700, -620, -526, -418, -365, -320, -260, -225, -200, -160, -120, -80, -40, -21, 0,
    55, 100, 142, 400, 2100,
  ]
  let stride
  for (const z of rows) {
    const x = [-8500, -210, 169, 900]
    for (const d of [-2, 2, 6, 10, 13, 15, 36]) x.push((d - lower(0, z)) / 0.625)
    x.push(1850, 8500)
    for (const d of [0, 2, 5, 8, 11, 13, 33]) x.push((d - ford(0, z)) / 0.915)
    x.push(12500)
    stride = x.length
    for (const v of x) vertices.push(v, level(v, z), z)
  }
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 1; j < stride; j++) {
      if (j === 3) continue
      const k = i * stride + j
      indices.push(k - 1, k + stride - 1, k, k, k + stride - 1, k + stride)
    }
  // Hold water level inside the closed chambers. The extra surface
  // starts behind the upper gates and ends within the lower miter.
  for (const [x, z, ax, az, from, to, left, right, y] of chambers) {
    const k = vertices.length / 3
    for (const t of [left, right])
      for (const u of [from, to]) vertices.push(x + ax * u - az * t, y, z + az * u + ax * t)
    indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
  }
  const regular = indices.length
  for (const f of upperFaces)
    for (const p of f) {
      indices.push(vertices.length / 3)
      vertices.push(...p)
    }
  const geo = trim(vertices, indices)
  // Bounds for the second mirror test. Paired faces in the long reaches,
  // individual triangles in the non-convex pools at Third Avenue.
  const patches = []
  const p = new T.Vector3()
  for (let i = 0; i < indices.length; i += i < regular ? 6 : 3) {
    const box = new T.Box3()
    for (let k = 0; k < (i < regular ? 6 : 3); k++)
      box.expandByPoint(p.fromArray(vertices, 3 * indices[i + k]))
    if (i >= regular)
      box.vertices = Array.from({ length: 3 }, (_, k) =>
        new T.Vector3().fromArray(vertices, 3 * indices[i + k]),
      )
    patches.push(box)
  }
  geo.userData.patches = patches
  return geo
}

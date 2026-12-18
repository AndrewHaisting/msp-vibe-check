import * as T from 'three'
import { level, falls, lower, ford, chambers } from './course.js'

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
    const x = [-8500, -210, 169]
    for (const d of [-182, -159, -139, -119, -2, 3, 8, 15, 20, 26, 32, 36, 65])
      x.push((d - falls(0, z)) / 0.849)
    for (const d of [-2, 2, 6, 10, 13, 15, 36]) x.push((d - lower(0, z)) / 0.625)
    x.push(1850, 8500)
    for (const d of [0, 2, 5, 8, 11, 13, 33]) x.push((d - ford(0, z)) / 0.915)
    x.push(12500)
    stride = x.length
    for (const v of x) vertices.push(v, level(v, z), z)
  }
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 1; j < stride; j++) {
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
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  // Each six-index patch is a convex combination of just four
  // elevations. Keep their bounds for the second mirror test.
  const patches = []
  const p = new T.Vector3()
  for (let i = 0; i < indices.length; i += 6) {
    const box = new T.Box3()
    for (let k = 0; k < 6; k++) box.expandByPoint(p.fromArray(vertices, 3 * indices[i + k]))
    patches.push(box)
  }
  geo.userData.patches = patches
  return geo
}

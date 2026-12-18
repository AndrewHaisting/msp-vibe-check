import * as T from 'three'
import { batch, V } from './model.js'
import { bend, end, grade, tilt } from './alignment.js'

export function assembly(parent) {
  const parts = batch(parent)
  const cube = new T.BoxGeometry()
  function member(shape, mat, x, y, z, w, h, d, tint, rotation) {
    if (z > end && !rotation) {
      // Match both end planes of adjacent segments. A rigid yaw would
      // leave a triangular gap along the outside of each turn.
      const from = z - d * 0.5,
        to = z + d * 0.5
      const x0 = bend(from),
        x1 = bend(to)
      const y0 = grade(from),
        y1 = grade(to)
      const matrix = new T.Matrix4().set(
        w,
        0,
        x1 - x0,
        x + 0.5 * (x0 + x1),
        0,
        h,
        y1 - y0,
        y + 0.5 * (y0 + y1),
        0,
        0,
        d,
        z,
        0,
        0,
        0,
        1,
      )
      parts.placeMatrix(shape, mat, matrix, tint)
      return
    }
    parts.place(shape, mat, V(x + bend(z), grade(z) + y, z), V(w, h, d), rotation ?? tilt(z), tint)
  }
  function run(mat, x, y, z, w, h, d, tint) {
    member(cube, mat, x, y, z, w, h, d, tint)
  }
  return { ...parts, member, run }
}

export function cast(rings) {
  const cuts = rings.map(([y, width, depth, b, x = 0, z = 0]) => {
    const u = width / 2,
      v = depth / 2
    return [
      [-u + b, -v],
      [u - b, -v],
      [u, -v + b],
      [u, v - b],
      [u - b, v],
      [-u + b, v],
      [-u, v - b],
      [-u, -v + b],
    ].map(([a, c]) => [x + a, y, z + c])
  })
  return loft(cuts)
}

export function loft(cuts) {
  const vertices = []
  const n = cuts[0].length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    for (let l = 1; l < cuts.length; l++) {
      const a = cuts[l - 1],
        b = cuts[l]
      vertices.push(...a[i], ...b[i], ...a[j], ...a[j], ...b[i], ...b[j])
    }
  }
  for (const level of [0, cuts.length - 1]) {
    const ring = cuts[level]
    const outline = ring.map(([x, , z]) => new T.Vector2(x, z))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline, [])) {
      if (level) vertices.push(...ring[a], ...ring[c], ...ring[b])
      else vertices.push(...ring[a], ...ring[b], ...ring[c])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.computeVertexNormals()
  return g
}

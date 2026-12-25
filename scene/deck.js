import * as T from 'three'
import { nearDetail } from './detail.js'
import { batch, V } from './model.js'
import { grade, tilt, bend, drift } from './alignment.js'

export function assembly(parent, range) {
  const parts = batch(parent)
  const cube = new T.BoxGeometry()
  if (range) nearDetail(cube, range)
  function member(shape, mat, x, y, z, w, h, d, tint, rotation = tilt(z)) {
    // Keep transverse joints together on the bend. A yaw would pull
    // adjacent lanes apart as their centrelines start to diverge.
    parts.place(shape, mat, V(x + bend(z), grade(z) + y, z), V(w, h, d), rotation, tint, drift(z))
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

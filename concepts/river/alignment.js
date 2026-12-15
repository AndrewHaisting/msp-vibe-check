import * as T from 'three'
import { batch, V } from './model.js'

// The bridge has two independent suspended decks. Use metres from the
// centre of the median for X and the same stationing as the island for Z.
export const origin = 60.73
export const skew = 0.00455
export const start = -21
export const span = 190.5
export const end = start + span
export const pitch = span / 25
export const outer = 21.31
export const inner = 1.067
export const rail = 20.21
export const firstPost = start + 5.92
export const postSpacing = (end - start - 11.84) / 20
export const directions = [-1, 1]
export const station = (panel) => start + panel * pitch

// Near-side sidewalk. The crown is from the bridge deck returns, distinct
// from both the road camber and the much deeper curve of the main cables.
const mid = (start + end) / 2
export const grade = (z) => 12.744 - 0.000131 * (z - mid) ** 2
const xAxis = V(1, 0, 0)
export const tilt = (z) => new T.Quaternion().setFromAxisAngle(xAxis, Math.atan(0.000262 * (z - mid)))
export const walkEdge = (z) => origin + skew * z - rail

// Keep tangent plates and vertical members in a common batch. Over a 7.62 m
// panel the difference between the chord and the crown is under 2 mm.
export function assembly(parent) {
  const parts = batch(parent)
  const cube = new T.BoxGeometry()
  function member(shape, mat, x, y, z, w, h, d, tint, rotation = tilt(z)) {
    parts.place(shape, mat, V(x, grade(z) + y, z), V(w, h, d), rotation, tint)
  }
  function run(mat, x, y, z, w, h, d, tint) {
    member(cube, mat, x, y, z, w, h, d, tint)
  }
  return { ...parts, member, run }
}

// Horizontal octagons. Rings can be inset or expanded for battered piers,
// chamfered concrete caps, and the overhanging lookout at each tower.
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

// A sequence of horizontal cuts with matching corners, including concave
// profiles like the inset vertical flutes below each cable saddle.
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

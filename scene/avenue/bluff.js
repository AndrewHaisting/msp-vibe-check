import { Vector3 } from 'three'
import { downtown, roadway } from './road.js'

// Continue from the last shear joint to the city grid. The skew of
// First Street is easiest to express as a Z offset across the two decks.
const first = downtown[0][0] - .18
const last = downtown.at(-1)[0]
const concrete = 0xc4beb1
const sidewalk = 0xefe4d0
const stripe = 0xfff6db

export function bluff(quad) {
  const at = new Vector3()
  for (const side of [-1, 1]) {
    function point(z, offset, rise = 0) {
      roadway(side, z, at, offset)
      return [at.x, at.y + rise, z]
    }
    function strip(lo, hi, x, y, u, v, tint) {
      // Split even the short paint lines where the road changes slope.
      for (let i = 1; i < downtown.length; i++) {
        const a = Math.max(lo, i === 1 ? first : downtown[i - 1][0])
        const b = Math.min(hi, downtown[i][0])
        if (a < b) quad(point(a, x, y), point(b, x, y), point(b, u, v), point(a, u, v), tint)
      }
    }
    const crossing = 353 - side * 3
    strip(first, last, -6.9, 0, 6.9, 0, 0xb8b9ba)
    // Outside curb, paving, fascia and the join to the last sidewalk slab.
    for (const [lo, hi] of [[first, crossing - 7.3], [crossing + 7.3, last]]) {
      strip(lo, hi, 6.9, -.13, 6.9, .191, concrete)
      strip(lo, hi, 6.9, .191, 11.48, .226, sidewalk)
    }
    strip(crossing - 7.3, crossing + 7.3, 6.9, 0, 11.48, 0, 0xb8b9ba)
    for (const z of [crossing - 7.3, crossing + 7.3])
      quad(point(z, 6.9), point(z, 11.48), point(z, 11.48, .226), point(z, 6.9, .191), concrete)
    strip(first, last, 11.48, .226, 11.48, -1.45, 0xa39c90)
    strip(first, 290, 11.48, .226, 11.48, .938, concrete)
    strip(first, 290, 11.48, .938, 11.07, .938, sidewalk)
    strip(first, 290, 11.07, .938, 11.07, .219, concrete)
    for (const z of [first, 290])
      quad(point(z, 11.07, .219), point(z, 11.48, .219), point(z, 11.48, .938), point(z, 11.07, .938), concrete)
    for (let z = first + 2.52; z < last; z += 2.52)
      if (Math.abs(z - crossing) > 7.32)
        strip(z, z + .022, 6.91, .196, 11.48, .231, 0x665b54)

    const stop = crossing + side * 14
    for (const [lo, hi] of [[first, crossing - 11], [crossing + 11, last]]) {
      strip(lo, hi, 5.62, .009, 5.73, .009, stripe)
      strip(lo, hi, -6.20, .009, -6.09, .009, 0xffce6f)
      for (const x of [-2.42, 1.2])
        for (let z = lo + .7; z < hi; z += 8.6)
          strip(z, Math.min(hi, z + 2.95), x, .009, x + .11, .009, stripe)
    }
    strip(stop, stop + .441, -6.22, .011, 5.73, .011, stripe)
    for (const direction of [-1, 1]) {
      const z = crossing + 9 * direction
      for (let t = -6.67; t < 6.6; t += 1.16) {
        const shift = -.39 * t * side
        strip(z - 1.63 + shift, z + 1.63 + shift, t, .012, t + .55, .012, stripe)
      }
    }
    // Drain channels at the back of each island and the low median wall.
    strip(first, 328, -6.9, .05, -6.59, .05, 0x9c9182)
    strip(first, 328, -6.9, .675, -6.59, .675, sidewalk)
    strip(first, 328, -6.59, .675, -6.59, 0, concrete)
    strip(first, 328, -6.9, 0, -6.9, .675, concrete)
  }
  for (let i = 1; i < downtown.length; i++) {
    const a = downtown[i - 1], b = downtown[i]
    const band = row => row[0] < 330 ? [.1, 0xa89c85] : [0, 0xaaa8a3]
    const edge = (row, col, sign) => [row[col] + sign * 6.9, row[2] + band(row)[0], row[0]]
    quad(edge(a, 1, 1), edge(b, 1, 1), edge(b, 3, -1), edge(a, 3, -1), band(a)[1])
  }
}

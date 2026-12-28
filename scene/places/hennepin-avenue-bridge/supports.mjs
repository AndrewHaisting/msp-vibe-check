import { landing } from './floors.mjs'
import * as T from 'three'
import { V, arch, cast, hardware } from '../../library/suspension/deck.mjs'
import { start, end, directions, grade, outer } from '../../geography/hennepin.js'
import { westStairs } from './stairs.mjs'
import { scrollwork } from './ironwork.mjs'

function lookout(parts, stone, side, z, y, trim, ornament) {
  const { place, box, beam } = parts
  const x = side * 23.76
  place(
    cast([
      [-4.55, 4.65, 5.44, 0.48, -side * 1.9],
      [-4.39, 4.75, 5.55, 0.52, -side * 1.9],
      [-2.97, 6.58, 7.58, 1.48, -side * 1.02],
      [-2.87, 6.89, 7.79, 1.51, -side * 0.97],
      [-1.39, 9.71, 11.85, 2.91],
      [-1.24, 9.81, 11.96, 2.98],
      [-1.13, 10.03, 12.13, 3.13],
      [-0.95, 10.13, 12.19, 3.18],
      [0, 9.72, 11.92, 3.03],
    ]),
    stone,
    V(x, y, z),
    V(1, 1, 1),
  )
  const outline = [
    [20.21, -5.92],
    [25.52, -5.92],
    [28.46, -2.94],
    [28.46, 2.94],
    [25.52, 5.92],
    [20.21, 5.92],
  ]
  for (let j = 1; j < outline.length; j++) {
    const [a, b] = outline[j - 1],
      [u, v] = outline[j]
    const fraction = z === end && j === 4 ? .39 : 1
    const x0 = side * a,
      x1 = side * T.MathUtils.lerp(a, u, fraction),
      z0 = z + b,
      z1 = z + T.MathUtils.lerp(b, v, fraction)
    const len = Math.hypot(x1 - x0, z1 - z0)
    const theta = Math.atan2(x1 - x0, z1 - z0)
    const q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), theta)
    box(stone, (x0 + x1) * 0.5, y + 0.328, (z0 + z1) * 0.5, 0.297, 0.681, len + 0.112, 0xd8d1c3, theta)
    beam(trim, [x0, y + 1.427, z0], [x1, y + 1.427, z1], 0.104, true)
    beam(trim, [x0, y + 0.728, z0], [x1, y + 0.728, z1], 0.058)
    const count = Math.round(len / 0.55)
    for (let n = 0; n < count; n++) {
      const f = (n + 0.5) / count
      place(
        ornament,
        trim,
        V(x0 + (x1 - x0) * f, y + 0.754, z0 + (z1 - z0) * f),
        V(1, 0.636, len / count),
        q,
      )
      if (n % 4 === 0)
        box(
          trim,
          x0 + ((x1 - x0) * n) / count,
          y + 1.02,
          z0 + ((z1 - z0) * n) / count,
          0.092,
          0.78,
          0.12,
          0xe2ecec,
          theta,
        )
    }
  }
}

export function supports(context, m, bulbs) {
  const { column: stone, trim } = m
  const parts = hardware(context)
  const { place, box } = parts
  const archway = arch(21.7, 5.82, 1.69, 8.72, 3.58)
  const column = cast([
    [1.62, 5.42, 5.52, 0.57],
    [2.516, 5.33, 5.41, 0.52],
    [2.61, 5.16, 5.25, 0.49],
    [7.11, 4.61, 4.66, 0.38],
    [7.34, 4.93, 4.88, 0.45],
    [8.95, 5.02, 4.96, 0.42],
  ])
  const unit = V(1, 1, 1)
  for (const z of [start, end]) {
    const h = grade(z)
    place(column, stone, V(0, 0, z), unit)
    for (const side of directions) {
      place(column, stone, V(side * (outer + 0.42), 0, z), unit)
      place(archway, stone, V(side * 10.84, 0, z), unit)
      landing(context.make, side * 23.76, h, z)
      lookout(parts, stone, side, z, h, trim, scrollwork(2))
      box(stone, side * 10.77, 8.769, z, 21.63, 0.173, 3.84, 0x98856c)
      for (let n = 0; n < 7; n++) {
        const x = side * (1.1 + n * 3.36)
        box(m.dark, x, 8.917, z, 0.74, 0.188, 1.26)
        box(m.girder, x, 9.02, z, 0.86, 0.048, 1.43)
      }
    }
  }
  westStairs(context, { ...stone, reflect: false }, trim, bulbs)
}

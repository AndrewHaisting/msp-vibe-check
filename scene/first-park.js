import { bend, directions, end, grade, origin, outer, skew, station } from './alignment.js'
import { route, span } from './works.js'
import { west } from './reach.js'

const stone = 0xb19b7f,
  coping = 0xd2c3ab,
  concrete = 0xb2a896,
  iron = 0x315463
const sin = Math.sin(skew),
  cos = Math.cos(skew)
const point = (x, z) => [origin + x * cos + z * sin, z * cos - x * sin]

function anchors(g) {
  // The four backstays stay straight while the roadway turns above them.
  const section = span(point(0, 0), point(0, 300))
  for (const x of [-outer, 0, outer]) {
    const w = x === 0 ? 2.81 : 1.92
    g.box(section, stone, 215.42, 220.74, 2.1, 6.85, x - w, x + w)
    g.box(section, 0x90816d, 215.29, 220.85, 4.57, 4.86, x - w - 0.12, x + w + 0.12)
    g.box(section, 0x897862, 215.61, 220.59, 6.8, 7.74, x - w + 0.19, x + w - 0.19)
    g.box(section, coping, 215.48, 220.7, 7.59, 8.02, x - w - 0.04, x + w + 0.04)
    for (let y = 5.2; y < 7; y += 0.53)
      g.box(section, 0x756652, 215.4, 220.76, y, y + 0.024, x - w - 0.015, x + w + 0.015)
  }
  for (const side of directions) {
    const x = side * 11.01
    g.box(section, 0x716457, 216.71, 219.13, 7.72, 8.105, x - 10, x + 10)
    g.box(section, 0x6f7777, 217.07, 218.72, 8.09, 8.21, x - 9, x + 9)
  }
  const z = station(37),
    middle = -bend(z),
    y = grade(z)
  g.box(section, stone, z - 3, z + 3, 3, y - 2.5, middle - 21, middle + 21)
  g.box(section, concrete, z - 0.23, z + 5.91, 5.8, y - 0.34, middle - 20.4, middle + 20.4)
  g.box(section, 0x877564, z - 3.1, z - 1.1, y - 3.1, y - 2.6, middle - 21.4, middle + 21.4)
  // Splay into the last few metres of Hennepin at 1st Street. The road,
  // raised pavements and median meet the terrain on the far side.
  const cross = (offset, t, h = 0) => {
    const [x, p] = point(bend(z) + 2.41 * t + offset * (1 - 0.101 * t), z + 9 * t)
    return [x, (y - 0.235) * (1 - t) + 10.218 * t + h, p]
  }
  function strip(left, right, from, to, h, c, light = 0) {
    g.face(
      c,
      cross(left, from, h),
      cross(left, to, h),
      cross(right, to, h),
      cross(right, from, h),
      light,
    )
  }
  strip(-15.92, 15.92, 0, 1, 0, 0x7f674c, 0.024)
  strip(-2.46, 2.46, 0, 1, 0.028, 0xada596, 0.091)
  for (const s of directions) {
    const x = s * 18.15
    strip(x - 2.32, x + 2.32, 0, 1, 0.18, 0xb7a589, 0.062)
    const curb = 15.83 * s
    // Face each curb toward its traffic and close the far end of the walk.
    const a = s < 0 ? 0 : 1,
      b = 1 - a
    g.face(
      0x86725e,
      cross(curb, a, 0),
      cross(curb, a, 0.18),
      cross(curb, b, 0.18),
      cross(curb, b, 0),
    )
    g.face(
      0x897868,
      cross(x - 2.32, 1, 0),
      cross(x + 2.32, 1, 0),
      cross(x + 2.32, 1, 0.18),
      cross(x - 2.32, 1, 0.18),
    )
    for (const line of [2.82, 6.56, 10.18, 14.57]) {
      const u = s * line
      const dash = line > 3 && line < 14
      strip(u - 0.06, u + 0.06, dash ? 0.25 : 0, dash ? 0.58 : 1, 0.014, 0xd9ceb0, 0.092)
    }
    // Stop line before the mapped crossing on the far pavement.
    strip(9 * s - 6.21, 9 * s + 6.21, 0.78, 0.827, 0.018, 0xc5b8a0, 0.062)
    g.box(
      section,
      stone,
      z - 3,
      z + 4,
      3,
      y - 0.1,
      middle + s * 20.2 - 0.23,
      middle + s * 20.2 + 0.23,
    )
  }
}

function stairs(g, side) {
  const [x, z] = point(side * 26.99, end + 4.43)
  const top = grade(end)
  const path = [
    [x - 0.25 * side, z - 0.25, top],
    [x + 0.56 * side, z + 0.56, top],
    [x + 1.88 * side, z + 1.88, 10.49],
    [x + 2.76 * side, z + 2.76, 10.49],
    [x + 4.09 * side, z + 4.09, 9.44],
    ...(side < 0
      ? [
          [29.44, 179.1, 9.44],
          [28.07, 177.85, 9.44],
          [24.14, 174.29, 6.69],
          [22.87, 173.11, 6.69],
          [21.68, 174.38, 6.69],
          [18.12, 178.22, 3.7],
          [16.94, 179.49, 3.7],
          [13.43, 177.73, 3.7],
          [9.7, 173.1, 3.21],
        ]
      : [
          [92.82, 179.22, 9.44],
          [94, 177.95, 9.44],
          [97.7, 173.69, 6.69],
          [99.94, 171.11, 6.69],
          [103.58, 166.94, 3.67],
          [104.96, 165.36, 3.67],
        ]),
  ]
  route(path, (section, i) => {
    const { length } = section
    const h = path[i][2],
      low = path[i + 1][2]
    const n = Math.round((h - low) / 0.17)
    const w = i === 0 ? 2.04 : 1.54
    g.profile(section, stone, -w, w, [
      [0, h - 0.66],
      [length, low - 0.66],
      [length, low - 0.04],
      [0, h - 0.04],
    ])
    if (n > 0) {
      for (let j = 0; j < n; j++) {
        const y = h + ((low - h) * (j + 1)) / n
        const edge = (length * j) / n
        g.box(section, concrete, edge, (length * (j + 1)) / n, y - 0.235, y, -w + 0.13, w - 0.13)
        g.box(section, coping, edge - 0.012, edge + 0.04, y - 0.032, y + 0.002, -w + 0.13, w - 0.13)
      }
    } else {
      g.box(section, concrete, 0, length, h - 0.25, h, -w, w)
      if (i === 4 || i === 7)
        g.box(section, stone, length * 0.5 - 0.64, length * 0.5 + 0.64, 2.6, h - 0.5, -0.8, 0.8)
    }
    for (const s of directions) {
      const off = s * 1.44
      g.beam(section, stone, 0, h, length, low, off, 0.28, 0.2)
      for (const y of [0.29, 1.11]) g.beam(section, iron, 0, h + y, length, low + y, off, 0.076)
      const m = Math.ceil(length / 0.23)
      for (let j = 0; j < m; j++) {
        const y = h + ((low - h) * j) / m
        const p = (j / m) * length
        const r = j % 6 === 0 ? 0.047 : 0.018
        g.box(section, iron, p - r, p + r, y + 0.11, y + 1.11, off - r, off + r)
      }
      if (i === 5 || i === 7) {
        g.box(section, iron, -0.1, 0.1, h, h + 1.53, off - 0.11, off + 0.11)
        g.box(section, 0xcabb9c, -0.13, 0.13, h + 1.32, h + 1.62, off - 0.13, off + 0.13, 1.41)
        g.box(section, iron, -0.17, 0.17, h + 1.62, h + 1.69, off - 0.17, off + 0.17)
      }
    }
  })
}

function promenade(g) {
  // Follow the retaining wall at the upper pool. Leave the access paths
  // and the space between the bridge piers free of the low seat wall.
  const shore = west.filter(([x]) => x >= -34 && x <= 161.7)
  route(shore, (section, i, total) => {
    const { at, length } = section
    const start = shore[i][0]
    const n = Math.ceil(length / 1.15)
    const wave = (d) => 6.41 + 1.09 * Math.sin(0.24 * d)
    for (let j = 0; j < n; j++) {
      const a = (j * length) / n,
        b = ((j + 1) * length) / n
      const [x] = at(a, 0, 0)
      const left = wave(total + a),
        right = wave(total + b)
      const y = 3.214
      const c = j % 3 === 0 ? 0xbcb5a6 : 0xc1b9ab
      g.face(c, at(a, y, 0.06), at(a, y, left), at(b, y, right), at(b, y, 0.06))
      // A slight reveal in front of the seat and joints across the walk.
      if (j % 3 === 0)
        g.box(section, 0x938a79, a, a + 0.023, y - 0.01, y + 0.003, 0.16, Math.min(left, right))
      if ((x > 5 && x < 15) || (x > 28 && x < 92) || (x > 101 && x < 110)) continue
      const block = span(at(a, 0, left), at(b, 0, right))
      g.box(block, 0x8e816d, -0.02, block.length + 0.02, 2.38, y + 0.37, -0.07, 0.57)
      g.box(block, coping, -0.017, block.length + 0.017, y + 0.37, y + 0.52, -0.17, 0.65)
    }
    if (start < 85.1) g.box(section, stone, 0, length, 2, 3.2, 0.05, 5.36)
  })
}

export function firstPark(g) {
  anchors(g)
  for (const side of directions) stairs(g, side)
  promenade(g)
}

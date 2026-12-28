import { islandRail, railHeight as grade } from '../geography/rail-bed.js'
import { sides } from './spans.js'
import { shaft, web } from './webs.js'

export const axes = [-10.67, 0, 52.12, 82.6, 104.85, 129.84, 143.25, 156.66]
export const zinc = 0xa5a7a8,
  silver = 0x888e95,
  steel = 0x555960,
  rust = 0x83492f,
  soot = 0x342f2d,
  stone = 0xa88d6b,
  sand = 0xb09a80

export function seat({ loft, box }, t, top, width, ashlar = false, massive = false) {
  const pigment = ashlar ? stone : sand
  const thick = massive ? 3.88 : 2.62
  const joint = ashlar ? 0.59 : 0
  const foot = top * (ashlar ? 0.83 : 0.61)
  const courses = ashlar ? 6 : 2
  for (let j = 0; j < courses; j++) {
    const h = foot / courses
    const y = j * h
    const w = width + 1.6 * (1 - j / courses),
      breadth = thick + 0.97 * (1 - j / courses)
    loft(
      pigment,
      [shaft(y - (j ? 0.01 : 1.8), 0, t, w + 0.16, breadth + 0.1), shaft(y + h, 0, t, w, breadth)],
      0.74 + 0.075 * (j % 2),
      0,
      joint,
    )
  }
  loft(
    pigment,
    [shaft(foot, 0, t, width + 0.12, thick + 0.16), shaft(top, 0, t, width, thick)],
    0.71,
    0,
    joint,
  )
  box(0xc4ae8b, 0, top - 0.21, t, width + 0.42, 0.42, thick + 0.26, 0.75)
  function end(u, base, cap, d) {
    return [
      [u, base, t - d],
      [u, base, t + d],
      [u, cap, t + d * 0.84],
      [u, cap, t - d * 0.84],
    ]
  }
  loft(
    pigment,
    [end(-width * 0.5 + 1, -1, foot + 0.11, thick * 0.64), end(-width * 0.5 - 1.98, -1, foot * 0.76, 0.19)],
    0.86,
    0,
    joint,
  )
  for (const s of sides) {
    for (const side of sides) {
      box(
        0x694a37,
        width * 0.46 * s,
        top * 0.46,
        t + (thick * 0.5 + 0.122) * side,
        0.131,
        top * 0.6,
        0.091,
        0.64,
      )
    }
  }
}

export function abutment({ box, loft }, t, s, width) {
  const y = grade(t)
  box(sand, 0, (y - 2) * 0.5, t + 2 * s, width + 0.4, y + 1, 4, 0.69, 0, 0.62)
  box(0xd5c6ad, 0, y - 0.83, t + s * 2, width + 0.69, 0.64, 4.32)
  for (const k of sides) {
    const u = k * width * 0.5
    loft(
      stone,
      [web(t, u, -1, y - 0.28, 0.82), web(t + s * 14, u + k * 2.7, -1, grade(t + s * 14) - 0.5, 0.65)],
      0.86,
      0,
      0.62,
    )
  }
}

export function track({ box, beam, loft }, a, b, ballast = true) {
  const size = b - a,
    count = Math.round(size / 0.672)
  if (ballast) {
    const bed = (t) => web(t, 0, grade(t) - 0.55, grade(t) - 0.163, 10.38, 8.23)
    loft(0x756d65, [bed(a), bed(b)], 0.81, 0, 5)
  }
  for (const s of sides) {
    const u = s * 2.17
    for (let j = 0; j < count; j++) {
      const t = a + ((j + 0.5) * size) / count
      box(j % 3 ? 0x655244 : soot, u, grade(t) - 0.179, t, 3.11, 0.195, 0.248, 0.82)
    }
    for (const k of sides) {
      const x = u + k * 0.724
      beam(rust, [x, grade(a), a], [x, grade(b), b], 0.119, 0.16, 0.87)
      beam(zinc, [x, grade(a) + 0.078, a], [x, grade(b) + 0.078, b], 0.084, 0.026, 1.21)
      if (!ballast)
        beam(soot, [x - k * 0.23, grade(a) - 0.023, a], [x - k * 0.23, grade(b) - 0.023, b], 0.11, 0.104)
    }
  }
}

export function plate(site, a, b, u, depth, width, paint) {
  const { beam, box } = site
  const line = (t, y) => [u, grade(t) - 0.53 - y, t]
  beam(paint, line(a, depth / 2), line(b, depth / 2), 0.151, depth, 0.84, 0, -1)
  for (const h of [0.05, depth]) beam(steel, line(a, h), line(b, h), width, 0.104, 0.8)
  beam(rust, line(a, depth - 0.112), line(b, depth - 0.112), 0.168, 0.126, 0.86)
  const n = Math.round((b - a) / 1.5)
  for (let j = 0; j <= n; j++) {
    const t = a + ((b - a) * j) / n
    box(steel, ...line(t, depth / 2), 0.313, depth, 0.077, 0.71)
  }
}

export function walk({ box, beam }, a, b, u) {
  const point = (t, h) => [u, grade(t) + h, t]
  beam(silver, point(a, -0.112), point(b, -0.112), 0.89, 0.178, 0.86)
  for (const h of [0.51, 1.01]) beam(0x88827a, point(a, h), point(b, h), 0.059, 0.071)
  const n = Math.ceil((b - a) / 2.38)
  for (let j = 0; j <= n; j++)
    box(j % 4 ? steel : rust, ...point(a + (j * (b - a)) / n, 0.39), 0.088, 1.27, 0.082)
}

export function ballast(make, a, b) {
  const site = make.sections()
  const [x, z, dx, dz] = islandRail
  const scale = 1 / (dx * dx + dz * dz)
  const point = (u, t) => [
    x + (dz * u + dx * t) * scale,
    grade(t) + .093 - Math.max(0, Math.abs(u) - 4.59) * 1.27,
    z + (dz * t - dx * u) * scale,
  ]
  for (const [left, right] of [[-6.8, -4.59], [-4.59, 4.59], [4.59, 6.8]])
    make.deck([a, b].map(t => [point(left, t), point(right, t)]), { solid: true })
  const { loft } = site
  track(site, a, b)
  const len = b - a,
    n = Math.ceil(len / 27)
  for (let i = 0; i < n; i++) {
    const x = a + (i * len) / n,
      z = a + ((i + 1) * len) / n
    loft(
      0x675d55,
      [web(x, 0, -0.48, grade(x) - 0.36, 13.4, 9.46), web(z, 0, -0.48, grade(z) - 0.36, 13.4, 9.46)],
      0.84,
    )
  }
}

import { definePlace } from '../define.mjs'
import { parkFloor } from '../../geography/parkway-grade.js'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { seedRandom } from '../../library/random.js'
import { shade, looseFurniture } from '../../library/patio.js'
import { plane, rectangle } from '../../library/profiles.js'
import { lettering } from '../../library/type.js'
import { millFrame, plazaPoint } from '../../geography/columbia.js'

const cream = 0xd2b997,
  ashlar = 0xafa692,
  charcoal = 0x353234,
  silver = 0xa7a5a0,
  wood = 0x986842,
  concrete = 0xbeb7aa,
  amber = 0xffc17a
const height = (x, v) => ground(...plazaPoint(x, v))

function arch(site, fine, x, z, radius, y, top, wall, levels, door) {
  const depth = 0.171 * levels
  const face = (r, h, t) => [x + r * Math.cos(t), y + r * Math.sin(t), z + h]
  const count = 28
  function arc(i, r, v) {
    return face(r, v, (Math.PI * i) / count)
  }
  const course = wall === ashlar ? 2.276 : 2.078
  const outline = Array.from({ length: count + 1 }, (_, i) => {
    const p = arc(i, radius, 0)
    return [p, [p[0], top, z], [p[0], top, z + 0.83], [p[0], p[1], z + 0.83]]
  })
  site.loft(wall, outline, 1, 0, course)
  for (let layer = 0; layer < levels; layer++) {
    const r = radius - layer * 0.104
    const v = 0.162 * layer
    const pieces = Array.from({ length: count + 1 }, (_, i) => [
      arc(i, r + 0.009, v),
      arc(i, r - 0.104, v),
      arc(i, r - 0.104, v + 0.178),
      arc(i, r + 0.01, v + 0.178),
    ])
    site.loft(wall, pieces, 1 - layer * 0.067, 0.013, course)
    for (const d of [-1, 1])
      site.box(
        wall,
        x + (r - 0.047) * d,
        (y + 2.24) / 2,
        z + v + 0.084,
        0.112,
        y - 2.24,
        0.17,
        1 - layer * 0.067,
        0.013,
        course,
      )
  }
  const half = radius - 0.105 * levels
  const glass = z + depth + 0.057
  const head = y + half + 0.028
  rectangle(
    site,
    plane(x, glass, 0, -1),
    0x424953,
    0,
    (head + 2.25) / 2,
    2 * radius,
    head - 2.25,
    0,
    1,
    0.59,
    -6,
  )
  for (const d of [-1, 1]) {
    fine.box(charcoal, x + d * (half - 0.037), (y + 2.32) / 2, glass - 0.012, 0.093, y - 2.28, 0.095)
    fine.box(charcoal, x + d * half * 0.661, (y + 2.33) / 2, glass - 0.009, 0.063, y - 2.33, 0.092)
    if (door) {
      fine.box(charcoal, x + 0.91 * d, 3.54, glass - 0.018, 0.092, 2.37, 0.11)
      fine.box(silver, x + 0.124 * d, 3.43, glass - 0.136, 0.036, 0.662, 0.039)
      for (const h of [3.105, 3.749]) fine.box(silver, x + 0.124 * d, h, glass - 0.076, 0.036, 0.034, 0.136)
    }
  }
  const bar = door ? 4.74 : 3.2
  const w = 2 * Math.sqrt(half ** 2 - Math.max(0, bar - y) ** 2)
  fine.box(charcoal, x, bar, glass - 0.032, w, 0.085, 0.104)
  fine.box(
    charcoal,
    x,
    (2.29 + (door ? bar : head)) / 2,
    glass - 0.041,
    door ? 0.097 : 0.067,
    (door ? bar : head) - 2.29,
    0.096,
  )
}
function pavilion(site, fine, landscape) {
  function wall(l, r, y, b, v, t, color = cream, stone = 2.078) {
    site.box(color, (l + r) * 0.5, (b + y) * 0.5, (v + t) * 0.5, r - l, b - y, t - v, 1, 0, stone)
  }
  wall(0, 25.18, 1.96, 6.93, 1.34, 14.58)
  wall(0, 25.18, 6.875, 7.352, 0.01, 14.63)
  wall(0, 25.18, 10.915, 11.833, 0, 14.63)
  wall(0.036, 25.154, 7.323, 11.26, 1.2, 14.59)
  wall(0.02, 2.73, 1.28, 6.92, 0, 1.4)
  arch(site, fine, 5.04, 0, 2.31, 3.86, 6.92, cream, 4, true)
  wall(7.35, 9.32, 1.28, 6.92, 0, 1.4)
  lettering(fine, plane(1.669, -0.023, 0, -1), 'WATER WORKS', 6.075, 1.994, 0.183, 0x343331, 0.067, 0.032)
  lettering(fine, plane(1.125, -0.023, 0, -1), 'PARK PAVILION', 5.798, 0.986, 0.091, 0x3e3b36, 0.067, 0.025)
  wall(9.32, 10.189, 1.23, 6.975, -0.17, 1.49, ashlar, 2.298)
  arch(site, fine, 12.1, -0.17, 1.911, 4.093, 6.975, ashlar, 2, false)
  wall(14.011, 15.23, 1.23, 6.975, -0.17, 1.49, ashlar, 2.298)
  wall(15.23, 15.65, 1.23, 6.91, 0, 1.42)
  wall(15.65, 16.518, 1.23, 6.91, 0.056, 1.43)
  wall(16.518, 24.71, 1.63, 3.056, 0.053, 1.44)
  wall(16.518, 24.71, 5.463, 6.91, 0.053, 1.44)
  wall(24.71, 25.18, 1.23, 6.91, 0, 1.44)
  function lights(l, r, a, b, n, face) {
    const step = (r - l) / n
    for (let i = 0; i < n; i++) {
      const x = l + (i + 0.5) * step
      rectangle(
        site,
        plane(x, face + 0.391, 0, -1),
        0x697c8f,
        0,
        (a + b) / 2,
        step,
        b - a,
        0,
        1,
        i % 3 === 0 ? 0.68 : 0.41,
        i % 5 === 2 ? -7 : -6,
      )
      for (const s of [-1, 1])
        fine.box(charcoal, x + s * (step * 0.5 - 0.036), (a + b) / 2, face + 0.37, 0.074, b - a, 0.128)
      fine.box(charcoal, x, (a + b) / 2, face + 0.344, 0.046, b - a, 0.088)
      for (const h of [a + 0.042, b - 0.042]) fine.box(charcoal, x, h, face + 0.348, step, 0.068, 0.097)
      fine.box(0xb78b66, x, b - 0.088, face + 0.178, step, 0.075, 0.324, 1, 0.12)
      if (i < n - 1 && a > 7.3)
        site.box(cream, x + 0.5 * step, (a + b) / 2, face + 0.266, 0.296, b - a, 0.746, 1.07, 0.025, 2.073)
    }
    site.box(silver, (l + r) / 2, a, face + 0.146, r - l, 0.051, 0.519)
  }
  lights(16.518, 24.71, 3.052, 5.47, 4, 0.064)
  wall(0, 2.93, 7.32, 10.952, 0, 1.24)
  lights(2.93, 8.16, 7.977, 10.94, 1, 0)
  wall(2.93, 8.16, 7.348, 7.977, 0, 1.22)
  wall(8.16, 9.02, 7.319, 10.945, 0, 1.24)
  lights(9.02, 24.7, 7.336, 10.942, 7, 0)
  wall(24.7, 25.18, 7.319, 10.945, 0, 1.24)
  for (const side of [0, 25.18]) {
    const d = side ? 1 : -1
    for (let i = 0; i < 4; i++) {
      const v = 2.42 + 2.514 * i
      rectangle(site, plane(side, v, d, 0), 0x465366, 0, 8.913, 2.406, 3.142, 0.049, 1, 0.473, -6)
      for (const dz of [-1.191, 0, 1.191])
        fine.box(charcoal, side + d * 0.057, 8.917, v + dz, 0.107, 3.143, 0.077)
    }
  }
  site.box(0x785f4b, 12.56, 11.828, 7.3, 25.316, 0.119, 14.82)
  site.box(0x89847e, 12.56, 11.91, 7.3, 24.28, 0.141, 13.69, 0.84)
  for (const x of [2, 23.3]) site.box(cream, x, 12.155, 10.5, 1.52, 1.14, 5.4)
  site.box(cream, 14.07, 12.667, 10.37, 7.91, 2.393, 7.21, 1, 0, 2.096)
  site.box(0x797775, 14.07, 13.917, 10.37, 8.15, 0.153, 7.44)
  for (let i = 0; i < 11; i++) fine.box(0x373333, 14, 12.57 + i * 0.092, 6.741, 6.855, 0.073, 0.128)
  for (let i = 0; i < 5; i++) {
    const x = 2.35 + 1.369 * i
    fine.box(0x573e31, x, 2.894, -1.32, 0.117, 1.128, 0.117)
    fine.box(0xe2ae7d, x, 3.386, -1.32, 0.124, 0.039, 0.124, 1, 0.35)
  }
  site.box(concrete, 5.04, 2.309, 0.173, 3.992, 0.128, 1.366, 1, 0, 3)
  for (const x of [4.961, 11.15, 19.24]) landscape.pool(...plazaPoint(x, -0.5), 1.11)
}
function terrace(site, fine, landscape) {
  const rng = seedRandom(10604)
  site.box(ashlar, -12.729, 3.922, 6.118, 25.395, 6.081, 11.96, 1, 0, 2.25)
  site.box(concrete, -12.73, 6.98, 5.483, 25.617, 0.195, 12.619, 0.97, 0.01, 3)
  site.box(0x566831, -16.87, 7.118, 5.523, 12.8, 0.089, 8.12)
  function course(l, r, b, t, depth = 0.84) {
    site.box(ashlar, (l + r) / 2, (b + t) / 2, -0.568, r - l, t - b, depth, 0.928, 0, 2.261)
  }
  course(-25.48, 0.013, 0.81, 3.84)
  for (let i = 0; i < 6; i++) {
    const l = -25.49 + 4.19 * i
    course(l, l + 1.42, 3.82, 6.935)
    const x = l + 2.807
    site.box(0x625749, x, 5.017, 0.019, 2.78, 2.391, 0.33, 0.68, 0.017, 2.287)
    course(l + 1.42, l + 4.19, 6.115, 6.935)
    fine.box(0xc7b9a2, x, 3.854, -0.589, 2.817, 0.109, 0.889)
    for (let j = 0; j < 10; j++) {
      const r = rng()
      const w = 0.39 + 0.425 * r
      fine.box(
        r > 0.45 ? 0xb5a88e : 0x91826d,
        l + (0.5 + r) * 0.656,
        4 + j * 0.27,
        -0.998,
        w,
        0.243,
        0.044 + r * 0.14,
        1,
        0,
        2.26,
      )
    }
  }
  course(-0.37, 0, 3.82, 6.935)
  const rail = (x, v, u, z) => {
    const n = Math.ceil(Math.hypot(x - u, v - z) / 1.486)
    for (const h of [7.207, 8.063, 8.18]) fine.beam(silver, [x, h, v], [u, h, z], 0.052)
    for (let i = 0; i <= n; i++) {
      const a = i / n
      fine.box(silver, x + (u - x) * a, 7.615, v + (z - v) * a, 0.062, 1.128, 0.061)
    }
  }
  rail(-25.28, -0.69, 0, -0.69)
  rail(-25.28, -0.69, -25.28, 11.63)
  for (let i = 0; i < 3; i++) {
    const v = 1.78 + i * 3.844
    shade(site, fine, -4.634, 7.083, v, 1.715, 0x20a9bf)
    for (const x of [-7.58, -4.64, -1.642]) looseFurniture(site, fine, x, v, 7.093, 0.41 + i * 1.2 + x)
    const u = -3.21 - i * 3.75
    looseFurniture(site, fine, u, -2.64, 2.371, 0.21 - i * 0.79)
    landscape.shade(...plazaPoint(u, -2.64), 1.49, 0.38)
  }
}
function terraces(site, fine, landscape) {
  const stairs = (a, b, y, h, n) => {
    const d = (b - a) / n,
      rise = (h - y) / n
    for (let i = 0; i < n; i++) {
      const t = y + rise * (i + 1)
      site.box(concrete, -35, t - 0.47, a + d * (i + 0.5), 6.71, 0.942, d + 0.008, 1, 0, 3)
      fine.box(0xc9c7ba, -35, t + 0.002, a + d * i + 0.038, 6.731, 0.039, 0.088)
    }
    for (const x of [-38.114, -35, -31.889]) {
      const line = [
        [x, y + 1, a - 0.265],
        [x, y + 1, a],
        [x, h + 0.986, b],
        [x, h + 0.986, b + 0.27],
      ]
      for (let i = 1; i < 4; i++) fine.beam(silver, line[i - 1], line[i], 0.052)
      for (let j = 0; j <= 3; j++)
        fine.box(silver, x, y + 0.359 + ((h - y) * j) / 3, a + ((b - a) * j) / 3, 0.051, 1.265, 0.051)
    }
  }
  stairs(-1.8, 1.4, 2.342, 3.776, 9)
  stairs(3.9, 7.35, 3.776, 5.508, 10)
  stairs(8.35, 11.6, 5.508, 7.285, 10)
  for (const [a, b, y] of [
    [1.4, 3.901, 3.776],
    [7.343, 8.353, 5.508],
    [11.598, 12.97, 7.285],
  ])
    site.box(concrete, -35, y - 0.275, (a + b) / 2, 6.738, 0.552, b - a, 1, 0, 3)
  for (let i = 0; i < 6; i++) {
    const v = 3.85 + i * 1.613
    const y = 4.72 + i * 0.565
    const width = 21 + (i % 2 ? 0 : 3.97)
    const x = -38.448 - width * 0.5
    site.box(concrete, x, y - 1.31, v, width, 2.58, 1.691, 0.984, 0, 3)
    for (let j = 0; j < 8; j++)
      fine.box(j % 2 ? wood : 0xac7951, x, y + 0.015, v - 0.75 + 0.103 * j, width - 0.081, 0.102, 0.093)
    for (let j = 1; j <= 4; j++)
      fine.box(0x61544a, x - width * 0.5 + (j * width) / 5, y - 0.032, v - 0.37, 0.025, 0.119, 1.014)
  }
  for (const [u, a, b, w] of [
    [-29.075, -16.7, -11.46, 1.817],
    [4.642, -15.2, -10.61, 1.055],
  ]) {
    const span = Array.from({ length: 11 }, (_, i) => {
      const v = a + ((b - a) * i) / 10
      const end = (x) => {
        const point = plazaPoint(x, v)
        const y = Math.max(ground(...point), parkFloor(...point)) + 0.122
        return [
          [x, y, v],
          [x, y - 0.382, v],
        ]
      }
      return [...end(u - w), ...end(u + w).reverse()]
    })
    site.loft(concrete, span, 1, 0, 3)
  }
  const random = seedRandom(56)
  for (let i = 0; i < 19; i++)
    landscape.garden(...plazaPoint(-65.55 + random() * 2.46, 2 + random() * 9), 0.939, 0.836)
  for (const [u, v, h] of [
    [-15.51, -9.315, 19.21],
    [-3.422, -8.9, 7.5],
    [17.68, -5.505, 6.11],
    [-23.31, -9.35, 5.82],
    [-44.32, -8.31, 7.532],
    [-70.674, -7.82, 9.54],
    [-54.17, -9.231, 6.94],
    [32.34, 6.2, 7.316],
  ]) {
    const [x, z] = plazaPoint(u, v)
    landscape.tree(x, height(u, v) - 0.157, z, h, 1, false)
    landscape.shade(x, z, h * 0.36, 0.46)
  }
  for (const u of [-56, -48, -39, -23, -12, -8, 1]) {
    const v = u < -29 ? -9.21 : -9.32
    const [x, z] = plazaPoint(u, v)
    landscape.tree(x, height(u, v) - 0.07, z, 0.94, 2.27, true)
  }
  for (const u of [-46, -21, 1.84]) {
    const v = -10.934,
      y = height(u, v)
    site.box(0x45403d, u, y + 2.31, v, 0.112, 4.67, 0.112)
    site.box(0x353337, u, y + 4.73, v, 0.824, 0.13, 0.51)
    fine.box(amber, u, y + 4.668, v, 0.748, 0.056, 0.438, 1, 3.51)
    landscape.pool(...plazaPoint(u, v), 1.22)
  }
}
function waterWorks({ make, landscape }) {
  const site = make.sections()
  const fine = make.sections({ range: 267 })
  pavilion(site, fine, landscape)
  terrace(site, fine, landscape)
  terraces(site, fine, landscape)
}

export const site = definePlace({
  plantingOrder: 11,
  id: 'water-works', origin: millFrame.slice(0, 2), heading: Math.atan2(millFrame[2], millFrame[3]), floor: 2.34,
}, { skin: waterWorks })

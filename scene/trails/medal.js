import { seedRandom } from '../model.js'
import { ground } from '../geography/ground.js'
import { drum } from '../library/profiles.js'
import { trim } from './craft.js'
import { markStrip } from '../geography/lines.js'

const seats = [
  [1344.9, -196.3, -0.503],
  [1328.5, -191.9, -0.475],
  [1313.7, -176.5, -0.445],
  [1300.2, -162.8, -0.463],
  [1280.9, -161.2, -0.475],
  [1264.1, -157.6, -0.512],
  [1249.5, -141.7, -0.485],
  [1228.8, -145.9, -0.511],
  [1214.3, -133.3, -0.489],
  [1202.2, -119.2, -0.499],
  [1183.6, -112.9, -0.463],
  [1258.2, -287.7, 2.676],
  [1267.8, -304.2, 2.725],
  [1237.6, -282.8, 2.695],
  [1211.1, -259, 2.676],
  [1189.9, -253.1, 2.698],
  [1156.3, -206.1, 2.724],
  [1143.8, -186.3, 2.694],
  [1175.3, -247.5, 2.721],
  [1161.5, -230.8, 2.694],
]
export function litSeat(x, z) {
  return x > 1140 && x < 1350 && seats.some(([u, v]) => u === x && v === z)
}

const metal = 0x423c38,
  terra = 0x894029
function bench(site, field, x, z, angle, length = 3.73, lift) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const y = lift ?? ground(x, z) + 0.067
  const p = (u, h, v) => [x + u * c - v * s, y + h, z + u * s + v * c]
  function slat(tint, h, v, w, d, light = 1, glow = 0) {
    site.beam(tint, p(-length / 2, h, v), p(length / 2, h, v), d, w, light, glow)
  }
  const wide = lift === undefined ? 1.65 : 0.87
  const pad = (u, v) => p(u * (length + 0.66), 0.002, v * wide)
  const corners = [pad(-0.5, -1), pad(-0.5, 1), pad(0.5, 1), pad(0.5, -1)]
  const depth = 0.19 + Math.max(0.13, ...corners.map(([x, h, z]) => h - ground(x, z)))
  site.beam(
    0x887e70,
    p(-length / 2 - 0.33, -depth / 2, 0),
    p(length / 2 + 0.33, -depth / 2, 0),
    2 * wide,
    depth,
  )
  site.panel(0x978a73, corners, 0.88, 0.017, -13)
  slat(0x37343a, 0.235, 0, 0.385, 0.629)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      slat(0x875135, 0.105 + i * 0.097, d * 0.373, 0.065, 0.123)
      slat(0x2f5bff, 0.15 + i * 0.097, d * 0.372, 0.024, 0.117, 0.042, 1.57)
    }
  }
  for (let i = 0; i < 9; i++) slat(i % 3 ? 0x985e37 : 0x764730, 0.457, (i - 4) * 0.089, 0.071, 0.077)
  field.dab(x, z, 2.64, 0.67)
  const a = p(-length * 0.5, 0, 0),
    b = p(length * 0.5, 0, 0)
  markStrip({ x: a[0], z: a[2] }, { x: b[0], z: b[2] }, 0.89)
}
function art(site, fine, field) {
  const seat = (x, z, r) => {
    field.dab(x, z, r * 1.82, 0.78)
    markStrip({ x: x - 0.22, z }, { x: x + 0.22, z }, r)
    return ground(x, z) - 0.071
  }
  let x = 1145.9,
    z = -159.4,
    y = seat(x, z, 4.76)
  for (let i = 0; i < 6; i++) {
    const angle = 0.124 * i - 1.56
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    const u = x + (i - 2.5) * 2.04,
      v = z - i * 0.224
    const h = 4.1 - 0.123 * (i - 1) ** 2
    const w = 4.23 - 0.372 * i
    const end = (a, k) => {
      const p = (c, b) => [
        u + cos * c - sin * b + a * (0.96 - i * 0.11),
        y + k,
        v + sin * c + cos * b + a * 0.13,
      ]
      return [p(-w / 2, -0.059), p(w / 2, -0.059), p(w / 2, 0.059), p(-w / 2, 0.059)]
    }
    site.loft(i % 2 ? 0x673928 : 0x623527, [end(-1.78, -0.68), end(1.8, h)], 1.1)
    if (i < 5) {
      const next = [u + 2.04 + 1.8 * (0.96 - 0.11 * (i + 1)), y + 4.1 - 0.123 * i * i, v - 0.224 + 0.234]
      const a = end(1.8, h)
      const b = a.map(([m, n, p], j) => [
        next[0] + (m - u - 1.8 * (0.96 - i * 0.11)) * 0.91,
        next[1] - (j < 2 ? 0.094 : 0),
        next[2] + (p - v - 0.234) * 0.9,
      ])
      const first = a.map(([m, n, p], j) => [m, n - (j < 2 ? 0.094 : 0), p])
      site.loft(terra, [first, b], 0.79)
    }
  }
  x = 1196.5
  z = -136.8
  y = seat(x, z, 6.98)
  const joint = [x, y + 6.81, z]
  const red = 0xda3216
  for (const [dx, dz] of [
    [-3.68, 6.91],
    [8.09, -1.33],
    [-5.51, -5.26],
  ]) {
    const a = [x + dx, y - 0.17, z + dz]
    const b = dx < -4 ? [x - dx * 0.71, y + 11.56, z - dz * 0.71] : joint
    site.beam(red, a, b, 0.32, 0.54, 1.37, 0.056)
    for (const sign of [-1, 1]) {
      const p = ([a, h, b]) => [a + 0.21 * sign, h, b - 0.128 * sign]
      fine.beam(0xb53117, p(a), p(b), 0.085, 0.49)
    }
  }
  for (let k = 0; k < 3; k++) {
    const t = k * 2.08
    function point(i) {
      const a = (i * Math.PI) / 8
      return [x + Math.cos(t) * Math.cos(a), joint[1] + Math.sin(a), z + Math.sin(t) * Math.cos(a)]
    }
    for (let i = 0; i < 16; i++) site.beam(red, point(i), point(i + 1), 0.126, 0.104, 1.13)
  }
  x = 1285.4
  z = -168.3
  y = seat(x, z, 4.21)
  const pale = 0xc5b9a0
  drum(site, x, z, 3.57, y - 1.18, y + 0.18, 0xb0a68b, 1, 24)
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * i) / 3
    const u = x + Math.cos(a) * 2.73,
      v = z + Math.sin(a) * 2.73
    for (let j = 0; j < 6; j++)
      drum(
        site,
        u,
        v,
        0.519 - j * 0.044,
        y + j * 0.564 + 0.16,
        y + (j + 1) * 0.564 + 0.147,
        pale,
        j % 2 ? 0.81 : 0.95,
        8,
      )
    site.box(pale, u, y + 3.68, v, 0.74, 0.471, 0.74)
  }
  function canopy(i, j) {
    const b = (i * Math.PI) / 16 + 0.22 * (j % 2)
    const r = Math.cos(j * 0.134) * 3.71
    return [x + r * Math.cos(b), y + 4 + Math.sin(j * 0.134) * 2.76, z + r * Math.sin(b)]
  }
  for (let i = 0; i < 32; i++) {
    site.beam(metal, canopy(i, 0), canopy(i + 1, 0), 0.181, 0.173)
    for (let j = 0; j < 11; j++) {
      const p = canopy(i, j)
      if (i % 2 === 0) site.beam(metal, p, canopy(i, j + 1), 0.042)
      fine.beam(metal, p, canopy(i + (j % 2 ? 1 : -1), j + 1), 0.034)
      fine.beam(metal, p, canopy(i + 1, j), 0.029)
    }
  }
  x = 1274.8
  z = -294.2
  y = seat(x, z, 2.92)
  site.loft(
    0xc7a36c,
    [
      [
        [x - 1.92, y - 1, z - 1.4],
        [x + 1.9, y - 1, z - 1.39],
        [x + 1.81, y - 1, z + 1.22],
        [x - 1.91, y - 1, z + 1.16],
      ],
      [
        [x - 1.53, y + 1.29, z - 1.15],
        [x + 1.43, y + 1.43, z - 0.95],
        [x + 1.62, y + 1.29, z + 1.08],
        [x - 1.81, y + 1.44, z + 0.91],
      ],
    ],
    1,
    0,
    3,
  )
  const body = (dx, dz, lift, h, w, tilt, flute) => {
    for (let i = 0; i < 12; i++) {
      const ring = (k, t) => {
        const r = w * (flute ? 0.63 + 0.46 * (1 - 4 * t * (1 - t)) : 0.19 + 0.845 * Math.sin(Math.PI * t))
        const a = (k * Math.PI) / 6
        const p = (side) => [
          x + dx + tilt * t + side * r * Math.cos(a),
          y + lift + t * h,
          z + dz + side * r * Math.sin(a),
        ]
        const next = ((k + 1) * Math.PI) / 6
        const q = (side) => [
          x + dx + tilt * t + side * r * Math.cos(next),
          y + lift + t * h,
          z + dz + side * r * Math.sin(next),
        ]
        return [p(1), q(1), q(0.87), p(0.87)]
      }
      site.loft(
        0x744438,
        Array.from({ length: 6 }, (_, j) => ring(i, j / 5)),
        1.13,
      )
    }
  }
  body(-0.91, 0.28, 1.34, 1.89, 0.74, 0.47, true)
  body(1.2, -0.41, 1.33, 1.65, 0.69, -0.66, true)
  body(-0.55, -0.59, 1.27, 0.83, 0.71, 0.59, false)
  body(0.18, 0.52, 1.23, 0.91, 0.69, 0.56, false)
}

export function goldMedal(works, field) {
  const site = works.site('Gold Medal Park · sculpture lawn', 0, 0)
  const fine = works.site('Gold Medal Park · seats and dome', 0, 0)
  for (const p of seats) bench(fine, field, ...p)
  const y = 14.328
  for (const [x, z, u, v] of [
    [1210.5, -193.2, 1214.1, -205.1],
    [1214.1, -205.1, 1204.2, -208.2],
  ]) {
    const length = Math.hypot(u - x, v - z)
    bench(fine, field, (x + u) / 2, (z + v) / 2, Math.atan2(v - z, u - x), length - 0.55, y)
  }
  const random = seedRandom(3008)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const x = 1206.32 + i * 1.72 - j * 0.43,
        z = -201.04 + j * 1.72 + i * 0.43
      field.gardens.push([x, z, 3.28 + random() * 1.07, 1.23])
      field.dab(x, z, 1.84, 0.37)
    }
  art(site, fine, field)
  site.finish()
  trim(fine, 276)
}

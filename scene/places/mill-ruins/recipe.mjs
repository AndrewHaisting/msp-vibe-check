import { definePlace } from '../define.mjs'
import { cx, cz, along, across, millPoint } from '../../geography/raceway.js'
import { terrainHeight } from '../../geography/heights.mjs'
import { seedRandom } from '../../library/random.js'

const sides = [-1, 1]
const limestone = 0xbbac8d,
  buff = 0xd1c094,
  rubble = 0x84755f,
  umber = 0x534035,
  iron = 0x423b33,
  silver = 0x8a9995
const p = (s, d, h) => [s, h, -d]
const floor = (s, d) => terrainHeight(...millPoint(s, d))

function raceWalls(site, fine, random, landscape) {
  const pick = () => [0xbaa783, 0xc7baa2, 0x958571, 0xab9d89, 0xd4c8b1, 0x988470][Math.floor(random() * 6)]
  function slab(a, b, d, thick, lo, hi, color = limestone, course = 0.34, light = 0.92) {
    site.box(color, (a + b) * 0.5, (lo + hi) * 0.5, -d, b - a, hi - lo, thick, light, 0, course)
  }
  function wall(a, d, b, e, top, thick = 0.84, bottom = -16.9, color = limestone) {
    const y = (top + bottom) * 0.5
    site.beam(color, p(a, d, y), p(b, e, y), thick, top - bottom, 0.84, 0, 0.327)
    site.beam(buff, p(a, d, top), p(b, e, top), thick + 0.104, 0.173, 0.9, 0, 0.19)
    const n = Math.ceil(Math.hypot(a - b, d - e) / 1.27)
    for (let j = 0; j < n; j++) {
      const t = j / n
      landscape.shade(...millPoint(a + (b - a) * t, d + (e - d) * t), 2, 0.53)
    }
  }
  function pill(s, d, top, w, deep, lo = -16.6) {
    slab(s - w * 0.5, s + w * 0.5, d, deep, lo, top, limestone, 0.31, 0.77)
    slab(s - w * 0.54, s + w * 0.54, d, deep + 0.17, top, top + 0.14, buff, 0.15, 1.1)
  }
  function broken(a, b, d, low, height, variation, thick = 0.823) {
    const count = Math.ceil((b - a) / 1.32)
    const w = (b - a) / count
    for (let i = 0; i < count; i++) {
      const x = a + w * i
      const h = Math.max(low + 0.34, height + variation * (random() + 0.74 * Math.sin(x * 0.414) - 0.88))
      slab(x, x + w + 0.012, d, thick, low, h, pick(), 0.301, 0.93)
      let u = x
      while (u < x + w - 0.05) {
        const len = Math.min(x + w - u, 0.29 + random() * 0.62)
        const rise = 0.131 + 0.318 * random()
        fine.box(
          pick(),
          u + len * 0.5,
          h + rise * 0.47,
          -d + 0.089 * random(),
          len,
          rise,
          thick * (0.72 + random() * 0.41),
        )
        u += len
      }
      for (let j = 0; j < 5; j++) {
        const size = 0.17 + 0.48 * random()
        const y = low + (h - low) * random()
        fine.box(
          pick(),
          x + random() * w,
          y,
          -d - thick * 0.48,
          size,
          0.12 + size * 0.19,
          0.116 + random() * 0.17,
          0.86,
        )
      }
    }
  }
  function arch(s, d, r, spring, top) {
    const inner = 0.38,
      outer = 0.61
    const base = -16.79
    slab(s - r - 0.61, s + r + 0.61, d - 1.04, 0.214, base, top, 0x1e211d, 0, 0.52)
    const section = (x, y) => [p(x, d + 0.27, y), p(x, d + 0.27, top), p(x, d - 0.93, top), p(x, d - 0.93, y)]
    let last
    for (let j = 0; j <= 21; j++) {
      const t = (Math.PI * j) / 21
      const u = Math.cos(t),
        v = Math.sin(t)
      const q = section(s + u * r, spring + v * r)
      if (last) site.loft(limestone, [last, q], 0.82, 0, 0.334)
      last = q
      if (j === 21) continue
      const ring = (a) => {
        const x = Math.cos(a),
          z = Math.sin(a)
        const size = j === 10 ? outer : inner
        const side = (k, depth) => p(s + x * (r + k), d + depth, spring + z * (r + k))
        return [side(-0.094, 0.41), side(size, 0.41), side(size, 0.24), side(-0.094, 0.24)]
      }
      site.loft(j === 10 ? buff : pick(), [ring(t + 0.005), ring(t + Math.PI / 21 - 0.005)], 1)
    }
    for (let dx = -r + 0.08; dx < r; dx += 0.129) {
      const h = spring + Math.sqrt(r * r - dx * dx)
      site.box(iron, s + dx, (h + base) * 0.5, -d + 0.62, 0.079, h - base, 0.093, 0.65)
    }
    for (const z of sides) {
      const x = s + z * (r + 0.14)
      pill(x, d - 0.05, spring, 0.34, 0.85)
    }
  }
  wall(-24.1, 58, -24.1, 40, -4.42, 1.49)
  for (const d of [41.5, 44.2, 47.8, 50.86, 54.2, 57.73]) pill(-23.17, d, -5.03, 0.81, 0.82)
  for (const h of [-5.67, -8.72, -11.94]) site.box(rubble, -23.7, h, -49.42, 1.72, 0.41, 16.89, 0.94, 0, 0.42)
  site.box(0x272a26, -22.71, -14.83, -52.44, 0.69, 3.41, 4.52, 0.87)
  for (let k = -11; k <= 11; k++) site.box(iron, -22.27, -14.77, -52.44 + k * 0.193, 0.138, 3.28, 0.096)
  site.box(buff, -22.52, -12.98, -52.44, 1.12, 0.63, 5.61, 0.89, 0, 0.311)
  for (const d of [50.06, 54.74]) site.box(limestone, -22.47, -14.83, -d, 1.08, 3.34, 0.58, 0.82, 0, 0.292)
  wall(-24.1, 40, -15.55, 40, -3.05, 1.31)
  wall(-15.55, 40, -15.55, 24.6, -2.02, 1.38)
  wall(-15.55, 24.6, 5.55, 24.6, 0.165, 1.66)
  wall(-15.55, 24.6, -15.55, 4, -0.128, 1.1)
  wall(-15.55, 4, 5.44, 4, -0.108, 1.1, -5)
  wall(5.44, 4, 5.46, 24.6, -0.095, 1.38)
  broken(-14.1, 5.45, 4.16, -0.29, 0.46, 0.46)
  broken(-13.5, 5.65, 24.63, 0.13, 0.96, 0.63)
  broken(-15.2, -3.2, 30.8, -14.82, -4.68, 2.65, 1.53)
  wall(-3.87, 30.9, -3.87, 36.1, -5.13, 1.53)
  wall(-1.1, 24.5, -1.1, 35.97, -5.93, 1.42)
  wall(5.5, 24.6, 7.9, 30.1, -4.76, 1.36)
  broken(5.87, 19.43, 30.1, -14.11, -6.18, 2.86, 1.03)
  wall(19.4, 30.16, 19.4, 35.7, -7.83, 1.1)
  for (const [a, b, h] of [
    [-15.6, -11.52, -10.97],
    [-6.5, -3, -10.97],
    [-3, 2.36, -7.1],
    [2.36, 7.98, -10.03],
  ]) {
    slab(a, b, 36.7, 1.35, -16.93, h, limestone, 0.342, 0.8)
    broken(a, b, 36.7, h - 0.1, h + 0.61, 0.84, 1.39)
  }
  arch(-9.01, 37.02, 2.51, -15.17, -10.97)
  slab(-12.26, -5.78, 36.7, 1.39, -11.19, -10.61, buff)
  slab(-11.8, -6.25, 36.74, 1.28, -10.64, -8.71, 0x988065)
  for (const side of sides) pill(-9 + side * 3.13, 36.9, -8.67, 0.86, 1.01)
  for (let i = 0; i < 3; i++) {
    const x = 1.7 + i * 1.45
    slab(x, x + 1.06, 30.78, 0.54, -7.42, -5.38, 0x252421, 0.31, 0.45)
    slab(x - 0.17, x + 1.23, 30.78, 0.82, -5.38, -5.03, buff)
    pill(x - 0.13, 30.78, -5.39, 0.36, 0.78, -8.2)
  }
  broken(7.95, 19.36, 35.6, -14.15, -8.79, 1.94, 0.823)
  broken(19.36, 29.5, 35.6, -14.35, -10.43, 1.51, 0.836)
  broken(29.5, 41.8, 35.6, -14.31, -11.98, 0.78, 1.15)
  broken(41.8, 46.4, 35.6, -16.23, -10.9, 1.72)
  broken(50.7, 68.25, 35.89, -14.13, -11.36, 1.17)
  for (let i = 0; i <= 19; i++) site.box(iron, 46.39 + i * 0.227, -14.57, -35.89, 0.111, 4.72, 0.13)
  slab(45.55, 51.6, 35.96, 1.31, -12.24, -11.15, rubble)
  slab(46.3, 50.73, 35.6, 0.25, -16.36, -12.24, 0x161e16)
  for (const x of [46, 51.11]) wall(x, 35.92, x, 47.7, -13.36, 0.55)
  wall(-21, 53.3, -18.64, 55.3, -13.75, 0.99)
  wall(-18.64, 55.3, -14.2, 58, -13.71, 0.89)
  wall(-14.2, 58, -7.5, 59.56, -13.71)
  wall(-7.5, 59.56, 7.9, 62.84, -13.51)
  wall(7.9, 62.84, 34, 64.58, -13.34)
  wall(34, 64.58, 90, 70.3, -13.51, 0.72)
  wall(6.81, 42.65, 17, 53.17, -13.02, 0.68)
  wall(17, 53.17, 28.4, 52.42, -13.19, 0.68)
  wall(28.4, 52.42, 45.95, 52.87, -13.43, 0.72)
  wall(45.95, 52.87, 45.95, 47.69, -13.44, 0.54)
  wall(51.13, 47.69, 51.2, 52.83, -13.5, 0.54)
  wall(51.2, 52.83, 74.6, 54.43, -13.5, 0.61)
  wall(-14.2, 46.39, -3.56, 46.7, -13.44)
  wall(-3.56, 46.7, 1.9, 51.18, -13.42)
  wall(1.9, 51.18, -6.1, 51.31, -13.47)
  wall(-6.1, 51.31, -14.19, 46.4, -13.45)
  for (const [x, d, h] of [
    [-10.8, 48, -12.03],
    [-4.2, 49.23, -12.48],
    [16.8, 50.33, -12.29],
    [31, 51, -12.45],
    [8.3, 43.18, -12.48],
  ])
    pill(x, d, h, 1.25, 1.4)
  for (const x of [21.48, 30.94]) {
    pill(x, 47.6, -12.12, 1.51, 1.62)
    for (const side of sides) {
      const d = 47.6 + 0.22 * side
      site.beam(iron, p(x, d, -12.13), p(x, d, -7.87), 0.22, 0.16)
      site.beam(umber, p(x, d, -11.59), p(x, d + side * 2.63, -13.26), 0.18, 0.16)
    }
    for (let j = 0; j < 11; j++)
      fine.beam(iron, p(x, 47.39, -12.1 + j * 0.369), p(x, 47.81, -11.77 + j * 0.369), 0.067)
    site.box(iron, x, -7.92, -47.6, 0.34, 0.18, 0.69)
  }
  for (const side of sides)
    site.beam(iron, p(21.48, 47.5 + side * 0.18, -7.92), p(30.94, 47.5 + side * 0.18, -7.92), 0.087, 0.086)
  for (const s of [21.48, 30.94]) site.beam(iron, p(s, 47.6, -8.21), p(52.42 - s, 47.6, -12.17), 0.06, 0.067)
  for (let j = 0; j < 12; j++) {
    const s = -15.02 + 1.7 * j
    const h = -1.47 - 0.47 * random()
    site.box(rubble, s, h, -25.44, 0.711, 0.88, 0.27, 0.82, 0, 0.309)
    site.box(iron, s, h - 0.39, -25.63, 0.186, 0.164, 0.16, 0.66)
    if (j === 0 || j === 6 || j === 11) pill(s, 25.2, -0.42, 0.92, 1.22, -8.36)
  }
  for (let i = 0; i < 490; i++) {
    const s = 7 + random() * 59,
      d = 42.71 + random() * 9
    const y = floor(s, d)
    if (y < -14.3) continue
    const r = 0.14 + 0.35 * random()
    fine.beam(pick(), p(s, d, y - 0.15), p(s + r, d + random() * 0.22, y + r * 0.43), r * 0.73, r, 0.76)
  }
  for (let i = 0; i < 300; i++) {
    const s = 7 + random() * 51,
      d = 36.6 + random() * 1.5
    if ((s > 45 && s < 52) || (d > 37.4 && s < 19)) continue
    const y = floor(s, d),
      r = 0.1 + 0.39 * random()
    fine.beam(pick(), p(s, d, y - 0.05), p(s + r, d + random() * 0.29, y + r * 0.49), r * 0.84, r, 0.84)
  }
}

function lowerWalk(site, fine, landscape) {
  const wood = 0x9c876c
  function deck(s, d, x, z, half, h, y, sidesToRail = sides) {
    const len = Math.hypot(x - s, z - d),
      a = (x - s) / len,
      b = (z - d) / len
    const at = (t, u, k) => p(s + a * t - b * u, d + b * t + a * u, h + ((y - h) * t) / len + k)
    site.beam(wood, at(-0.11, 0, -0.16), at(len + 0.12, 0, -0.16), half * 2, 0.25, 0.88)
    const count = Math.ceil(len / 2.23)
    for (let i = 0; i < count; i++) {
      const t = (len * i) / count
      const point = at(t, 0, 0)
      if (i % 2 === 0)
        for (const dir of sides) {
          const u = dir * half * 0.74
          site.beam(iron, at(t, u, -0.21), at(t, u, -4.23), 0.192)
          site.beam(iron, at(t, u, -2.43), at(t, -u, -0.27), 0.101)
        }
      site.beam(umber, at(t, -half, -0.26), at(t, half, -0.26), 0.14, 0.21)
      landscape.shade(...millPoint(point[0], -point[2]), 2.1, 0.85)
    }
    const boards = Math.ceil((len + 0.2) / 0.196)
    for (let j = 0; j < boards; j++) {
      const t = -0.09 + ((j + 0.5) * (len + 0.2)) / boards
      fine.beam(
        0xbda586,
        at(t, -half, -0.019),
        at(t, half, -0.019),
        (len + 0.2) / boards - 0.009,
        0.054,
        0.78 + 0.13 * Math.sin(j * 3.68),
      )
    }
    for (const dir of sidesToRail) {
      const u = dir * (half - 0.069)
      for (const k of [0.07, 0.23, 1.03, 1.166])
        site.beam(silver, at(0, u, k), at(len, u, k), k > 1.1 ? 0.117 : 0.076, 0.066)
      for (let j = 0; j <= count; j++) {
        const t = (len * j) / count
        site.beam(silver, at(t, u, -0.18), at(t, u, 1.18), 0.089)
        fine.beam(iron, at(t - 0.085, u, -0.061), at(t + 0.085, u, -0.061), 0.19, 0.17)
      }
      for (let j = 1; j < 7; j++)
        fine.beam(silver, at(0, u, 0.23 + j * 0.116), at(len, u, 0.23 + j * 0.116), 0.012)
      for (let t = 0.18; t < len; t += 0.174) fine.beam(silver, at(t, u, 0.22), at(t, u, 1.03), 0.014)
    }
    const r = millPoint(s, d),
      q = millPoint(x, z)
    landscape.clear({ x: r[0], z: r[1] }, { x: q[0], z: q[1] }, half + 0.27)
  }
  const high = -12.94
  const slab = (s, w, h) => [p(s, 39 - w, h), p(s, 39 + w, h), p(s, 39 + w, h - 0.57), p(s, 39 - w, h - 0.57)]
  site.loft(0xb6a38b, [slab(57.81, 1.33, -12.955), slab(63.7, 1.02, -13.42)], 0.83)

  deck(5.34, 41.21, 8.75, 38.18, 1.45, high, high)
  deck(8.01, 38.18, 18.65, 38.18, 1.44, high, high, [-1])
  deck(17.97, 38.1, 17.97, 41.55, 1.48, high, high, [])
  deck(16.58, 41.39, 40.48, 41.39, 1.28, high, high, [1])
  deck(40.48, 41.39, 43.77, 41.39, 1.28, high, high, [-1])
  deck(43.77, 41.39, 51, 41.39, 1.28, high, high, [1])
  deck(49.6, 41.39, 49.6, 39.01, 1.41, high, high, [])
  deck(48.4, 39.01, 57.9, 39.01, 1.36, high, -12.98, [-1])
  deck(42.03, 42.52, 35.61, 65.81, 1.59, high, -12.55)
  deck(33.71, 66.63, 37.58, 67.24, 1.52, -12.55, -12.55, [1])
  deck(37.58, 67.24, 89.91, 75.61, 1.52, -12.55, -12.51)
  for (const [s, d, x, z, h] of [
    [4.1, 40.14, 6.28, 42.18, high],
    [10, 39.55, 16.53, 39.55, high],
    [16.53, 39.55, 16.53, 42.67, high],
    [19.38, 36.74, 19.38, 40.12, high],
    [19.38, 40.12, 48.21, 40.12, high],
    [51, 40.26, 57.9, 40.26, high],
    [89.65, 77.09, 90.13, 74.14, -12.51],
    [33.54, 68.12, 34.1, 65.11, -12.55],
    [48.19, 40.11, 48.19, 37.74, high],
    [51.03, 40.23, 51.03, 42.62, high],
  ]) {
    for (const k of [0.24, 1.154]) site.beam(silver, p(s, d, h + k), p(x, z, h + k), 0.089)
    const n = Math.ceil(Math.hypot(s - x, d - z) / 1.96)
    for (let i = 0; i <= n; i++) {
      const a = s + ((x - s) * i) / n,
        b = d + ((z - d) * i) / n
      site.beam(silver, p(a, b, h - 0.15), p(a, b, h + 1.19), 0.081)
    }
  }
}

function upperWalk(site, fine, landscape) {
  for (const side of sides) {
    const d = side > 0 ? 2.36 : -2.39
    for (const [a, b] of [
      [-17, -1.91],
      [2.18, 123.7],
      [127.96, 170.68],
    ]) {
      const count = Math.ceil((b - a) / 3.9)
      for (let j = 0; j < count; j++) {
        const u = a + ((b - a) * j) / count,
          v = a + ((b - a) * (j + 1)) / count
        const c = d - 0.28 * Math.max(0, Math.min(u / 121, (171 - u) / 45))
        const y = floor(u, c),
          k = floor(v, c)
        site.beam(0x705037, p(u, c, y + 0.16), p(v - 0.021, c, k + 0.16), 0.218, 0.217)
        for (let t of [u + 0.32, (u + v) * 0.5, v - 0.38]) {
          const h = floor(t, c)
          fine.box(0x514338, t, h + 0.073, -c, 0.267, 0.224, 0.245)
          fine.box(0x847e72, t, h + 0.274, -c, 0.092, 0.033, 0.091)
          landscape.shade(...millPoint(t, c), 0.91, 0.37)
        }
      }
    }
  }
  for (const s of [-11.75, 19.5, 50.5, 81.81, 113.17, 143.82, 166.57]) {
    const d = -2.546 - 0.282 * Math.max(0, Math.min(s / 121, (171 - s) / 45))
    const y = floor(s, d)
    const green = 0x27453f
    for (const [lo, hi, w] of [
      [-0.18, 0.19, 0.366],
      [0.19, 0.93, 0.221],
      [0.93, 4.21, 0.111],
      [4.16, 4.31, 0.39],
      [4.76, 4.91, 0.476],
      [4.91, 5.01, 0.29],
      [5.01, 5.18, 0.094],
    ])
      site.box(green, s, y + (lo + hi) * 0.5, -d, w, hi - lo, w)
    site.box(0xffe5ad, s, y + 4.539, -d, 0.291, 0.492, 0.291, 1, 6.9)
    for (const u of sides)
      for (const v of sides) fine.box(iron, s + u * 0.15, y + 4.53, -d + v * 0.15, 0.033, 0.522, 0.033)
    landscape.pool(...millPoint(s, d), 1.2)
  }
  for (const [s, d, x, z] of [
    [-14.95, 4.53, -14.95, 23.9],
    [-14.95, 23.9, 4.85, 23.9],
    [4.85, 23.9, 4.85, 4.59],
  ]) {
    const sections = Math.ceil(Math.hypot(x - s, d - z) / 2.33)
    for (const k of [0.14, 0.91, 1.13]) site.beam(iron, p(s, d, k), p(x, z, k), 0.083)
    for (let j = 0; j <= sections; j++) {
      const a = s + ((x - s) * j) / sections,
        b = d + ((z - d) * j) / sections
      site.box(iron, a, 0.386, -b, 0.092, 1.5, 0.092)
    }
    for (let j = 0; j < sections * 15; j++) {
      const a = s + ((x - s) * j) / sections / 15,
        b = d + ((z - d) * j) / sections / 15
      fine.box(iron, a, 0.52, -b, 0.028, 0.79, 0.028)
    }
  }
}
function ruins({ make, landscape }) {
  const site = make.sections()
  const fine = make.sections({ range: 159 })
  const random = seedRandom(246)
  raceWalls(site, fine, random, landscape)
  lowerWalk(site, fine, landscape)
  upperWalk(site, fine, landscape)
  for (let j = 0; j < 28; j++) {
    const a = 5 + random() * 158,
      b = 13 + random() * 15
    for (let k = 0; k < 8; k++) {
      const x = a + random() * 6,
        d = b + random() * 4
      landscape.garden(...millPoint(x, d), 1.25 + random() * 2.15, 0.92 + random() * 1.68)
    }
  }
  for (const [s, d] of [
    [6.7, 29.9],
    [18.9, 29.7],
    [30.6, 33.6],
    [49.6, 33.7],
    [13.3, 45.7],
    [23.7, 45.56],
    [29.1, 49.8],
    [43.1, 51.17],
    [53.21, 48.8],
    [55.7, 50.72],
    [36.12, 69.3],
    [83.29, 68.47],
    [2, 65.67],
    [62.43, 70.5],
    [-12.79, 35.1],
    [-5.73, 48.74],
  ]) {
    for (let j = 0; j < 14; j++) {
      const x = s + random() * 3.42 - 1.71,
        y = d + random() * 2.36 - 1.18
      if (floor(x, y) > -14.7)
        landscape.garden(...millPoint(x, y), 0.86 + random() * 1.42, 0.9 + random() * 1.44)
    }
  }
  for (let i = 0; i < 80; i++) {
    const s = 6 + random() * 156,
      d = 11 + random() * 17
    landscape.garden(...millPoint(s, d), 0.48 + random() * 1.26, 0.57 + random() * 1.24)
  }
  for (let i = 0; i < 64; i++) {
    const s = -14.12 + random() * 18.1,
      d = (i % 2 === 0 ? 5.65 : 21.74) + random() * 1.43
    landscape.garden(...millPoint(s, d), 0.52 + random() * 0.81, 0.71 + random() * 1.41)
  }
}

export const site = definePlace({
  plantingOrder: 10,
  id: 'mill-ruins', origin: [cx, cz], heading: Math.atan2(across, along), floor: -0.39,
}, { skin: ruins })

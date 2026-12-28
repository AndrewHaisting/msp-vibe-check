import { definePlace } from '../define.mjs'
import { fender } from './fender.mjs'
import { nineAt, nineEast, nineWest, nineFrame, nineLevel as y } from '../../geography/nine.js'
import { greenway } from './greenway.mjs'
import { shaft, sections } from '../../library/webs.js'
import { orient } from '../../library/craft.js'
import { sides, signals } from '../../library/spans.js'

const iron = 0x4c3b31,
  cap = 0x795645,
  black = 0x312a25,
  paint = 0x54413c
const axes = [nineEast, -109.19, -81.68, -6.279, 69.098, 98.525, 126.58, nineWest]
function foot(site, i) {
  const t = axes[i]
  const { u } = nineAt(t)
  const tangent = Math.min(0, 74 - t) * 0.004572 + 0.00565
  const pier = orient(site, u, t, tangent, 1)
  if (i === 0 || i === axes.length - 1) {
    const side = i ? 1 : -1
    pier.box(0xb4aa99, 0, y - 6.27, side * 1.273, 9.74, 11.52, 3.28, 0.921, 0, 3)
    pier.box(0xc8baa7, 0, y - 0.37, side * 0.731, 9.94, 0.701, 1.49, 0.972, 0.034)
    for (const s of sides) {
      pier.box(0x978475, s * 4.57, y - 4.8, side * 4.92, 0.542, 9.698, 9.147, 1.082, 0, 3)
      pier.box(0xc4b7a5, s * 4.57, y + 0.165, side * 4.92, 0.626, 0.234, 9.182)
    }
    return
  }
  const deep = i >= 2 && i <= 4,
    top = deep ? y - 8.939 : y - 3.157
  const bottom = site.water - 1.17
  const w = i === 3 ? 13.71 : i === 5 ? 10.93 : 11.21
  pier.loft(
    i === 3 ? 0x9e8e7c : 0xa9a28f,
    [
      shaft(bottom, 0, 0, w + 0.614, deep ? 5.79 : 4.442),
      shaft(site.water + 2.41, 0, 0, w, deep ? 5.46 : 4.212),
      shaft(top, 0, 0, 9.752, deep ? 3.83 : 2.883),
    ],
    0.886,
    0.018,
    3.25,
  )
  const h = site.water + 2.41
  for (let j = 1; j < 9; j++) {
    const k = (1.91 * j) / (top - h)
    if (k >= 1) break
    const width = 9.752 + (w - 9.752) * k,
      depth = deep ? 3.83 + 1.63 * k : 2.883 + 1.329 * k
    pier.box(0x7e7566, 0, top - 1.91 * j, 0, width + 0.046, 0.048, depth + 0.045, 0.91)
  }
  pier.box(0xc7bcaa, 0, top - 0.265, 0, 10.047, 0.536, deep ? 4.04 : 3.103, 0.99, 0.039, 3)
  for (const b of deep ? [-3.53, 0, 3.53] : [-3.4, -0.82, 0.82, 3.4]) {
    pier.box(0x766959, b, top + 0.071, 0, 1.128, 0.142, 1.278)
    pier.box(black, b, top + 0.184, 0, 0.743, 0.126, 0.836)
    if (deep) pier.box(paint, b, top + 0.279, 0, 0.886, 0.19, 1.168)
  }
  if (i === 2 || i === 4) {
    for (const s of sides) {
      const a = s * 3.657
      pier.box(iron, a, y - 5.821, 0, 0.807, 5.54, 1.612, 1.016, 0, -1)
      pier.box(cap, a + s * 0.418, y - 5.821, 0, 0.115, 5.542, 1.638, 0.843, 0, -1)
      pier.beam(iron, [s * 3.54, y - 8.298, 0.37], [-s * 3.54, y - 4.075, 0.37], 0.237, 0.193, 1, 0, -1)
    }
    pier.box(iron, 0, y - 3.47, 0, 8.17, 0.992, 2.223, 0.929, 0, -1)
    pier.box(iron, 0, y - 7.373, 0, 7.066, 0.273, 0.317)
  }
}
function truss(site, fine, a, b) {
  const top = -1.122,
    low = -8.283
  const span = (b - a) / 12
  for (const u of [-3.461, 0, 3.461]) {
    const at = (j, h, d = 0, s = 0) => nineAt(a + span * j).point(u + d, h, s)
    for (const h of [top, low]) {
      site.beam(iron, at(0, h), at(12, h), 0.448, 0.615, 1, 0, -1)
      site.beam(cap, at(0, h - 0.319), at(12, h - 0.319), 0.624, 0.112, 1, 0, -1)
    }
    for (let j = 0; j <= 12; j++) {
      for (const h of [top, low])
        site.beam(paint, at(j, h, -0.32), at(j, h, 0.32), 0.973, 0.846, 0.883, 0, -1)
      if (!u || !j || j === 12) site.beam(iron, at(j, low), at(j, top), 0.36, 0.425, 0.858, 0, -1)
      else {
        for (const side of sides)
          site.beam(iron, at(j, low, 0, 0.181 * side), at(j, top, 0, 0.181 * side), 0.336, 0.086, 1, 0, -1)
        for (let l = 0; l < 21; l++) {
          const h = low + 0.282 + l * 0.315
          const d = l % 2 ? 0.171 : -0.171
          fine.beam(
            cap,
            at(j, h, 0.155 * Math.sign(u), d),
            at(j, h + 0.318, 0.155 * Math.sign(u), -d),
            0.049,
            0.065,
          )
        }
      }
      if (j === 12) continue
      if (!u || j <= 6) site.beam(iron, at(j, top), at(j + 1, low), 0.327, 0.39, 0.932, 0, -1)
      if (!u || j >= 5) site.beam(iron, at(j, low), at(j + 1, top), 0.304, 0.387, 0.947, 0, -1)
      if (!u) continue
      site.beam(black, at(j, low), at(j + 1, low, -2 * u), 0.193)
      site.beam(iron, at(j, low), at(j, top, -2 * u), 0.163)
      site.beam(iron, at(j, low + 0.146), at(j, low + 0.146, -u), 0.317, 0.431, 1, 0, -1)
      site.beam(cap, at(j, top + 0.216), at(j, top + 1), 0.29, 0.295)
      const d = j < 6 ? 1 : -1
      for (const r of sides)
        fine.beam(
          cap,
          at(j, d === 1 ? top : low, 0.188 * r),
          at(j + 1, d === 1 ? low : top, 0.188 * r),
          0.051,
          0.438,
          0.76,
          0,
          -1,
        )
    }
  }
}
function girders(site, fine, a, b) {
  const at = (t, u, h) => nineAt(t).point(u, h)
  const n = Math.ceil((b - a) / 2.63)
  for (const u of [-3.4, -0.82, 0.82, 3.4]) {
    for (const [h, w, d] of [
      [-2.85, 0.144, 2.264],
      [-2.941, 0.565, 0.144],
      [-0.762, 0.598, 0.167],
    ]) {
      site.loft(
        iron,
        sections(a, b, n, (t) => [
          at(t, u - w / 2, h),
          at(t, u + w / 2, h),
          at(t, u + w / 2, h + d),
          at(t, u - w / 2, h + d),
        ]),
        0.881,
      )
    }
    for (let i = 0; i < n; i++) {
      const t = a + ((b - a) * i) / n,
        v = a + ((b - a) * (i + 1)) / n
      const other = u > 0 ? 4.22 - u : -4.22 - u
      const x = u + 0.161 * Math.sign(u)
      site.beam(0x684c3b, at(t, x, -2.884), at(t, x, -0.762), 0.279, 0.141, 1, 0, -1)
      fine.beam(iron, at(t, u, -2.734), at(v, other, -2.734), 0.103, 0.104, 1, 0, -1)
      fine.beam(black, at(t, u, -1.17), at(t, other, -2.668), 0.067, 0.071)
    }
  }
}
function sleeve(site, a, b) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    r = 1 / Math.hypot(dx, dz)
  const radius = 0.293
  const ring = (p, j) => {
    const t = (Math.PI * j) / 5,
      x = radius * Math.cos(t)
    return [p[0] + dz * r * x, p[1] + radius * Math.sin(t), p[2] - dx * r * x]
  }
  for (let j = 0; j < 10; j++) {
    site.panel(0x969687, [ring(a, j), ring(a, j + 1), ring(b, j + 1), ring(b, j)], 1, 0.073)
  }
}
function pipes(site, fine) {
  const spans = [
    [-122, -7.26, 1.47],
    [-114.2, -7.38, 1.47],
    [-112.8, -7.413, 6.38],
    [-105.7, -7.55, 6.38],
    [-103.3, -7.6, 1.55],
    [-88.43, -7.6, 1.55],
    [-85.33, -7.6, 6.5],
    [-78.24, -7.46, 6.5],
    [-75.41, -4.061, 1.66],
    [62.41, -4.061, 1.66],
    [64.24, -4.28, 6.596],
    [73.19, -9.622, 6.596],
    [75.482, -9.646, 1.67],
    [92.54, -10.415, 1.667],
    [94.411, -10.448, -6.412],
    [102.6, -10.49, -6.412],
    [104.837, -10.49, 1.66],
    [120.128, -10.49, 1.66],
    [122.41, -10.49, 6.43],
    [129.57, -10.49, 6.43],
  ]
  for (let i = 1; i < spans.length; i++) {
    const [a, y0, x0] = spans[i - 1],
      [b, y1, x1] = spans[i]
    const n = Math.ceil(Math.hypot(b - a, x1 - x0) / 4.25)
    const p = (k, u, h) => {
      const [x, , z] = nineAt(a + (b - a) * k).point(x0 + (x1 - x0) * k + u - 1.66)
      return [x, y0 + (y1 - y0) * k + h, z]
    }
    for (let j = 0; j < n; j++) {
      const k = j / n,
        t = (j + 1) / n
      site.beam(0x5b4e43, p(k, 1.66, -0.49), p(t, 1.66, -0.49), 1.984, 0.211, 0.858, 0.01, -1)
      sleeve(site, p(k, 1.45, 0), p(t, 1.45, 0))
      const [x, y1, z] = p(k, 1.45, 0)
      site.box(0x806f60, x, y1, z, 0.613, 0.608, 0.168, 0.784)
      site.beam(0x836f56, p(k, 1.66, -0.454), p(k, 1.66, -0.328), 2.021, 0.278, 0.813, 0, -1)
      for (const u of [0.704, 2.62]) {
        fine.beam(black, p(k, u, 0.123), p(t, u, 0.123), 0.027)
        fine.beam(black, p(k, u, -0.233), p(t, u, -0.233), 0.043)
        fine.beam(black, p(k, u, -0.434), p(k, u, 0.584), 0.079)
        fine.beam(black, p(k, u, 0.541), p(t, u, 0.541), 0.054)
        if (Math.abs(x0) < 2 && Math.abs(x1) < 2 && (a < -79 || b > 73)) {
          const hanger = p(k, u, -0.54)
          site.beam(0x49403d, hanger, [hanger[0], y - 0.611, hanger[2]], 0.041)
        }
      }
    }
  }
  for (const [t, h, side] of [
    [98.525, -10.94, -1],
    [126.58, -10.94, 1],
    [-109.19, -7.91, 1],
    [-81.68, -7.99, 1],
    [69.098, -7.622, 1],
  ]) {
    const { point } = nineAt(t)
    for (const d of [-1.469, 1.469]) {
      const q = (u, v) => point(u * side, h - y + v, d)
      site.beam(black, q(4.889, -0.157), q(7.6, -0.157), 0.184, 0.299, 1, 0, -1)
      site.beam(black, q(5.106, -2.347), q(7.391, -0.167), 0.135, 0.147)
    }
  }
  const [u, z] = [nineAt(127).u + 6.618, 128.15]
  site.box(0xbbb6ad, u, -11.37, z, 2.16, 8.333, 2.57, 0.935, 0.019, 4)
  site.box(0x727271, u, -7.172, z, 2.267, 0.152, 2.743)
  site.box(0x544c47, u, -8.611, z - 1.311, 1.281, 1.935, 0.106)
}
function numberNine(context) {
  const site = context.make.sections({ riveted: true })
  const fine = context.make.sections({ riveted: true, range: 221 })
  greenway(context, site)
  for (const [i, t] of axes.entries()) {
    foot(site, i)
    if (i === 3) fender(site, t)
    if (!i) continue
    const a = axes[i - 1]
    if (i === 3 || i === 4) truss(site, fine, a, t)
    else girders(site, fine, a, t)
    for (let z = a + 0.556; z < t; z += 3.37)
      site.beam(
        iron,
        nineAt(z).point(-3.951, -0.934),
        nineAt(z).point(3.951, -0.934),
        0.251,
        0.776,
        0.719,
        0,
        -1,
      )
  }
  pipes(site, fine)
  signals(site, y - 8.25, 7.81, -44.16, 34.9)
  site.shadow(8.11, y)
}

export const site = definePlace({
  id: 'bridge-number-nine', origin: nineFrame.slice(0, 2),
  heading: Math.atan2(nineFrame[2], nineFrame[3]), floor: y,
}, { skin: numberNine })

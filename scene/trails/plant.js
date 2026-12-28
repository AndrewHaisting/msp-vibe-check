import { project } from '../geography/alignment.js'
import { cutLine, cutLevel, plantFrame, schoolFrame } from '../geography/energy-site.js'
import { architecture } from '../library/architecture.js'
import { drum, plane, rectangle } from '../library/profiles.js'
import { markStrip } from '../geography/lines.js'
import { ground } from '../geography/ground.js'
import { orient, trim } from '../library/craft.js'
import { signFrame, lettering } from './markers.js'
const red = 0x884832,
  brick = 0x995c44,
  steel = 0x545353,
  pale = 0xd2c5b3,
  silver = 0xb9bbb5
const arms = [-1, 1]
function stack(site, fine) {
  const x = -0.769,
    z = -5.948
  const terra = 0xb65f50
  drum(site, x, z, 1.31, -1.58, 20.363, terra, 1.062, 34, 0x27191a, 0, 0.066)
  for (const h of [1.88, 3.472, 5.109, 6.679, 8.24, 20.253]) {
    drum(site, x, z, 1.391, h, h + 0.096, 0x83322e, 0.863, 30, null, 0, 0.11)
  }
  const p = (r, h, t) => [x + r * Math.cos(t), h, z + r * Math.sin(t)]
  for (let k = 0; k < 3; k++) {
    const f = (j, r, h = 0) => p(r, 8.499 + j * 0.279 + h, ((k * 2) / 3 + j / 26) * Math.PI)
    for (let j = 0; j < 42; j++) {
      const panel = [f(j, 1.291), f(j + 1, 1.291), f(j + 1, 1.553), f(j, 1.553)]
      site.panel(0x743833, panel, 1.15, 0.079)
      site.panel(0xd4725f, panel.reverse(), 0.924, 0.064)
      fine.beam(0x864232, f(j, 1.548), f(j + 1, 1.548), 0.047)
      if (j % 3 === 0) fine.beam(steel, f(j, 1.304, -0.261), f(j, 1.487), 0.048)
    }
  }
  for (let j = 0; j < 24; j++) {
    const a = (j * Math.PI) / 12,
      b = a + Math.PI / 12
    for (const h of [0, 0.617, 1.132]) {
      const r = 2.192
      site.beam(
        h ? silver : steel,
        p(r, 0.317 + h, a),
        p(r, 0.317 + h, b),
        h ? 0.054 : 1.779,
        h ? 0.051 : 0.177,
        1,
        0.063,
      )
    }
    site.beam(silver, p(2.192, 0.317, a), p(2.192, 1.479, a), 0.053)
  }
  for (const u of [-2.294, -1.687]) site.box(silver, x + u, -0.393, z, 0.068, 3.77, 0.064)
  for (let y = -1.287; y < 1.18; y += 0.258) fine.box(silver, x - 2.021, y, z, 0.683, 0.048, 0.064)
}
function turbine(site, fine) {
  const { block, cap, windows, flank } = architecture(site, fine, 335421)
  const wall = (l, r, a, b, h, c = brick) => {
    block(l, r, a, b, -17, h, c, 0.089)
    cap(l, r, a, b, h, 0x999285, 0x8a4136)
  }
  wall(-23.6, 21.676, -22.427, 0, -1.832)
  wall(-17.493, 19.167, -49.6, -21.89, 2.436)
  wall(-14.431, 18.835, -28.556, -19.134, 1.847)
  wall(-5.068, 3.697, -58.774, -49.127, 2.887, red)
  wall(19.05, 26.491, -25.944, -7.35, -1.93, 0x874a35)
  wall(-23.515, -11.312, -22.47, -0.163, 1.025, 0xa85e45)
  wall(10.592, 21.568, -21.992, -0.129, 1.017, 0x9a533d)
  const face = plane(-0.581, 0.027, 0, 1)
  rectangle(site, face, 0x402e29, 0, -9.963, 19.659, 9.688, 0.074)
  for (let i = -4; i <= 4; i++) {
    const u = i * 2.127
    rectangle(
      site,
      face,
      i % 3 ? 0x36525b : 0xa47758,
      u,
      -9.928,
      2.06,
      9.312,
      0.126,
      0.771,
      i % 3 ? 0.112 : 0.826,
      -6,
    )
    site.box(steel, u + 0.45, -9.949, 0.204, 0.094, 9.313, 0.166)
  }
  for (let j = 0; j < 6; j++) site.box(steel, -0.583, -14.531 + j * 1.838, 0.186, 19.418, 0.082, 0.105)
  for (const i of arms) {
    site.box(brick, -0.65 + i * 15.98, -7.082, 0.084, 2.02, 15.907, 0.457, 1.008, 0, 2.082)
    site.box(0xa56852, -0.58 + i * 10.012, -8.29, 0.09, 0.517, 12.219, 0.36, 1.044, 0, 2.087)
    for (const y of [-8.89, -5.517]) {
      site.box(0x45372d, -0.611 + i * 13.2, y, 0.155, 0.411, 0.413, 0.28)
      site.box(0xffce95, -0.611 + i * 13.2, y, 0.291, 0.342, 0.221, 0.117, 0.954, 2.767)
    }
  }
  windows(plane(22.838, -7.329, 0, 1), 6.77, -7.98, 4, 1, 7.391, {
    height: 0.815,
    sills: true,
    tint: 0x2e4250,
  })
  flank(26.51, -25.51, -7.844, 1, -8.99, 6, 1, 7.019, { sills: true, lit: 0.42, tint: 0x27424a })
  flank(-23.63, -21.66, -2.633, -1, -7.735, 7, 2, 4.621, { lit: 0.33, sills: true })
  flank(-17.53, -49, -27.33, -1, -4.26, 8, 2, 3.914, { lit: 0.437, sills: true })
  for (let i = 0; i < 9; i++) {
    const z = -24.18 + 2.049 * i
    site.beam(0x415565, [19.35, -0.213, z], [26.495, -1.778, z], 1.997, 0.145, 0.975, 0.153)
    site.beam(steel, [19.35, -0.066, z + 0.994], [26.55, -1.638, z + 0.994], 0.081, 0.152)
  }
  for (let i = 0; i < 4; i++) {
    const z = -33.576 + i * 1.09
    site.box(silver, 20.337, -2.08, z, 0.156, 12.63, 0.142)
    site.box(silver, 19.456, 4.236, z, 2.03, 0.149, 0.143)
  }
  for (const [x, z, w, d, y, h] of [
    [1.007, -38.146, 6.82, 12.011, 2.288, 2.616],
    [-8.57, -30.711, 7.81, 4.97, 2.31, 1.795],
    [-6.91, -45.58, 9.079, 4.246, 2.31, 2.866],
    [12.8, -39.815, 8.291, 7.17, 2.41, 1.517],
    [-14.988, -19.926, 5, 3.26, 0.842, 1.318],
  ]) {
    block(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, red, 0.086)
    cap(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h, 0xc2c0b7, 0x944939)
    site.box(steel, x, y + h * 0.5, z + d * 0.5 + 0.093, w * 0.618, h * 0.787, 0.143, 0.839, 0.076)
    for (let j = 0; j < 7; j++)
      fine.box(0x716b60, x, y + h * (0.2 + j * 0.094), z + d * 0.5 + 0.173, w * 0.622, 0.041, 0.049)
  }
  for (let k = 0; k < 3; k++) {
    site.box(0xa55337, 11.282, 4.903 + k * 0.935, -34.471, 8.729, 0.7, 4.14, 1, 0.061)
    site.box(0x4f372f, 11.282, 4.442 + k * 0.935, -34.15, 8.637, 0.219, 4.159, 1, 0.052)
  }
  for (let d = 0; d < 7; d++)
    drum(
      site,
      -14.118 + 4.095 * d,
      -23.345,
      0.714,
      1.061,
      3.58 + (d % 3) * 0.566,
      0x898581,
      0.943,
      12,
      0x514e49,
    )
  for (let k = 0; k < 15; k++) fine.box(silver, 19.453, 3.71, -28.1 - 1.354 * k, 0.062, 1.314, 0.062)
  for (const h of [3.32, 3.872, 4.38]) site.box(silver, 19.46, h, -37.474, 0.041, 0.051, 19.068)
  stack(site, fine)
}
function storage(site, fine, signs) {
  const { block } = architecture(site, fine, 238863)
  block(-29.753, 19.931, -97, -58.681, -3.84, 10.123, 0x848079, 1.25)
  for (let i = 0; i < 19; i++) {
    const t = -96.01 + i * 2.027
    site.box(0xa6a195, 19.967, 6.589, t, 0.168, 7.129, 0.181, 0.961, 0.041, 3)
    if (i % 3 === 0) fine.box(0x625a51, 20.08, 8.915, t, 0.161, 0.281, 0.253)
  }
  site.box(0xb3a699, 19.998, 4.101, -77.843, 0.452, 1.911, 38.648, 0.93, 0.044, 3)
  const roof = [
    [-30.112, 10.067, -97.354],
    [-30.112, 10.067, -58.291],
    [20.27, 10.067, -58.291],
    [20.27, 10.067, -97.354],
  ]
  const ridge = [
    [-16.457, 19.074, -74.07],
    [7.416, 19.074, -74.07],
  ]
  for (let j = 0; j < 4; j++) {
    const a = roof[j],
      b = roof[(j + 1) % 4]
    const c = ridge[j === 1 || j === 2 ? 1 : 0],
      d = ridge[j === 0 || j === 1 ? 0 : 1]
    site.panel(j % 2 ? 0xc8cac5 : 0xb5b4a8, [a, b, c, d], 1.061, 0.043, 4)
    site.beam(0x6d716e, a, b, 0.312, 0.36)
    site.beam(silver, a, d, 0.27, 0.142, 1, 0.072)
    const n = Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.895)
    for (let i = 1; i < n; i++) {
      const f = i / n
      const foot = a.map((v, k) => v + (b[k] - v) * f)
      const joint = d.map((v, k) => v + (c[k] - v) * f)
      fine.beam(0xd1ccc0, foot, joint, 0.046, 0.061, 1, 0.048)
    }
  }
  site.beam(pale, ridge[0], ridge[1], 0.285, 0.198)
  for (let i = 0; i < 3; i++) {
    const x = -19.08 + i * 14.118
    site.box(0x585956, x, 8.43, -58.633, 7.372, 2.047, 0.194)
    for (let j = 0; j < 10; j++) fine.box(0x898785, x, 7.624 + j * 0.177, -58.467, 7.651, 0.054, 0.21)
  }
  for (const s of arms) {
    const u = 6.651 * s + 1.462
    site.box(0x6d6a63, u, 6.519, -58.17, 3.851, 3.884, 1.086, 0.97, 0.074, 4)
    site.box(0x87837a, u, 8.495, -58.139, 4.007, 0.27, 1.228)
    site.box(0x4e5152, u, 6.636, -57.631, 3.405, 2.767, 0.172)
    for (let k = 0; k < 11; k++) fine.box(0x9e988c, u, 5.433 + 0.243 * k, -57.489, 3.382, 0.059, 0.142)
    site.box(steel, u, 5.077, -56.483, 4.87, 0.162, 2.626)
    for (let k = 0; k < 4; k++) fine.box(silver, u + (k - 1.5) * 1.55, 5.615, -55.24, 0.07, 1.193, 0.07)
    for (const y of [5.743, 6.2]) fine.box(silver, u, y, -55.24, 4.755, 0.074, 0.059)
    for (const q of arms) site.box(steel, u + q * 1.898, 2.549, -56.24, 0.209, 5.054, 0.203)
    for (const y of [3.317, 3.919]) {
      site.box(0x9b948c, u, y, -51.491, 0.346, 0.354, 13.938)
      site.box(0xafa99e, u, (y + 2.147) / 2, -44.812, 0.312, y - 2.147, 0.292)
      for (let j = 0; j < 10; j++) fine.box(steel, u, y, -46.152 - j * 0.99, 0.422, 0.429, 0.086)
    }
  }
  const annex = orient(site, -47.729, -90.8, 0.638, 0.77)
  annex.box(0x7f5948, 0, 5.419, 0, 22.651, 10.69, 16.217, 0.976, 0, 2.092)
  annex.box(0x94938f, 0, 10.787, 0, 22.948, 0.312, 16.6)
  annex.box(0x998072, 2.915, 12.46, -3.4, 5.953, 3.17, 7.144)
  annex.box(0x756a5e, -0.933, 11.51, 3.429, 20.193, 1.877, 1.928, 1, 0.026, 4)
  for (const [x, z, r] of [
    [5.65, -108.24, 9.261],
    [11.92, -127.81, 6.233],
  ]) {
    drum(site, x, z, r, 0.197, 8.74, 0xc5bdb1, 1.038, 38, 0xe2dccb, 4, 0.041)
    drum(site, x, z, r + 0.112, 8.618, 8.791, 0x898476, 1, 38, 0xaaa99f)
    drum(site, x, z, 0.54, 8.722, 9.681, steel, 0.88, 12, silver)
    for (const y of [2.91, 5.697]) drum(site, x, z, r + 0.039, y, y + 0.061, 0x867765, 1, 38, null)
    for (let k = 0; k < 22; k++) {
      const a = (2 * Math.PI * k) / 22
      const point = (t, y) => [x + (r - 0.31) * Math.cos(t), y, z + (r - 0.31) * Math.sin(t)]
      fine.beam(0x837663, point(a, 8.733), point(a, 9.807), 0.066)
      for (const h of [9.216, 9.797]) fine.beam(steel, point(a, h), point(a + Math.PI / 11, h), 0.04)
    }
    for (const q of arms) site.box(steel, x + r + 0.264, 6.069, z + 0.27 * q, 0.058, 7.587, 0.053)
    for (let k = 0; k < 28; k++) fine.box(steel, x + r + 0.264, 2.51 + 0.261 * k, z, 0.05, 0.042, 0.529)
  }
  site.beam(0xb2aaa1, [7.6, 8.91, -116.79], [10.194, 8.91, -122.66], 1.521, 0.162)
  for (const s of arms)
    site.beam(steel, [7.6 + s * 0.668, 9.659, -116.48], [10.194 + s * 0.668, 9.659, -122.66], 0.061)
  const map = plane(20.098, -66.528, 1, 0)
  const d = signFrame(...plantFrame)
  rectangle(site, map, steel, 0, 5.062, 1.466, 2.643, 0.083)
  rectangle(site, map, 0x656863, 0, 5.051, 1.29, 2.491, 0.095)
  fine.box(0x3b3d3b, 20.346, 4.86, -66.126, 0.082, 0.339, 0.047)
  block(19.88, 20.62, -75, -70.873, 3.38, 4.962, 0x817970, 0)
  site.box(0x534944, 20.217, 6.882, -66.452, 0.65, 0.113, 1.7)
  site.box(0xffdeb2, 20.421, 6.761, -66.452, 0.175, 0.113, 0.756, 1.196, 1.793)
  const plate = signs.stamp('plant-services', 336, 183, (ctx, w, h) => {
    ctx.fillStyle = '#ede7d2'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#76222e'
    ctx.fillRect(0, 0, w, 62)
    lettering(ctx, 'UNIVERSITY OF MINNESOTA', 168, 32, 311, 26, '#edbf50', 650)
    lettering(ctx, 'Main Energy Plant', 168, 92, 302, 35, '#262124', 740)
    lettering(ctx, 'Service entrance', 168, 143, 276, 28, '#363338', 530)
  })
  d(plate, [20.068, 5.85, -64.441], 1.764, 0.951, 1, 0, 0.137)
}
function fencing(site, fine, field, wire) {
  const { forward } = project(plantFrame)
  const line = [
    [22.779, -47.124],
    [20.828, -58.297],
    [20.687, -62.858],
    [20.867, -97.148],
    [21.115, -110.731],
    [23.368, -127.22],
    [25.508, -142.335],
    [22.4, -146],
    [8.799, -146.68],
  ]
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i],
      length = Math.hypot(a - c, b - d)
    if (i === 3) continue
    const n = Math.ceil(length / 2.76)
    let prev = null
    for (let j = 0; j <= n; j++) {
      const u = a + ((c - a) * j) / n,
        v = b + ((d - b) * j) / n
      const [x, z] = forward(u, v)
      const y = ground(x, z)
      site.box(steel, u, y + 1.061, v, 0.101, 2.488, 0.099)
      const p = (h) => [u, y + h, v],
        pt = (h) => [x, y + h, z]
      if (prev) {
        for (const h of [0.083, 2.069]) site.beam(0x565451, prev.p(h), p(h), 0.069, 0.064)
        wire.panel(
          [prev.pt(0.074), pt(0.074), pt(2.069), prev.pt(2.069)],
          length / n,
          2,
          0.072,
          0.0044,
          0x373a36,
        )
        fine.beam(0x979085, prev.p(2.181), p(2.181), 0.022)
      }
      prev = { p, pt }
      field.dab(x, z, 0.91, 0.18)
    }
  }
}
function schoolWall(site, fine, field) {
  const { forward } = project(schoolFrame)
  for (let i = 1; i < cutLine.length; i++) {
    const [a, b] = cutLine[i - 1],
      [c, d] = cutLine[i]
    const n = Math.ceil(Math.hypot(c - a, d - b) / 2.4)
    const pt = (j, dy = 0) => {
      const v = b + ((d - b) * j) / n
      return [a + ((c - a) * j) / n, cutLevel(v) + dy, v]
    }
    site.beam(0x9c8871, pt(0, -3.957), pt(n, -3.957), 0.723, 8.55, 1, 0, 2.394)
    site.beam(0xd4c3a9, pt(0, 0.242), pt(n, 0.242), 0.819, 0.225)
    for (const y of [0.45, 0.869, 1.321]) site.beam(steel, pt(0, y), pt(n, y), 0.064)
    for (let j = 0; j <= n; j++) {
      const [u, y, v] = pt(j)
      site.box(steel, u, y + 0.825, v, 0.108, 1.107, 0.111)
      const [x, z] = forward(u, v)
      field.dab(x, z, 2.713, 0.67)
      const nx = i === 4 ? 0 : -0.419,
        nz = i === 4 ? 0.42 : 0
      fine.box(0x897763, u + nx, y - 3.424, v + nz, 0.25, 7.43, 0.246, 1, 0, 2.394)
    }
  }
}
function education(site, fine, field, signs) {
  schoolWall(site, fine, field)
  const { block, windows } = architecture(site, fine, 1123)
  const { forward } = project(schoolFrame)
  const cocoa = 0x774434,
    slates = 0x4a4a48,
    chalk = 0xc7b799
  block(9.19, 71.626, -20.836, 0.218, 2, 20.98, 0x825544, 0.084)
  block(-13.043, 9.709, -20.03, 0.076, 1, 21.128, 0x805442, 0.096)
  block(-10.015, -0.057, -4.071, 8.935, 2.211, 12.76, 0x935e43, 0.091)
  site.box(0x735346, -5.011, 4.031, 8.978, 10.104, 2.076, 0.122, 1, 0, 2.235)
  site.box(chalk, -5.011, 5.111, 9.022, 10.199, 0.152, 0.188)
  windows(plane(-10.037, 4.237, -1, 0), 7.879, 6.82, 3, 2, 3.386, {
    width: 0.571,
    height: 0.741,
    sills: true,
  })
  windows(plane(-7.345, -20.061, 0, -1), 9.996, 13.636, 3, 2, 4.512, {
    width: 0.482,
    height: 0.69,
    sills: true,
  })
  for (const v of [-20.171, 0.272]) {
    site.box(chalk, -7.345, 11.805, v, 11.436, 0.297, 0.344)
    for (const u of [-11.81, -9.21, -5.41, -2.704]) {
      site.box(0x775243, u, 16.475, v, 0.456, 8.674, 0.37, 1, 0.041, 2.082)
      fine.box(chalk, u, 20.767, v, 0.522, 0.316, 0.44)
    }
  }
  site.box(slates, -5.051, 12.819, 2.719, 10.42, 0.213, 12.746)
  site.box(chalk, 30.18, 20.916, -10.388, 84.421, 0.319, 21.439, 1, 0.025)
  const north = plane(40.39, -20.86, 0, -1),
    south = plane(40.415, 0.24, 0, 1)
  windows(north, 61.41, 13.742, 17, 2, 4.56, {
    width: 0.513,
    height: 0.724,
    lit: 0.25,
    tint: 0x3e4b50,
    sills: true,
  })
  windows(south, 61.59, 9.63, 17, 3, 4.399, {
    width: 0.53,
    height: 0.753,
    lit: 0.321,
    tint: 0x425154,
    sills: true,
  })
  windows(plane(-13.068, -9.993, -1, 0), 19.25, 9.116, 6, 3, 4.671, {
    width: 0.537,
    height: 0.635,
    sills: true,
  })
  windows(plane(71.668, -10.21, 1, 0), 19.146, 13.542, 5, 2, 4.667, { height: 0.713, sills: true })
  windows(plane(-5.035, 8.956, 0, 1), 9.8, 6.813, 4, 2, 3.4, { width: 0.663, height: 0.734, sills: true })
  for (const face of [north, south]) {
    for (let i = 0; i < 18; i++) {
      const u = (i - 8.5) * 3.621
      site.beam(0x855040, face(u, 11.325, 0.159), face(u, 20.859, 0.159), 0.605, 0.453, 1, 0.041, 2.094)
      fine.beam(chalk, face(u, 20.356, 0.45), face(u, 20.67, 0.45), 0.623, 0.254)
      for (const h of [13.765, 18.317])
        fine.beam(chalk, face(u + 1.8, h - 1.458, 0.213), face(u + 1.8, h + 1.45, 0.213), 0.074)
    }
    for (const h of [11.892, 20.311])
      site.beam(chalk, face(-31.079, h, 0.221), face(31.343, h, 0.221), 0.237, 0.226)
  }
  const crown = (site, fine, x0, x1, a, b, h, y) => {
    const mid = (a + b) / 2
    for (const [x, s] of [
      [x0, -1],
      [x1, 1],
    ]) {
      const gable = [
        [x, h, a],
        [x, y, mid],
        [x, h, b],
      ]
      site.panel(cocoa, s > 0 ? gable : gable.reverse(), 1, 0.031, 2.091)
      for (const v of [a, b]) {
        site.beam(chalk, [x, h + 0.05, v], [x, y + 0.05, mid], 0.416, 0.302)
        for (let j = 0; j < 27; j++) {
          const k = (j + 0.5) / 27
          fine.box(0xbaa789, x, h - 0.212 + (y - h) * k, v + (mid - v) * k, 0.37, 0.224, 0.17)
        }
      }
    }
    site.box(slates, (x0 + x1) / 2, y + 0.038, mid, x1 - x0 + 0.315, 0.271, 0.347)
    for (const v of [a, b]) {
      const panel = [
        [x0, h, v],
        [x1, h, v],
        [x1, y, mid],
        [x0, y, mid],
      ]
      site.panel(slates, v < mid ? panel.reverse() : panel, 0.913, 0.043)
      const count = Math.ceil((x1 - x0) / 2.612)
      for (let j = 0; j < count; j++) {
        const x = x0 + ((x1 - x0) * (j + 0.5)) / count
        fine.beam(0x575958, [x, h, v], [x, y, mid], 0.074, 0.047)
      }
    }
  }
  crown(site, fine, -12.991, 71.601, -20.818, 0.176, 20.964, 26.432)
  const wing = orient(site, 4.21, -10.336, -1, 0)
  const trimWing = orient(fine, 4.21, -10.336, -1, 0)
  wing.box(0x7c483a, 0, 14.839, 0, 22.715, 20.486, 12.136, 1, 0, 2.089)
  crown(wing, trimWing, -11.361, 11.359, -6.069, 6.069, 24.99, 29.884)
  for (const v of [1.063, -21.734]) {
    const face = plane(4.21, v, 0, Math.sign(v))
    for (const s of arms) {
      site.beam(
        cocoa,
        face(s * 5.887, 6.637, 0.137),
        face(s * 5.887, 24.942, 0.137),
        0.817,
        0.638,
        1,
        0.03,
        2.094,
      )
      rectangle(site, face, 0x334551, s * 3.67, 17.38, 1.76, 7.53, 0.014, 1, 0.147, -3)
      for (const h of [13.734, 17.743, 21.164])
        site.beam(chalk, face(2.581 * s, h, 0.126), face(4.551 * s, h, 0.126), 0.271, 0.169)
    }
    rectangle(site, face, steel, 0, 24.113, 1.583, 1.958, 0.031)
    for (let k = 0; k < 10; k++)
      fine.beam(
        0x928675,
        face(-0.773, 23.265 + 0.186 * k, 0.056),
        face(0.774, 23.265 + 0.186 * k, 0.056),
        0.071,
        0.053,
      )
    const level = v < 0 ? 10.935 : 4.034
    rectangle(site, face, 0x422f26, 0, level + 1.952, 3.562, 4.16, 0.083)
    for (const s of arms) {
      site.beam(chalk, face(1.953 * s, level, 0.212), face(1.953 * s, level + 4.218, 0.212), 0.463, 0.481)
      rectangle(site, face, 0x496068, s * 0.881, level + 2, 1.643, 2.958, 0.112, 1, 0.339, -6)
    }
    site.beam(chalk, face(-2.411, level + 4.233, 0.239), face(2.411, level + 4.233, 0.239), 0.928, 0.532)
  }
  const plaque = signs.stamp('education-sciences', 496, 110, (ctx, w, h) => {
    ctx.fillStyle = '#5e1c2e'
    ctx.fillRect(0, 0, w, h)
    lettering(ctx, 'UNIVERSITY  OF  MINNESOTA', 248, 29, 352, 24, '#ecc264', 650)
    lettering(ctx, 'Education Sciences', 248, 76, 456, 43, '#ece8dd', 630)
  })
  const locate = signFrame(...schoolFrame)
  for (const [s, y, v] of [
    [1, 4.033, 1.075],
    [-1, 10.924, -21.741],
  ]) {
    site.box(chalk, 4.39, y - 0.053, v + s * 0.491, 4.887, 0.349, 1.038)
    site.box(steel, 4.21, y + 5.091, v + s * 0.147, 3.658, 0.896, 0.238)
    locate(plaque, [4.21, y + 5.091, v + s * 0.278], 3.591, 0.799, 0, s, 0.207)
    field.pool(...forward(4.21, v + s * 1.78), 0.626)
    for (const q of arms) {
      fine.box(0xb4b2a1, 4.21 + q * 0.211, y + 1.324, v + s * 0.259, 0.046, 0.675, 0.043)
      for (const h of [1.045, 1.618])
        fine.box(0x989487, 4.21 + q * 0.211, y + h, v + s * 0.19, 0.05, 0.055, 0.18)
      fine.box(0xffdfb8, 4.21 + q * 1.096, y + 3.96, v + s * 0.612, 0.795, 0.081, 0.089, 1, 2.93)
    }
  }
  for (let k = 0; k < 10; k++) {
    const u = 12.414 + k * 0.812
    for (const s of arms) {
      fine.beam(steel, [u, 4, 1.91 + s * 0.423], [u, 5.084, 1.91 + s * 0.423], 0.058)
    }
    fine.box(steel, u, 5.098, 1.91, 0.06, 0.054, 0.885)
  }
  for (let k = 0; k < 6; k++) {
    const u = -9.6 + k * 0.859,
      v = -24.13
    const [x, z] = forward(u, v)
    const y = ground(x, z)
    for (const s of arms)
      fine.beam(0x8e9090, [u, y - 0.115, v + 0.379 * s], [u + 0.159, y + 0.811, v + 0.503 * s], 0.057)
    fine.box(silver, u + 0.159, y + 0.809, v, 0.066, 0.069, 1.017)
  }
  for (let k = 0; k < 36; k++) {
    const u = -11.96 + 2.35 * k
    const [x, z] = forward(u, u < 0.1 ? 8.946 : 0.39)
    field.dab(x, z, 2.415, 0.761)
    if (u > 22) {
      const [a, b] = forward(u, 1.358 + 0.361 * Math.sin(k * 17))
      field.gardens.push([a, b, 0.743 + 0.143 * Math.sin(k * 1.34), 1.24])
    }
  }
  for (let k = 0; k < 6; k++) {
    const [x, z] = forward(9.7 + k * 6.174, 11.503)
    field.plantings.push([x, ground(x, z) - 0.238, z, 8.834 + 2.016 * Math.sin(k * 1.71), 0.706, false])
  }
}
export function powerPlant(works, field, wire, signs) {
  const site = works.site('Main Energy Plant', ...plantFrame)
  const fine = works.site('Main Energy Plant · fins and seams', ...plantFrame)
  const base = project(plantFrame)
  const [u, v] = base.inverse(...schoolFrame)
  const [a, b] = base.inverse(...project(schoolFrame).forward(0, 1))
  const ed = orient(site, u, v, a - u, b - v)
  const detail = orient(fine, u, v, a - u, b - v)
  turbine(site, fine)
  storage(site, fine, signs)
  fencing(site, fine, field, wire)
  education(ed, detail, field, signs)
  const { forward } = project(plantFrame)
  const p = (u, v) => {
    const [x, z] = forward(u, v)
    return { x, z }
  }
  markStrip(p(-14, -14), p(17, -14), 10.36)
  markStrip(p(0, -41), p(-4, -79), 22.23)
  markStrip(p(5.661, -109), p(11.744, -126.071), 8.281)
  for (const [a, b] of [
    [-29.85, -9.32],
    [-33.14, -17],
    [-33.701, -29.888],
    [-27.902, -42.184],
    [-40.1, -36.7],
  ]) {
    const [x, z] = forward(a, b)
    const y = ground(x, z)
    for (let i = 0; i < 9; i++)
      field.gardens.push([
        x + 3.17 * Math.cos(1.494 * i),
        z + 2.81 * Math.sin(i * 2.746),
        0.912 + Math.sin(i * 4) * 0.375,
        1.56,
      ])
    field.plantings.push([x, y - 0.39, z, 6.97 + Math.cos(a) * 1.582, 0.827, false])
  }
  field.pool(...forward(20.354, -66.934), 0.53)
  for (let j = 0; j <= 18; j++) field.dab(...forward(20.19, -59 - 2.077 * j), 1.904, 0.629)
  for (let i = 0; i < 3; i++) {
    const u = 20.45,
      v = -70.361 - 12.132 * i
    site.box(steel, u, 7.078, v, 0.684, 0.18, 0.574)
    site.box(0xffdcac, u + 0.216, 6.945, v, 0.215, 0.152, 0.501, 1.2, 4.195)
    field.pool(...forward(u + 1, v), 0.729)
  }
  site.finish()
  trim(fine, 199)
}

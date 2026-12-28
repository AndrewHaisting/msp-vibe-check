import { definePlace } from '../define.mjs'
import { fencePanels } from '../../library/fence.mjs'
import { project } from '../../geography/alignment.js'
import { plantFrame } from '../../geography/energy-site.js'
import { architecture } from '../../library/architecture.js'
import { drum, plane, rectangle } from '../../library/profiles.js'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { orient } from '../../library/craft.js'
import { signFrame, lettering } from '../../library/ink.js'

const red = 0x884832
const brick = 0x995c44
const steel = 0x545353
const pale = 0xd2c5b3
const silver = 0xb9bbb5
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
function fencing(site, fine, landscape, wire) {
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
      landscape.shade(x, z, 0.91, 0.18)
    }
  }
}
function powerPlant({ make, landscape, local, signs }) {
  const wire = fencePanels(make, local)
  const site = make.sections()
  const fine = make.sections({ range: 199 })
  turbine(site, fine)
  storage(site, fine, signs)
  fencing(site, fine, landscape, wire)
  const { forward } = project(plantFrame)
  const p = (u, v) => {
    const [x, z] = forward(u, v)
    return { x, z }
  }
  landscape.clear(p(-14, -14), p(17, -14), 10.36)
  landscape.clear(p(0, -41), p(-4, -79), 22.23)
  landscape.clear(p(5.661, -109), p(11.744, -126.071), 8.281)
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
      landscape.garden(
        x + 3.17 * Math.cos(1.494 * i),
        z + 2.81 * Math.sin(i * 2.746),
        0.912 + Math.sin(i * 4) * 0.375,
        1.56,
      )
    landscape.tree(x, y - 0.39, z, 6.97 + Math.cos(a) * 1.582, 0.827, false)
  }
  landscape.pool(...forward(20.354, -66.934), 0.53)
  for (let j = 0; j <= 18; j++) landscape.shade(...forward(20.19, -59 - 2.077 * j), 1.904, 0.629)
  for (let i = 0; i < 3; i++) {
    const u = 20.45,
      v = -70.361 - 12.132 * i
    site.box(steel, u, 7.078, v, 0.684, 0.18, 0.574)
    site.box(0xffdcac, u + 0.216, 6.945, v, 0.215, 0.152, 0.501, 1.2, 4.195)
    landscape.pool(...forward(u + 1, v), 0.729)
  }
}

export const site = definePlace({
  plantingOrder: 19,
  id: 'main-energy-plant', origin: plantFrame.slice(0, 2), heading: Math.atan2(plantFrame[2], plantFrame[3]), floor: 3.7,
}, { skin: powerPlant })

import { definePlace } from '../define.mjs'
import { mainFrame, mainPoint } from '../../geography/main-street.js'
import { drum } from '../../library/profiles.js'

const black = 0x303231,
  cream = 0xeaddbd,
  cast = 0xb7aaa1
const l = -283.13,
  r = -279.18,
  mid = 1.653,
  radius = 1.699
const bottom = 4.24,
  top = 14.023,
  rise = (top - bottom) / 4
const landing = (k) => bottom + rise * k
function turn(site, fine, x, y, side) {
  const curve = (t, h, d) => [x + side * d * Math.sin(t), y + h, mid + d * Math.cos(t)]
  const n = 26
  let slab = [],
    edge = []
  for (let i = 0; i <= n; i++) {
    const t = (i * Math.PI) / n
    const p = (d, h) => curve(t, h, d)
    slab.push([p(0.001, -0.334), p(radius, -0.334), p(radius, 0), p(0.001, 0)])
    edge.push([
      p(radius - 0.136, -0.328),
      p(radius + 0.019, -0.328),
      p(radius + 0.019, 1.175),
      p(radius - 0.136, 1.175),
    ])
    for (let k = 0; k < 2; k++) {
      const t2 = t + (k * Math.PI) / (2 * n)
      if (t2 <= Math.PI)
        fine.beam(0xbeb29e, curve(t2, -0.313, radius + 0.023), curve(t2, 1.162, radius + 0.023), 0.019)
    }
    if (i < n) {
      const b = t + Math.PI / n
      fine.beam(black, p(radius - 0.245, 0.894), curve(b, 0.894, radius - 0.245), 0.049)
      if (!(i % 4)) fine.beam(black, p(radius - 0.112, 0.796), p(radius - 0.24, 0.873), 0.041)
    }
  }
  site.loft(cream, slab, 1.01, 0.019)
  site.loft(cream, edge, 1.02, 0.027)
  fine.box(black, x + side * 0.91, y - 0.381, mid, 0.41, 0.136, 0.344)
  fine.box(0xffe6c2, x + side * 0.91, y - 0.464, mid, 0.33, 0.048, 0.24, 1, 2.2)
}

function flight(site, fine, k) {
  const up = k % 2 ? 1 : -1
  const a = k % 2 ? l : r,
    b = k % 2 ? r : l
  const z = mid - up * radius * 0.5
  const x = (t) => a + (b - a) * t
  const y = (t) => landing(k + t)
  const section = (t, z, w, b, h) => [
    [x(t), y(t) + b, z - w / 2],
    [x(t), y(t) + b, z + w / 2],
    [x(t), y(t) + h, z + w / 2],
    [x(t), y(t) + h, z - w / 2],
  ]
  const slab = (t) => section(t, z, radius, -0.426, 0)
  const outer = mid - up * (radius - 0.053)
  const wall = (t) => section(t, outer, 0.148, -0.317, 1.173)
  site.loft(cast, [slab(0), slab(1)], 0.946, 0.038)
  site.loft(cream, [wall(0), wall(1)], 1.027, 0.043)
  const n = 15
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n
    site.box(
      j % 4 === 0 ? 0xb4aba1 : 0xc4bcab,
      x(t),
      y((j + 1) / n) - 0.14,
      z,
      ((b - a) * up) / n + 0.018,
      0.28,
      radius - 0.097,
      0.923,
      0.062,
    )
    fine.box(0x625c4c, x(t) - up * 0.095, y((j + 1) / n) + 0.005, z, 0.034, 0.014, radius - 0.153)
  }
  for (let j = 0; j <= 44; j++) {
    const t = j / 44
    fine.box(0xbcb29e, x(t), y(t) + 0.425, outer - up * 0.077, 0.019, 1.467, 0.014)
  }
  for (const d of [-1, 1]) {
    const edge = z + d * 0.612
    fine.beam(black, [a, y(0) + 0.895, edge], [b, y(1) + 0.895, edge], 0.055)
    for (let j = 0; j <= 4; j++) {
      const t = j / 4
      fine.beam(black, [x(t), y(t) + 0.796, edge + 0.168 * d], [x(t), y(t) + 0.876, edge], 0.038)
    }
  }
}
function retaining(site, fine) {
  site.box(0xb4a486, -294.571, 6.347, -0.437, 35.61, 6.794, 1.02, 0.846, 0, 3)
  site.box(0x978a77, -294.571, 9.798, -0.341, 35.79, 0.236, 1.08)
  site.box(0xb4ad9b, -314.9, 5.161, -1.014, 5.76, 9.24, 2.06, 0.84, 0, 3)
  for (let i = 0; i < 36; i++) {
    const x = -312.24 + i * 0.995
    fine.box(0x766d63, x, 6.68, 0.076, 0.021, 5.62, 0.02)
    for (const h of [4.89, 6.78, 8.57]) fine.box(0x6f6052, x + 0.337, h, 0.083, 0.068, 0.049, 0.024)
  }
  for (let i = 0; i <= 234; i++) {
    const x = -314.67 + i * 0.16
    const w = i % 12 ? 0.035 : 0.084
    fine.box(black, x, 10.65, -0.235, w, 1.65, w)
  }
  for (const y of [10.11, 11.13, 11.394]) site.box(black, -295.96, y, -0.235, 37.55, 0.068, 0.069)
  for (const u of [-277, -252]) {
    site.box(0xb3ab9d, u, 8.28, -18.87, 0.44, 11.43, 36.42, 0.97, 0, 3)
    site.beam(cream, [u, 13.44, -37.21], [u, 14.105, -0.75], 0.565, 0.367)
    for (let i = 0; i <= 19; i++) {
      const v = -37.2 + i * 1.891
      site.box(black, u, 14.601 + v * 0.0183, v, 0.084, 1.13, 0.084)
    }
    for (const y of [14.433, 15.045, 15.252]) site.beam(black, [u, y - 0.683, -37.21], [u, y, -1.09], 0.078)
  }
  site.box(cream, -264.43, 7.382, -1.15, 24.91, 9.213, 0.84, 0.784, 0, 3)
  site.box(0x958970, -264.43, 4.35, -0.812, 25.09, 0.542, 0.406)
  site.box(cream, -252.14, 8.957, -0.533, 1.12, 9.97, 1.56, 0.843, 0, 3)
  for (let i = 0; i < 14; i++) {
    const u = -276.25 + i * 1.82
    fine.box(0xa09383, u, 7.802, -0.722, 0.026, 6.191, 0.023)
    for (let j = 0; j < 5; j++) fine.box(0x7b7265, u + 0.243, 5.28 + 1.2 * j, -0.711, 0.052, 0.057, 0.026)
  }
}
function stairLevels(deck) {
  const section = (u, y, a, b) =>
    [a, b].map((v) => {
      const p = mainPoint(u, v)
      return [p.x, y, p.z]
    })
  for (let k = 0; k < 4; k++) {
    const [a, b] = k % 2 ? [l, r] : [r, l]
    const v = mid + (k % 2 ? -1 : 1) * radius * 0.5
    deck([
      section(a, landing(k) + 0.054, v - 0.85, v + 0.85),
      section(b, landing(k + 1) + 0.054, v - 0.85, v + 0.85),
    ])
  }
  for (let i = 1; i < 4; i++) {
    const a = i % 2 ? l : r
    const arc = Array.from({ length: 19 }, (_, j) => {
      const t = (j / 18) * Math.PI * 0.5
      const z = radius * Math.cos(t)
      return section(a + (i % 2 ? -1 : 1) * radius * Math.sin(t), landing(i), mid - z, mid + z)
    })
    deck(arc)
  }
  deck([section(r, top, -0.046, mid), section(-276.431, 14.001, -1.134, 1.929)])
}

function mainStairs({ make, landscape }) {
  stairLevels(make.deck)
  const site = make.sections({ survey: mainFrame })
  const fine = make.sections({ survey: mainFrame, range: 147 })
  retaining(site, fine)
  site.box(cream, (l + r) / 2, 8.73, mid, r - l, 9.12, 0.398, 0.973)
  for (const x of [l, r]) drum(site, x, mid, 0.2, 4.03, 13.289, cream)
  for (let i = 0; i < 4; i++) flight(site, fine, i)
  for (let i = 1; i < 4; i++) turn(site, fine, i % 2 ? l : r, landing(i), i % 2 ? -1 : 1)
  site.box(cast, r + 0.923, 4.138, mid + 0.784, 2.12, 0.215, 1.824)
  for (const h of [0.51, 1.01]) {
    fine.box(black, r + 0.951, bottom + h, mid, 1.915, 0.052, 0.057)
    fine.box(black, r + 0.81, bottom + h, mid + 1.692, 1.63, 0.055, 0.056)
  }
  for (const x of [r + 0.053, r + 1.588])
    for (const v of [mid, mid + 1.692]) fine.box(black, x, bottom + 0.486, v, 0.062, 1.08, 0.068)
  site.box(cream, -276.659, 14.471, -1.632, 0.353, 1.437, 1.311)
  fine.box(black, -276.47, 14.913, -1.603, 0.061, 0.062, 1.296)
  site.box(cream, -276.629, 14.649, 1.975, 0.462, 1.358, 0.444)
  site.box(cream, -276.629, 15.369, 1.975, 0.522, 0.153, 0.494)
  site.box(0xa0907c, -295.515, 4.353, 0.169, 38.133, 0.567, 0.439, 0.788, 0, 0.21)
  const slab = (x, a, b, y) => [
    [x, y - 0.429, a],
    [x, y - 0.429, b],
    [x, y, b],
    [x, y, a],
  ]
  site.loft(cream, [slab(r - 0.01, -0.038, mid, top), slab(-276.467, -1.102, 1.88, 14.02)])
  for (const [z, t] of [
    [-0.013, -1.122],
    [mid, 1.937],
  ]) {
    site.beam(cream, [r - 0.013, top + 0.37, z], [-276.81, 14.381, t], 0.158, 1.597, 1, 0.056)
    fine.beam(
      black,
      [r - 0.053, top + 0.903, z + (z < 0 ? 0.19 : -0.19)],
      [-276.766, 14.924, t + (z < 0 ? 0.19 : -0.19)],
      0.054,
    )
    for (const q of [0.08, 0.65, 0.94]) {
      const x = r + (-276.807 - r) * q,
        v = z + (t - z) * q
      fine.beam(black, [x, 14.786, v], [x, 14.931, v + (z < 0 ? 0.19 : -0.19)], 0.043)
    }
  }
  for (const u of [-311.2, -297.82, -284.91, -269.7, -254.9]) {
    const v = 7.542,
      y = 4.071
    const p = mainPoint(u, v)
    landscape.pool(p.x, p.z, 0.93)
    fine.box(black, u, y + 2.262, v, 0.147, 4.75, 0.147)
    for (const [a, w, h] of [
      [0.31, 0.32, 0.88],
      [0.92, 0.213, 0.25],
      [4.347, 0.206, 0.282],
      [4.987, 0.55, 0.179],
      [5.157, 0.248, 0.18],
    ])
      fine.box(black, u, y + a, v, w, h, w)
    fine.box(0xffe1b2, u, y + 4.673, v, 0.353, 0.497, 0.336, 0.93, 4.46)
  }
  for (const [u, h, v] of [
    [-281.96, 8.15, 1.928],
    [-281.96, 12.92, 1.92],
    [-261, 9.76, -0.565],
    [-272, 9.76, -0.565],
  ]) {
    fine.box(black, u, h, v, 0.492, 0.152, 0.364)
    fine.box(0xffe3b4, u, h - 0.06, v + 0.096, 0.43, 0.073, 0.298, 1, 3.18)
    const p = mainPoint(u, Math.max(2.23, v + 1))
    landscape.pool(p.x, p.z, 0.823)
  }
}

const foot = mainPoint(r, mid)
export const site = definePlace({
  id: 'main-stairs', origin: [foot.x, foot.z], heading: Math.atan2(mainFrame[2], mainFrame[3]), floor: bottom,
}, { skin: mainStairs })

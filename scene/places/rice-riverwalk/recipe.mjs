import { definePlace } from '../define.mjs'
import { riceEdge, riceProfile } from '../../geography/rice.js'
import features from '../../geography/features.json' with { type: 'json' }

function wharf({ make, landscape }) {
  const { box, beam, loft } = make.sections()
  const fine = make.sections({ range: 254 })
  const iron = 0x394540
  const edge = riceEdge.map(([x, z, y]) => [x + 280, y, z - 166])
  const waterline = (s, h, z) =>
    edge.map(([x, y, t]) => [
      [x, y - h, t + s],
      [x, y - h, t + z],
      [x, y, t + z],
      [x, y, t + s],
    ])
  loft(
    0x8f8270,
    edge.map(([x, y, t]) => [
      [x, -0.84, t - 0.84],
      [x, -0.84, t + 0.85],
      [x, y - 0.14, t + 0.85],
      [x, y - 0.14, t - 0.84],
    ]),
    0.848,
    0.011,
    2.484,
  )
  loft(0xbfb196, waterline(-0.99, 0.22, 0.815), 0.96, 0.026, 3)
  loft(
    0x71675a,
    edge.map(([x, , t]) => [
      [x, -0.78, t - 1.056],
      [x, -0.78, t - 0.64],
      [x, 0.197, t - 0.64],
      [x, 0.197, t - 1.056],
    ]),
    0.812,
    0.016,
    3,
  )
  for (let i = 1; i < edge.length; i++) {
    const [a, y, v] = edge[i - 1],
      [b, h, w] = edge[i]
    const dist = Math.hypot(b - a, w - v)
    const p = (f, l, d) => [a + f * (b - a), y + f * (h - y) + l, v + f * (w - v) + d]
    const n = Math.ceil(dist / 1.89)
    landscape.clear({ x: a - 280, z: v + 167.5 }, { x: b - 280, z: w + 167.5 }, 5.313)
    if (b - 280 < -190) landscape.clear({ x: a - 280, z: v + 174.51 }, { x: b - 280, z: w + 174.51 }, 5.813)
    for (const l of [0.151, 0.819, 1.036])
      beam(iron, p(0, l, 0.244), p(1, l, 0.244), 0.069, l > 1 ? 0.08 : 0.048, 0.928, 0.06)
    for (let j = 0; j < n; j++) {
      box(iron, ...p(j / n, 0.476, 0.244), 0.092, 1.171, 0.098, 0.87, 0.051)
      fine.box(0x252f2f, ...p(j / n, 0.055, 0.244), 0.174, 0.089, 0.184)
      for (let k = 1; k < 11; k++) fine.box(iron, ...p((j + k / 11) / n, 0.591, 0.244), 0.025, 0.911, 0.025)
      if (j % 2 === 0) fine.box(0x726953, ...p(j / n, -0.046, -0.07), 0.023, 0.1, 1.784)
    }
  }
  for (const x of [-370, -345, -317, -293, -256, -232, -209, -185]) {
    const [z, y] = riceProfile(x)
    const u = x + 280,
      t = z - 166 + 0.344
    landscape.pool(x, z + 1.621)
    box(iron, u, y + 2.279, t, 0.113, 4.573, 0.116)
    box(iron, u, y + 0.34, t, 0.23, 0.83, 0.231)
    box(iron, u, y + 4.569, t, 0.364, 0.275, 0.386)
    box(0xffebbe, u, y + 4.946, t, 0.406, 0.593, 0.414, 1, 2.183)
    box(iron, u, y + 5.285, t, 0.477, 0.155, 0.47)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) fine.box(iron, u + 0.195 * a, y + 4.94, t + 0.195 * b, 0.029, 0.69, 0.028)
  }
  const escarpment = (x) => 199.5 + (x + 265.9) * 0.214
  const tops = []
  for (let j = 0; j <= 36; j++) {
    const x = -266.23 + j * 2.48
    const z = escarpment(x)
    const [edge, grade] = riceProfile(x)
    const top = Math.max(grade + 0.664, 5.312 - j * 0.0519 + Math.max(0, 6 - j) * 0.143)
    const local = x + 280,
      d = z - 166
    tops.push([
      [local, 0.765, d],
      [local, 0.765, d + 2.48],
      [local, top, d + 2.48],
      [local, top, d],
    ])
    if (j > 0) {
      const a = tops[j - 1][3],
        b = tops[j][3]
      beam(0xc6bca8, a, b, 0.635, 0.19, 0.912, 0.062, 3)
      for (const h of [0.428, 1.081]) beam(iron, [a[0], a[1] + h, a[2]], [local, top + h, d], 0.063)
      box(iron, local, top + 0.546, d, 0.089, 1.198, 0.095)
      if (j % 3 === 1 && j > 5) {
        landscape.garden(x, z - 0.994, 1.394, 0.983)
        landscape.garden(x + 1.472, z - 0.733, 0.916, 1.721)
      }
    }
    if (j % 5 === 2 && j >= 7 && j < 32) {
      landscape.tree(x, grade + 0.132, z - 1.748, 6.582 + (j % 3), 1, false)
      landscape.shade(x, z - 1.849, 4.396, 0.485)
    }
  }
  loft(0x918571, tops, 0.907, 0.014, 2.513)
  for (let i = 0; i < 6; i++) {
    const x = -331.18 + i * 8.477,
      z = 184.7 + (x + 302.8) * 0.20685 + 5.654
    landscape.tree(x, riceProfile(x)[1] + 0.242, z, 8.86 + 2.41 * Math.sin(i * 2), 1, false)
    landscape.shade(x, z, 5.471, 0.456)
  }
  for (const x of [-361, -354, -332, -312, -294, -252, -238, -214]) {
    const [z] = riceProfile(x)
    landscape.garden(x, z + 10.312, 0.888, 1.047)
  }
}

export const site = definePlace({
  plantingOrder: 3,
  id: 'rice-riverwalk', origin: [-280, 166], floor: 1.2,
}, { skin: wharf })

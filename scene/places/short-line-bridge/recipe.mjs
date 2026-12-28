import { definePlace } from '../define.mjs'
import { approaches, sides } from '../../library/spans.js'
import { shaft } from '../../library/webs.js'

function shortLine({ make }) {
  const site = make.sections()
  const { box, beam, loft, water, shadow } = site
  const iron = 0x473229,
    rust = 0x92654b,
    webbing = 0x6d4835
  const deck = 11.97,
    y = 10.8,
    b = y - 12.59,
    x = 1.69
  const piers = [-181, -163, -148, -127.25, -55.98, 42.86, 130.56, 145.7]
  for (const t of piers.slice(1, -1)) {
    if (t < -130) continue
    loft(
      0xb8a180,
      [
        shaft(water - 2, x, t, 12.54, 5.56),
        shaft(water + 3.83, x, t, 12.32, 5.47),
        shaft(b - 0.52, x, t, 10.38, 3.97),
      ],
      0.89,
      0,
      0.51,
    )
    box(0x847258, x, water + 1.37, t, 12.57, 4.59, 5.68, 0.77, 0, 0.62)
    box(0x8d765c, x, water + 3.63, t, 12.66, 0.54, 5.81)
    box(0x847764, x, b - 0.91, t, 10.68, 0.64, 4.39, 0.77)
    for (const s of sides) {
      box(0x272420, x + s * 3.7, b - 0.39, t, 1.53, 0.66, 2.21)
      box(0x624538, x + s * 3.7, b, t, 1.41, 0.29, 2.32)
      box(0x9b7f5d, x + s * 5.37, b - 1.04, t, 0.16, 0.37, 1.86)
      site.lamp(x + s * 5.49, b - 0.98, t, 0xff320b, 0.31, 9)
    }
  }
  for (let i = 1; i < piers.length; i++) {
    const a = piers[i - 1],
      z = piers[i],
      m = (a + z) / 2,
      l = z - a
    const n = [0, 0, 0, 0, 6, 8, 7, 0][i]
    for (let t = a + 0.33; t < z; t += 0.655) box(0x573f2d, x, deck - 0.319, t, 8.17, 0.33, 0.345, 0.7)
    for (const side of sides) {
      for (const c of [-1.95, 1.95]) {
        const q = x + side * 0.76 + c
        box(iron, q, y + 0.5, m, 0.27, 0.68, l)
        if (c < 0) box(0x938779, q, deck - 0.046, m, 0.149, 0.19, l)
      }
      const u = x + side * 3.8
      if (!n) {
        box(iron, u, deck + 0.31, m, 0.247, 2.73, l)
        box(webbing, u, deck + 1.77, m, 0.57, 0.19, l)
        for (let t = a + 0.5; t < z; t += 1.49) box(rust, u, deck + 0.28, t, 0.391, 2.87, 0.097)
        for (let t = a + 0.49; t < z; t += 3.74) box(iron, x, deck - 0.66, t, 7.61, 0.79, 0.26)
        continue
      }
      const opposite = x - side * 3.8
      for (const h of [y, b]) {
        box(iron, u, h, m, 0.419, 0.57, l)
        for (const d of sides) box(webbing, u, h + 0.283 * d, m, 0.64, 0.101, l)
      }
      const P = (j, h, o = 0) => [u + side * o, h, a + (l * j) / n]
      for (let j = 0; j <= n; j++) {
        const t = a + (l * j) / n
        for (const v of [b, y]) box(iron, u, v, t, 0.84, 1.18, 1.37)
        box(iron, u, (b + y) / 2, t, 0.396, y - b, 0.457)
        for (const d of sides) {
          box(webbing, u + side * 0.146, (b + y) / 2, t + d * 0.18, 0.427, y - b, 0.096)
          for (let k = 0; k < 3; k++)
            box(rust, u + 0.445 * side, b - 0.31 + k * 0.28, t + 0.41 * d, 0.123, 0.092, 0.092)
        }
        if (side < 0) {
          box(iron, x, y, t, 7.73, 0.67, 0.42)
          box(webbing, x, b, t, 7.74, 0.496, 0.361)
        }
        if (j === n) continue
        const mid = (b + y) / 2
        const leaning = j < n / 2
        const near = leaning ? j : j + 1,
          far = leaning ? j + 1 : j
        for (const d of sides) beam(webbing, P(near, y, d * 0.112), P(far, b, d * 0.112), 0.119, 0.256)
        beam(iron, P(near, b), P(j + 0.5, mid), 0.255, 0.247)
        beam(webbing, P(j + 0.5, y), P(j + 0.5, mid), 0.236, 0.216)
        box(iron, ...P(j + 0.5, mid), 0.485, 0.86, 0.72)
        if (Math.abs(j + 0.5 - n * 0.5) < 1.2) beam(iron, P(far, y), P(near, b), 0.238, 0.188)
        beam(iron, P(j, b), [opposite, b, t + l / n], 0.21, 0.217, 0.74)
        beam(iron, P(j, y), [opposite, y, t + l / n], 0.185, 0.185, 0.5)
        if (j % 2 === 0) beam(webbing, P(j, y), [opposite, b, t], 0.255, 0.199, 0.83)
      }
    }
  }
  for (const s of sides) {
    for (const t of [-127.25, 130.56]) {
      const u = x + 3.8 * s
      box(iron, u, (y + b) / 2, t, 0.68, y - b, 1.01)
      beam(iron, [u, b, t], [x - 3.8 * s, y, t], 0.31)
    }
    for (const t of [-163, -148]) {
      box(iron, x + s * 3.76, (y + water) / 2, t, 0.655, y - water, 0.86)
      beam(iron, [x + s * 3.76, water + 3, t], [x - s * 3.76, y, t], 0.25)
      beam(iron, [x + s * 3.76, water + 4, t], [x + s * 3.76, y, t === -163 ? -148 : -163], 0.25)
    }
  }
  approaches(site, -181, 145.7, deck, 8.47, () => x)
  shadow(8.41, deck)
  for (const s of sides) site.lamp(x + s * 4.18, b, -6.56, 0x21ff8f, 0.37, 14)
}

export const site = definePlace({
  id: 'short-line-bridge', origin: [4931, -1685], heading: Math.atan2(0.146, 0.989), floor: 11.97,
}, { skin: shortLine })

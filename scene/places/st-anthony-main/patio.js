import { shade, looseFurniture } from '../../library/patio.js'
import { seedRandom } from '../../library/random.js'
import { iron, steel } from '../../library/architecture.js'
import { signFrame, lettering as ink } from '../../library/ink.js'
import { mainFrame, mainPoint } from '../../geography/main-street.js'

const linen = 0xe8d3ac,
  wine = 0x9f2e28,
  pine = 0x36543a,
  oak = 0x9d6542
const face = signFrame(...mainFrame)

function rope(fine, x, z, u, v, y, n) {
  const at = (t, h) => [x + (u - x) * t, y + h, z + (v - z) * t]
  for (let i = 0; i <= n; i++) {
    fine.box(0x3e4439, ...at(i / n, 0.462), 0.074, 0.994, 0.074)
    fine.box(iron, ...at(i / n, 0.034), 0.23, 0.106, 0.226)
    fine.box(0x837454, ...at(i / n, 0.938), 0.108, 0.086, 0.106)
    if (i < n)
      for (let k = 0; k < 4; k++) {
        const knot = (j) => at((i + j * 0.25) / n, 0.84 - 0.042 * j * (4 - j))
        fine.beam(steel, knot(k), knot(k + 1), 0.035)
      }
  }
}

export function terraces(site, fine, detail, landscape, signs, height) {
  const random = seedRandom(1166)
  function lanterns(x, z, u, v, y, low, n = 16) {
    function bulb(i) {
      const t = i / n
      return [x + (u - x) * t, y - 4 * t * (1 - t) * low, z + (v - z) * t]
    }
    for (let j = 0; j < n; j++) {
      const p = bulb(j)
      fine.beam(iron, p, bulb(j + 1), 0.021)
      if (j % 2 === 0) {
        const [a, b, c] = p
        fine.box(steel, a, b - 0.06, c, 0.048, 0.14, 0.048)
        fine.lamp(a, b - 0.19, c, 0xffc578, 0.096, 5.37)
      }
    }
  }
  function deck(a, b, v, h, steps) {
    site.box(0x342b27, (a + b) / 2, h - 0.142, (v - 0.8) / 2, b - a, 0.293, v + 0.91)
    fine.box(0xbb8864, (a + b) / 2, h - 0.029, v, b - a, 0.139, 0.17)
    for (let t = 0.1; t < v; t += 0.23) fine.box(0xa17858, (a + b) / 2, h + 0.032, t, b - a, 0.052, 0.224)
    for (let i = a + 0.16; i <= b; i += 2.68) site.box(steel, i, h - 1, v - 0.32, 0.136, 1.98, 0.165)
    const rail = (l, r) => {
      if (r < l + 0.17) return
      for (let t = l; t <= r; t += 0.29) fine.box(iron, t, h + 0.53, v, 0.032, 1.09, 0.036)
      for (const y of [0.18, 0.86, 1.06]) fine.box(iron, (r + l) / 2, h + y, v, r - l, 0.046, 0.046)
    }
    let last = a
    for (const u of steps) {
      const n = Math.max(2, Math.ceil((h - height(u, v + 0.75)) / 0.162))
      for (let i = 0; i < n; i++)
        site.box(oak, u, h - 0.124 - 0.15 * i, v + 0.147 + i * 0.282, 2.12, 0.21, 0.304, 1, 0.01)
      for (const d of [-1.04, 1.04]) {
        fine.beam(iron, [u + d, h + 1, v], [u + d, h + 1 - 0.15 * n, v + 0.282 * n], 0.059)
        fine.box(iron, u + d, h + 0.5 - 0.15 * n, v + 0.282 * n, 0.069, 1, 0.068)
      }
      rail(last, u - 1.04)
      last = u + 1.04
    }
    rail(last, b)
    for (const u of [a, b])
      for (const h1 of [0.31, 0.76, 1.051]) fine.box(iron, u, h + h1, v / 2, 0.069, 0.062, v + 0.02)
  }
  deck(-125.96, -108.08, 4.35, 4.52, [-123.96, -110.34])
  deck(-93.86, -61.56, 4.26, 4.03, [-90.45, -69.48])
  for (const [x0, count, v, z, step, cloth, r] of [
    [-195.83, 6, 2.48, 0, 2.45, wine, 1.23],
    [-160.72, 4, 2.37, 0, 2.52, pine, 1.28],
    [-149, 6, 2.21, 0, 3.36, wine, 1.61],
    [-121.24, 4, 2.42, 4.59, 2.89, pine, 1.31],
    [-87.88, 6, 2.43, 4.08, 2.94, linen, 1.45],
    [-66.75, 2, 2.45, 4.08, 3.11, wine, 1.51],
  ]) {
    for (let j = 0; j < count; j++) {
      const x = x0 + j * step,
        h = z || height(x, v)
      looseFurniture(fine, detail, x, v, h, random() * 0.62 - 0.31)
      if (x < -154 || x > -88 || j % 2 === 1) shade(site, fine, x, h, v, r, j % 4 === 2 ? linen : cloth)
      const p = mainPoint(x, v)
      landscape.shade(p.x, p.z, 1.82, 0.58)
      if (!j) landscape.pool(p.x, p.z, 0.58)
    }
    if (!z)
      rope(fine, x0 - 0.97, v + 1.57, x0 + count * step - 1.23, v + 1.57, height(x0, v + 1.57), count + 1)
  }
  for (let i = 0; i < 3; i++) {
    const x = -146.5 + i * 7.94
    for (const v of [-5.8, -10.93, -16.08]) {
      shade(site, fine, x, height(x, v), v, 1.76, i === 2 ? pine : wine)
      looseFurniture(fine, detail, x, v, height(x, v), 0.22)
    }
    lanterns(-151.08, -5.4 - i * 6, -125.81, -3.5 - i * 6, 8.75, 0.93, 34)
    const p = mainPoint(x, -8)
    landscape.pool(p.x, p.z, 0.92)
  }
  for (const [a, b, h] of [
    [-125, -109, 8.24],
    [-92, -62, 7.89],
    [-195, -180, 8.12],
    [-162, -151, 8.04],
  ]) {
    const n = Math.ceil((b - a) / 8.2)
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n
      fine.box(iron, x, h - 1.92, 4.17, 0.073, 4.18, 0.083)
      if (i < n) lanterns(x, 4.17, x + (b - a) / n, 4.17, h, 0.435)
    }
  }
  const board = signs.stamp('cafe-board', 125, 192, (ctx, w, h) => {
    ctx.fillStyle = '#192826'
    ctx.fillRect(0, 0, w, h)
    ink(ctx, 'PATIO', 63, 36, 94, 25, '#e5bb69')
    ink(ctx, 'OPEN', 63, 74, 79, 21, '#fff2da')
    for (let i = 0; i < 3; i++)
      ink(ctx, ['COFFEE', 'LUNCH', 'DINNER'][i], 63, 113 + 23 * i, 74, 12, '#d6debd', 500)
  })
  for (const u of [-197.1, -151.64, -109, -72.28]) {
    const v = 5.42,
      y = height(u, v)
    for (const d of [-1, 1]) {
      fine.beam(0x775543, [u + d * 0.28, y, v], [u, y + 1.21, v], 0.768, 0.079)
      const panel = (center, right, up, glow) => {
        const [, , sin, cos] = mainFrame
        board(center, right, [-cos * 0.238 * d, up[1], sin * 0.238 * d], glow)
      }
      face(panel, [u + 0.181 * d, y + 0.637, v], 0.673, 1.03, d, 0, 0.11)
    }
  }
}

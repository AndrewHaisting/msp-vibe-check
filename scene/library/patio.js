import { plane } from './profiles.js'
import { edges, ring } from './craft.js'
import { iron, steel } from './architecture.js'

const oak = 0x9d6542

export function shade(site, fine, x, y, v, r, tint) {
  const circle = ring(8, r, r, 0.2244)
  fine.box(steel, x, y + 1.335, v, 0.058, 2.67, 0.058)
  fine.box(oak, x, y + 0.1, v, 0.42, 0.16, 0.42)
  fine.box(iron, x, y + 2.666, v, 0.106, 0.159, 0.106)
  const peak = [x, y + 2.623, v]
  edges(circle, ([a, b], [c, d], i) => {
    const p = [x + a, y + 2.16, v + b],
      q = [x + c, y + 2.16, v + d]
    const l = [x + a, y + 2.02, v + b],
      m = [x + c, y + 2.02, v + d]
    const k = i % 2 ? 1.18 : 1.05
    site.panel(tint, [q, p, peak], k, 0.043)
    site.panel(tint, [p, q, peak], 0.7, 0.15)
    site.panel(tint, [l, p, q, m], k, 0.062)
    fine.beam(oak, p, peak, 0.036)
    fine.beam(oak, [x, y + 1.93, v], [x + a * 0.48, y + 2.39, v + b * 0.48], 0.027)
  })
}
export function looseFurniture(site, detail, x, v, h, angle) {
  const point = plane(x, v, Math.sin(angle), Math.cos(angle))
  site.box(iron, x, h + 0.38, v, 0.086, 0.76, 0.086)
  detail.box(iron, x, h + 0.044, v, 0.437, 0.072, 0.43)
  site.box(oak, x, h + 0.785, v, 0.946, 0.085, 0.832, 1.07, 0.026)
  for (let j = -2; j <= 2; j++) detail.box(0xaf8059, x, h + 0.839, v + 0.162 * j, 0.928, 0.033, 0.15)
  detail.box(0xe6e0c8, x + 0.243, h + 0.935, v + 0.12, 0.093, 0.155, 0.09, 1, 0.29)
  detail.box(0xddbe83, x + 0.243, h + 1.029, v + 0.12, 0.058, 0.039, 0.06, 0.64, 1.14)
  for (const d of [-1, 1]) {
    const z = d * 0.727
    const edge = z + 0.2 * d
    const bar = (side, y, w, k) =>
      detail.beam(side, point(-0.223, y + h, edge), point(0.223, y + h, edge), w, k)
    detail.beam(iron, point(-0.243, h + 0.45, z), point(0.243, h + 0.45, z), 0.44, 0.061)
    for (const b of [-0.208, 0.208]) {
      detail.beam(iron, point(b, h - 0.06, z - 0.226 * d), point(b, h + 0.457, z - 0.168 * d), 0.039)
      detail.beam(steel, point(b, h - 0.06, edge), point(b, h + 0.937, edge + 0.039 * d), 0.042)
    }
    bar(iron, 0.917, 0.095, 0.061)
    bar(0x625448, 0.77, 0.065, 0.164)
  }
}

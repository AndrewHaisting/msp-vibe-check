import { seedRandom } from '../model.js'
import { rectangle, plane } from './fabrication.js'

export const limestone = 0xc4b69f,
  ochre = 0xac8a65,
  steel = 0x3e3733,
  iron = 0x413e40,
  metal = 0x777571
export function architecture(site, fine, seed) {
  const random = seedRandom(seed)
  function block(l, r, a, b, y, top, color = limestone, course = 0.32, light = 1) {
    site.box(
      color,
      (l + r) / 2,
      (top + y) / 2,
      (a + b) / 2,
      r - l,
      top - y,
      b - a,
      light,
      0,
      course ? 2 + course : 0,
    )
  }
  function cap(l, r, a, b, y, tint = 0x776e63, edge = 0xb3a490) {
    block(l - 0.11, r + 0.11, a - 0.11, b + 0.11, y - 0.18, y + 0.08, edge, 0)
    block(l + 0.28, r - 0.28, a + 0.28, b - 0.28, y, y + 0.11, tint, 0, 0.86)
    for (const z of [a, b]) site.box(edge, (l + r) / 2, y + 0.27, z, r - l, 0.51, 0.32)
    for (const x of [l, r]) site.box(edge, x, y + 0.27, (a + b) / 2, 0.32, 0.51, b - a)
  }
  function windows(
    map,
    length,
    y,
    cols,
    rows,
    pitch,
    { width = 0.58, height = 0.63, lit = 0.23, tint = 0x455058, panes = 3, sills = false, glow = 1 } = {},
  ) {
    const step = length / cols
    const w = step * width,
      h = pitch * height
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const bright = random() < lit
        const u = step * (i - (cols - 1) / 2),
          v = y + pitch * j
        const shade = random()
        const paint = bright ? (random() < 0.72 ? 0xf8c686 : 0xc3cdc8) : tint
        rectangle(site, map, 0x1e1a1b, u, v, w + 0.18, h + 0.19, 0.04, 0.44)
        rectangle(
          site,
          map,
          paint,
          u,
          v,
          w,
          h,
          0.056,
          bright ? 0.15 + 0.18 * shade : 0.49 + 0.66 * shade,
          bright ? (0.32 + shade) * glow : 0,
          -panes,
        )
        if (sills)
          fine.beam(
            0xb3a697,
            map(u - w / 2 - 0.19, v - h / 2 - 0.12, 0.084),
            map(u + w / 2 + 0.19, v - h / 2 - 0.12, 0.084),
            0.32,
            0.115,
            0.86,
          )
      }
  }
  function front(l, r, a, ...rest) {
    windows(plane((l + r) / 2, a, 0, -1), r - l, ...rest)
  }
  function flank(x, a, b, sign, ...rest) {
    windows(plane(x, (a + b) / 2, sign, 0), b - a, ...rest)
  }
  return { block, cap, windows, front, flank, random }
}

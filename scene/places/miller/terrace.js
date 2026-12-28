import * as M from '../../library/mason.js'
import { strand } from '../../library/bistro.mjs'

const coal = 0x28272b
export function terrace({ make, letters }) {
  make.box(M.WOOD, -34.73, -14.66, 9.6, 11.2, 0.03, 5.53, 0x927758, 35, 32)
  for (let i = 0; i < 8; i++) {
    const x = -34.73 - i * 0.3,
      y = 11.2 - i * 0.175
    make.box(M.STEEL, x - 0.3, x, y - 0.06, y, 2.1, 3.85, 0x77787a, i, 53)
  }
  for (const z of [2.14, 3.81]) {
    for (const h of [-0.086, 1.05])
      make.beam(M.STEEL, [-34.86, 11.2 + h, z], [-37.2, 9.86 + h, z], 0.048, h < 0 ? 0.18 : 0.048, coal)
    for (let j = 0; j < 3; j++)
      make.box(M.STEEL, -34.89 - 1.17 * j, -34.84 - 1.17 * j, 11.04 - 0.67 * j, 12.25 - 0.67 * j, z - 0.025, z + 0.025, coal)
  }
  for (let j = 0; j < 9; j++) {
    const y = 9.77 + 0.158 * j
    make.box(M.STEEL, -34.73, -14.66, y, y + 0.148, 5.53, 5.57, 0x8d959a, 28, 21)
  }
  for (let i = 0; i < 5; i++) {
    const x = -34.61 + i * 4.96
    make.box(M.STEEL, x - 0.057, x + 0.057, 11.2, 14.64, 5.35, 5.46, coal)
    make.box(M.STEEL, x - 0.054, x + 0.054, 14.53, 14.67, 0.09, 5.59, coal)
  }
  for (const z of [1.22, 2.61, 4.04, 5.42]) {
    make.box(M.STEEL, -34.74, -14.66, 14.49, 14.61, z - 0.046, z + 0.046, coal)
  }
  for (let i = 0; i < 14; i++) {
    const x = -34 + i * 1.43
    strand(make, [x, 14.52, 0.24], [x, 14.52, 5.42], 0.17, 8)
  }
  for (let i = 0; i <= 16; i++) {
    const x = -34.61 + i * 1.24
    make.box(M.STEEL, x - 0.026, x + 0.026, 11.2, 12.26, 5.33, 5.39, coal)
  }
  for (let i = 0; i < 7; i++) {
    const y = 11.35 + 0.15 * i
    make.box(M.STEEL, -34.61, -14.77, y, y + (i === 6 ? 0.061 : 0.011), 5.34, 5.38, coal)
  }
  for (let i = 0; i < 6; i++) {
    const x = -33 + i * 3.2
    make.box(M.WOOD, x - 0.48, x + 0.48, 12.15, 12.23, 2.84, 3.77, 0xb68046, i, 33)
    make.drum(M.STEEL, x, 11.2, 12.15, 3.31, 0.062, coal, 10)
    make.drum(M.STEEL, x, 11.2, 11.24, 3.31, 0.34, coal, 12)
    for (const u of [-0.87, 0.87]) {
      make.drum(M.WOOD, x + u, 11.86, 11.93, 3.31, 0.21, 0xb77936, 14)
      for (const a of [-0.12, 0.12])
        for (const b of [-0.12, 0.12])
          make.beam(M.STEEL, [x + u + a * 1.4, 11.2, 3.31 + b * 1.4], [x + u + a, 11.86, 3.31 + b], 0.026, 0.026, coal)
    }
  }
  for (const x of [-34.61, -14.77]) {
    make.box(M.STEEL, x - 0.31, x + 0.31, 11.95, 14.57, 5.49, 5.6, coal)
    letters.write('HEADFLYER', [x, 13.26, 5.615], [0, -1, 0], [1, 0, 0], 2.29, 0.32, 0xf6f1df, { weight: 700 })
  }
}

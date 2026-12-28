import * as M from '../../library/mason.js'
import { random } from '../../library/plants.js'

const beds = [
  [-14.7, -5.3],
  [-1.4, 3.5],
]
const cement = 0xada69d

export function approach({ make, light }) {
  make.box(M.ASPHALT, -38.55, 14.5, 8.2, 9.69, -48.1, 30, 0x595654, 74, 50)
  make.box(M.CONCRETE, -38.55, 4.5, 9.68, 9.8, -0.3, 8.1, cement, 14, 51)
  make.box(M.ASPHALT, -38.55, 4.5, 9.68, 9.8, 8.1, 11.48, 0x474342, 31, 52)
  make.box(M.CONCRETE, -38.55, 14.5, 9.68, 9.8, 11.48, 14.4, cement, 14, 51)
  for (const [x, u] of beds) {
    make.box(M.SOIL, x, u, 9.79, 9.85, 0.38, 7.5, 0x795136, 17, 43)
    for (const a of [x, u]) make.box(M.STEEL, a - 0.014, a + 0.014, 9.8, 9.875, 0.38, 7.54, 0x4f4336)
    make.box(M.STEEL, x, u, 9.8, 9.875, 7.5, 7.54, 0x4f4336)
  }
  for (let i = 0; i < 4; i++) {
    const x = -19.5 + i * 1.04
    const path = [
      [x - 0.32, 9.8, 6.9],
      [x - 0.32, 10.49, 6.9],
    ]
    for (let j = 0; j <= 10; j++) {
      const angle = (j * Math.PI) / 10
      path.push([x - 0.32 * Math.cos(angle), 10.5 + 0.32 * Math.sin(angle), 6.9])
    }
    path.push([x + 0.32, 9.8, 6.9])
    make.tube(M.STEEL, path, 0.026, 0x36393a, 8, i, 36)
    for (const u of [x - 0.32, x + 0.32]) make.drum(M.STEEL, u, 9.8, 9.83, 6.9, 0.084, 0x454340, 12)
  }
  for (let x = -38.5; x < 14.5; x += 1.82) {
    make.box(M.PLAIN, x, x + 0.014, 9.796, 9.809, 11.48, 14.4, 0x5b554f)
    if (x < 4.4) make.box(M.PLAIN, x, x + 0.014, 9.796, 9.809, 5.56, 8.1, 0x5b554f)
  }
  for (const x of [-36, -1.07]) {
    make.drum(M.STEEL, x, 9.8, 10.34, 13.72, 0.17, 0x303332, 12)
    make.drum(M.STEEL, x, 10.34, 16.6, 13.72, 0.08, 0x474740, 10)
    make.tube(
      M.STEEL,
      [
        [x, 15.84, 13.72],
        [x, 16.53, 14.32],
        [x, 16.87, 15.21],
        [x, 16.87, 16.34],
      ],
      0.047,
      0x64655f,
      8,
    )
    make.box(M.STEEL, x - 0.2, x + 0.2, 16.7, 16.94, 16.01, 16.76, 0x51534d)
    make.box(M.GLOW, x - 0.16, x + 0.16, 16.69, 16.71, 16.13, 16.69, 0xffecbd, 4, 74)
    light.lamp([x, 16.59, 16.4], 0xffdfa4, 37, 14, [0, -1, 0.18], 0.14)
  }
}

export function lane({ make }) {
  for (const z of [22.38, 22.64]) make.box(M.PAINT, -38.55, 14.5, 9.69, 9.705, z, z + 0.112, 0xffc43e, 23, 15)
  for (let x = -37; x < 13; x += 9)
    for (const z of [18.53, 26.5]) make.box(M.PAINT, x, x + 2.8, 9.69, 9.705, z, z + 0.107, 0xf2ead9, 44, 25)
  for (let z = -45; z < 0; z += 2.86) make.box(M.PAINT, 4.5, 9.6, 9.69, 9.706, z, z + 0.1, 0xeee8ce, 7, 31)
}

export function garden({ make }) {
  const roll = random(861)
  for (const [x, z, h] of [
    [-11.97, 5.7, 8.4],
    [1.98, 5.54, 6.8],
  ])
    make.place('broadleaf', [x, 9.76, z], h, Math.round(31 + x), 1.04)
  for (const [x, u] of beds) {
    for (let i = 0; i < 77; i++) {
      const a = x + 0.38 + (u - x - 0.76) * roll(),
        z = 0.95 + 6.13 * roll()
      const shrub = i % 9 === 0
      make.place(shrub ? 'shrub' : 'grass', [a, 9.82, z], shrub ? 0.57 : 0.33 + roll() * 0.32, i)
    }
  }
}

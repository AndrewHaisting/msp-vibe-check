import { definePlace } from '../define.mjs'
import { terrainHeight as ground } from '../../geography/heights.mjs'

const sides = [-1, 1]

function playground({ make, landscape }) {
  const site = make.sections({ survey: [0, 0] })
  for (const [x, z] of [
    [-660, -23],
    [-646, -12],
  ]) {
    const y = ground(x, z)
    const timber = 0x887a64,
      metal = 0xb1b4b1
    for (const i of [-1, 0, 1]) {
      for (const s of sides) {
        site.box(timber, x + i * 2, y + 1.51, z + s * 0.88, 0.187, 3.34, 0.19)
        site.box(0x54493e, x + i * 2, y + 3.17, z + s * 0.88, 0.19, 0.11, 0.19)
        for (const h of [1.42, 2.47, 2.94])
          site.box(timber, x + i * 2, y + h, z + s * 0.884, 1.97, 0.158, 0.136)
      }
      for (let j = 0; j < 5; j++) site.box(timber, x + i * 2 - 0.8 + 0.4 * j, y + 1.51, z, 0.385, 0.071, 1.72)
    }
    for (let j = 0; j < 6; j++) site.box(metal, x - 2, y + 0.27 + j * 0.233, z, 0.073, 0.063, 1.77)
    for (const s of sides)
      site.beam(timber, [x + 2, y + 1.57, z + 0.5 * s], [x + 5.1, y + 0.31, z + 0.5 * s], 0.087, 0.24)
    site.beam(metal, [x + 2, y + 1.58, z], [x + 5.1, y + 0.29, z], 0.94, 0.084)
    site.box(metal, x + 5.39, y + 0.29, z, 0.7, 0.11, 1.03)
    landscape.shade(x + 1, z - 1.8, 5.8, 0.94)
  }
}

export const site = definePlace({
  id: 'boom-playground', origin: [-653, -18], floor: 3.4,
}, { skin: playground })

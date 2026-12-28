import { definePlace } from '../define.mjs'
import { deckSections, streetGrade as yRoad } from '../../geography/rail-bed.js'
import { sides } from '../../library/spans.js'
import { web } from '../../library/webs.js'
import { steel } from '../../library/island-rail.mjs'

function overpass({ make }) {
  const { box, beam, loft, lamp } = make.sections()
  for (const [left, right, rise] of [[-6.68, -4.29, .163], [-4.29, 4.29, .026], [4.29, 6.68, .163]]) {
    const row = t => [left, right].map(u => [-216 + t, yRoad(t) + rise, -102.56 + t * .006 + u])
    make.deck(deckSections.map(row), { above: 11.85 })
    make.deck([-20, -12, -9.07].map(row), { solid: true })
    make.deck([11.55, 12, 22].map(row), { solid: true })
  }
  const y = yRoad
  const road = (u, h, t) => [u, y(t) + h, t]
  for (let i = 1; i < deckSections.length; i++) {
    const a = deckSections[i - 1],
      b = deckSections[i]
    beam(0x655e59, road(0, -0.282, a), road(0, -0.282, b), 13.36, 0.465, 0.72)
    for (const k of sides) beam(0xb5afa4, road(k * 5.495, -0.119, a), road(k * 5.495, -0.119, b), 2.334, 0.45)
  }
  for (let i = -3; i <= 3; i++)
    beam(0x938677, road(i * 1.98, -0.572, -11), road(i * 1.98, -0.572, 14), 0.49, 0.648, 0.749)
  for (const k of sides) {
    const u = k * 6.42
    const t = k === -1 ? -9.98 : 12.46
    const edge = k === -1 ? -20 : 22
    const section = (t) => web(t, 0, 5, y(t) - 0.4, 13.15)
    loft(0x857563, [section(t), section(edge)], 0.87, 0, 0.515)
    box(0xbdb4a3, 0, y(t) - 1.22, t, 13.73, 1.21, 1.77)
    for (let i = 1; i < deckSections.length; i++) {
      const a = deckSections[i - 1],
        b = deckSections[i]
      beam(0xb9ae99, road(u, 0.134, a), road(u, 0.134, b), 0.437, 0.984, 0.872, 0, 3)
      for (const h of [0.646, 0.731, 1.186, 1.26])
        beam(steel, road(u, h, a), road(u, h, b), 0.094, h === 1.26 ? 0.083 : 0.048)
    }
    for (let j = 0; j <= 80; j++) {
      const z = -20 + (42 * j) / 80
      box(steel, ...road(u, 0.92, z), j % 5 ? 0.049 : 0.139, 0.61, j % 5 ? 0.05 : 0.138)
      if (j % 5) continue
      box(0x373635, ...road(u, 1.343, z), 0.212, 0.086, 0.221)
      box(0x373635, ...road(u, 0.678, z), 0.197, 0.133, 0.189)
    }
    for (const t of [-11.1, 15.4]) {
      box(0x373635, ...road(u - 0.53 * k, 2.64, t), 0.152, 5.02, 0.153)
      box(0x383737, ...road(u - 0.53 * k, 0.72, t), 0.325, 1.33, 0.325)
      const pole = u - 0.53 * k
      for (const d of sides) {
        box(0x36342e, ...road(pole + 0.187 * d, 5.221, t), 0.056, 0.478, 0.222)
        box(0x495454, ...road(pole, 1.52 + d * 0.081, t), 0.34, 0.052, 0.36)
      }
      box(0x36342e, ...road(pole, 4.942, t), 0.42, 0.121, 0.464)
      lamp(...road(pole, 5.24, t), 0xffdf9c, 0.428, 8)
      box(0x36342e, ...road(u - 0.53 * k, 5.462, t), 0.56, 0.142, 0.56)
    }
  }
}

export const site = definePlace({
  id: 'nicollet-street-bridge', origin: [-216, -102.56], heading: Math.atan2(1, .006), floor: yRoad(0),
}, { skin: overpass })

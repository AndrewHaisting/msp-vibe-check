import { definePlace } from '../define.mjs'
import { sides } from '../../library/spans.js'
import { fallsFrame, fallsGrid, universityAt, universityStart, universityEnd } from '../../geography/interstate-35w.js'

const pearl = 0xd9d9d2,
  metal = 0xb7b9b7,
  baseStone = 0xab9e8b

function universityAvenue({ make, landscape }) {
  const site = make.sections({ survey: fallsFrame })
  const fine = make.sections({ survey: fallsFrame, range: 323 })
  const a = universityAt(universityStart),
    b = universityAt(universityEnd)
  const p = (u, h = 0) => a.point(u, h)
  const q = (u, h = 0) => b.point(u, h)
  const floors = (left, right, h = 0) =>
    make.deck([a, b].map(({ world }) => [world(left, h), world(right, h)]))
  floors(-7.678, 7.678)
  landscape.clear(a, b, 11.592)
  site.beam(0x6a6561, p(0, -0.271), q(0, -0.271), 20.94, 0.537, 0.951)
  for (let j = -4; j <= 4; j++) {
    const u = j * 2.277
    site.beam(0x737d7c, p(u, -1.061), q(u, -1.061), 0.268, 1.064, 0.721)
    site.beam(0x727777, p(u, -1.598), q(u, -1.598), 0.61, 0.117, 0.732)
  }
  for (const side of sides) {
    const wall = side * 10.218
    floors(7.678 * side, 10.431 * side, 0.146)
    site.beam(0xb9ae9e, p(9.052 * side, 0.057), q(9.052 * side, 0.057), 2.761, 0.18, 0.964)
    site.beam(0xc2b6a4, p(wall, -0.117), q(wall, -0.117), 0.512, 1.426, 0.981, 0, 3.25)
    for (const h of [0.732, 1.078]) site.beam(metal, p(wall, h), q(wall, h), 0.091, 0.103)
    for (let u = universityStart; u <= universityEnd; u += 2.403) {
      const { point } = universityAt(u)
      fine.beam(metal, point(wall, 0.526), point(wall, 1.088), 0.071)
    }
    site.beam(0xd8d4c6, p(side * 5.972, 0.006), q(side * 5.972, 0.006), 0.139, 0.012)
  }
  for (let u = universityStart + 1; u < universityEnd - 3; u += 10.18)
    site.beam(0xe4d9cd, universityAt(u).point(0, 0.006), universityAt(u + 3.04).point(0, 0.006), 0.13, 0.015)
  for (const { point } of [a, b]) {
    site.beam(baseStone, point(-10.664, -5.127), point(10.664, -5.127), 1.095, 9.627, 0.794, 0, 0.482)
    site.beam(pearl, point(-10.683, -1.815), point(10.683, -1.815), 1.372, 0.765, 0.897)
  }
  const { point } = universityAt(7.04)
  for (const d of [-7.67, 0, 7.67])
    site.beam(0xb0aa9f, point(d, -8.6), point(d, -1.963), 1.332, 1.476, 0.781, 0, 3.25)
  site.beam(pearl, point(-10.382, -1.893), point(10.382, -1.893), 1.564, 0.731, 0.822, 0, 3.25)
}

export const site = definePlace({
  id: 'university-avenue-overpass', origin: fallsGrid.forward(0, -416),
  heading: Math.atan2(fallsFrame[2], fallsFrame[3]), floor: universityAt(0).point(0)[1],
}, { skin: universityAvenue })

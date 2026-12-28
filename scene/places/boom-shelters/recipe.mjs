import { definePlace } from '../define.mjs'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { edges, shell } from '../../library/craft.js'

const cream = 0xede9d8
const brick = 0x945c41
const iron = 0x24443d
const soot = 0x312f30
const sides = [-1, 1]

const pavilion = [
  [-2.16, -6.04],
  [2.16, -6.04],
  [4.51, -2.26],
  [4.51, 2.26],
  [2.16, 6.04],
  [-2.16, 6.04],
  [-4.51, 2.26],
  [-4.51, -2.26],
]
function shelter(make, landscape, x, z, angle, house = false) {
  const y = ground(x, z)
  const survey = [x, z, Math.sin(angle), Math.cos(angle)]
  const site = make.sections({ survey })
  const detail = make.sections({ survey, range: 142 })
  const course = shell(site, pavilion)
  course(0xb4ab9a, y - 0.52, 0.62, 1.08, 1.08, 0.55)
  if (house) {
    course(brick, y + 0.1, 2.9, 1, 1, 0.92, 0.101)
    for (const side of sides) {
      site.box(iron, side * 4.53, y + 1.21, 0, 0.11, 2.31, 1.34)
      site.box(cream, side * 4.62, y + 2.49, 0, 0.21, 0.23, 1.83)
    }
  } else {
    site.box(brick, 0, y + 3.42, 0, 1.74, 6.78, 1.67, 0.92, 0, 0.097)
    site.box(0xb6957c, 0, y + 6.85, 0, 1.89, 0.17, 1.81)
    site.box(soot, 0, y + 6.46, 0, 1.78, 0.285, 1.71)
    for (const s of sides) {
      detail.box(soot, 0.878 * s, y + 1.29, 0, 0.06, 0.87, 1.18)
      detail.box(soot, 0, y + 1.29, 0.85 * s, 1.21, 0.87, 0.05)
    }
  }
  edges(pavilion, ([a, b], [c, d]) => {
    site.box(brick, a * 0.94, y + 1.54, b * 0.94, 0.61, 3.02, 0.61, 0.97, 0, 0.105)
    detail.box(0xc6ae90, a * 0.94, y + 0.245, b * 0.94, 0.677, 0.32, 0.677)
    detail.beam(0x453327, [a * 0.94, y + 2.96, b * 0.94], [c * 0.94, y + 2.96, d * 0.94], 0.21, 0.24)
    detail.beam(0x825337, [a * 0.96, y + 2.99, b * 0.96], [0, y + 5.22, 0], 0.217, 0.2)
    detail.beam(0x594432, [a * 1.12, y + 3.31, b * 1.12], [a * 0.12, y + 5.53, b * 0.12], 0.101)
    for (let i = 1; i < 6; i++) {
      const u = a + ((c - a) * i) / 6,
        v = b + ((d - b) * i) / 6
      detail.beam(0x6d4731, [u * 1.116, y + 3.1, v * 1.116], [u * 0.79, y + 3.79, v * 0.79], 0.083, 0.147)
    }
  })
  course(0x493428, y + 3.06, 0.15, 1.116)
  course(0xbda786, y + 3.21, 0.09, 1.121)
  course(0x645442, y + 3.3, 2.23, 1.135, 0.11)
  for (let j = 0; j < 12; j++) {
    const k = j / 12
    edges(pavilion, ([a, b], [c, d]) => {
      const r = 1.14 - 1.024 * k,
        h = y + 3.3 + 2.23 * k
      detail.beam(0x4e4338, [a * r, h, b * r], [c * r, h, d * r], 0.056, 0.031)
    })
  }
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      landscape.shade(x + 3.6 + i, z - 6.3 + j, 1.86, 0.41)
    }
  landscape.shade(x, z, 8.3, 1)
  landscape.shade(x + 2.85, z - 4.7, 8.2, 0.91)
}

function picnic({ make, landscape }) {
  shelter(make, landscape, -849.7, 52.2, -0.132)
  shelter(make, landscape, -864.4, 10.5, -0.112)
  shelter(make, landscape, -804.2, -40.2, 1.454)
  shelter(make, landscape, -902, 3.66, 1.31, true)
}

export const site = definePlace({
  id: 'boom-shelters', origin: [-849.7, 10.5], floor: 2.9,
}, { skin: picnic })

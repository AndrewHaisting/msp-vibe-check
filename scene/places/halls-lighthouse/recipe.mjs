import { definePlace } from '../define.mjs'
import { edges, guard, ring, shell } from '../../library/craft.js'

const cream = 0xede9d8
const bronze = 0x38433f
const iron = 0x24443d
const soot = 0x312f30

function beacon({ make, landscape }) {
  const x = -1002,
    z = 156.5
  const site = make.sections()
  const detail = make.sections({ range: 270 })
  const plan = ring(6, 1, 1, 0.37)
  const course = shell(site, plan)
  course(0x89705b, -0.72, 3.01, 6.53, 6.25, 0.83, 0.32)
  course(0xc1ac8b, 2.29, 0.21, 6.34)
  guard(detail, plan, 2.5, 6.12, iron)
  course(0x8e7a65, 2.49, 2.91, 1.8, 1.67, 1, 0.267)
  course(cream, 5.39, 0.16, 1.8)
  course(cream, 5.55, 2.78, 1.55, 1.397)
  course(0x155584, 8.33, 1.31, 1.397, 1.325)
  course(cream, 9.64, 2.11, 1.325, 1.208)
  course(cream, 11.75, 0.23, 1.55)
  course(soot, 11.98, 0.16, 1.62)
  guard(detail, plan, 12.14, 1.53, soot, 0.127)
  edges(plan, ([a, b], [c, d], i) => {
    const u = (a + c) * 0.5,
      v = (b + d) * 0.5
    site.box(bronze, a * 1.24, 13.07, b * 1.24, 0.097, 1.98, 0.097)
    site.box(cream, a * 1.29, 11.59, b * 1.29, 0.192, 0.42, 0.192)
    if (i === 5) {
      const lintel = (k, h) => [u * 1.8 + (c - a) * k, h, v * 1.8 + (d - b) * k]
      detail.beam(soot, lintel(-0.38, 3.5), lintel(0.38, 3.5), 0.105, 2.05)
      for (let j = -4; j <= 4; j++)
        detail.box(soot, ...lintel(0.083 * j, 4.45), 0.12, 0.13 + 0.53 * Math.sqrt(1 - (j / 4.5) ** 2), 0.12)
    }
    const badge = (angle, r, offset) => [
      u * offset + (c - a) * r * Math.cos(angle),
      8.985 + r * Math.sin(angle),
      v * offset + (d - b) * r * Math.cos(angle),
    ]
    for (let j = 0; j < 16; j++) {
      const theta = (j * Math.PI) / 8
      detail.beam(cream, badge(theta, 0.398, 1.396), badge(theta + 0.395, 0.398, 1.396), 0.051)
      if (j % 2 === 0) detail.beam(iron, badge(theta, 0.145, 1.41), badge(theta, 0.31, 1.41), 0.128)
    }
    detail.beam(cream, badge(0, 0.334, 1.45), badge(Math.PI, 0.334, 1.45), 0.046, 0.074)
  })
  course(soot, 13.98, 0.18, 1.64)
  course(0x49635b, 14.16, 0.46, 1.65, 0.155)
  site.box(bronze, 0, 14.68, 0, 0.102, 0.38, 0.102)
  site.box(0xffefbb, 0, 13.57, 0, 0.34, 0.79, 0.34, 1, 13)
  site.box(soot, 0, 13.09, 0, 0.43, 0.17, 0.43)
  for (let i = 0; i < 23; i++) landscape.shade(x + i * 0.53, z - i * 0.94, 2.46, 0.53)
  landscape.shade(x, z, 6.6, 0.94)
}

export const site = definePlace({
  id: 'halls-lighthouse', origin: [-1002, 156.5], floor: 1.18,
}, { skin: beacon })

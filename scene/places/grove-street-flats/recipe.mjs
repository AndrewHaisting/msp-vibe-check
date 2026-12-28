import { definePlace } from '../define.mjs'
import { groveFrame, groveGrade } from '../../geography/island-yards.js'
import { project } from '../../geography/alignment.js'
import { plane } from '../../library/profiles.js'
import { architecture } from '../../library/architecture.js'
import { both, iron, patio, ink, stone, sill, clear, light, clipped, opening, round } from '../../library/terrace.js'

function steps(site, fine, x, y, landscape, deck) {
  const custom = groveGrade(x)
  const n = 11,
    w = 0.948,
    d = 0.286
  const path = []
  for (let j = 0; j <= n; j++) {
    const high = y - ((y - custom) * j) / n
    const z = 10.044 + j * d
    site.box(0x747167, x, high - 1.551, z, 1.916, 3.102, d + 0.003, 0.891, 0, 3)
    fine.box(0x928c77, x, high - 0.033, z + 0.13, 1.961, 0.079, 0.086)
    path.push([x - w, x + w].map((u) => orientPoint(u, high, z)))
  }
  deck(path)
  function orientPoint(u, v, z) {
    const [a, b] = project(groveFrame).forward(u, z)
    return [a, v, b]
  }
  site.box(patio, x, y - 0.171, 9.024, 2.389, 0.346, 2.202, 0.897)
  site.box(iron, x, y + 2.79, 9.093, 2.646, 0.245, 2.51, 0.876, 0.03)
  site.box(0x647368, x, y + 2.946, 9.081, 2.812, 0.083, 2.583)
  for (const s of both) {
    const u = x + 1.037 * s
    site.box(patio, u, (y + 2.746 + custom) / 2, 9.877, 0.17, y + 2.971 - custom, 0.176)
    fine.box(iron, u, y + 0.364, 9.877, 0.231, 0.725, 0.236)
    fine.box(patio, u, y + 2.576, 9.877, 0.304, 0.178, 0.302)
    site.box(patio, u, custom + 0.436, 13.216, 0.149, 1.117, 0.143)
    for (const k of [0.153, 0.923]) {
      site.beam(patio, [u, y + k, 8.331], [u, y + k, 10.02], 0.08)
      site.beam(patio, [u, y + k, 10], [u, custom + k, 13.191], 0.08)
    }
    for (let i = 1; i < 17; i++)
      fine.box(patio, u, y + 0.534 - ((y - custom) * i) / 17, 10 + (i * 3.175) / 17, 0.031, 0.804, 0.042)
    for (let i = 0; i < 8; i++) fine.box(patio, u, y + 0.534, 8.45 + 0.177 * i, 0.032, 0.831, 0.039)
    const [a, b] = project(groveFrame).forward(x + s * 1.829, 11.659)
    landscape.tree(a, custom, b, 1.554, 1.264, true)
    landscape.shade(a, b, 2.771, 0.651)
  }
  for (let j = 0; j < 10; j++) fine.box(iron, x - 1.127 + 0.251 * j, y + 2.563, 10.223, 0.091, 0.196, 0.143)
  fine.box(0xfdd894, x + 0.729, y + 1.777, 8.338, 0.15, 0.342, 0.169, 0.972, 1.066)
  light(groveFrame, landscape, x, 11.3, 0.517)
}

function brownstone({ make, landscape }) {
  const site = make.sections()
  const fine = make.sections({ range: 204 })
  clear(landscape, groveFrame, -21.5, 21.5, 4.081, 12.82)
  const { block } = architecture(site, fine, 951)
  const face = plane(0, 8.109, 0, 1)
  block(-21.76, 21.76, -8.01, 8.109, 5.918, 17.734, 0xb39b81, 0.299)
  block(-22, 22, -8.234, 8.299, 17.687, 17.961, 0xd6bda1, 0)
  block(-22.041, 22.041, -8.349, 8.391, 17.945, 18.233, patio, 0)
  const slate = 0x454449
  site.loft(
    slate,
    [-21.897, 21.897].map((x) => [
      [x, 18.15, -8.205],
      [x, 18.15, 8.223],
      [x, 21.562, 7.279],
      [x, 21.562, -7.24],
    ]),
    0.944,
    0.046,
    4,
  )
  block(-21.856, 21.856, -7.21, 7.261, 21.54, 21.731, 0x756e66, 0)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 5.446,
      y = 9.938
    steps(site, fine, x, y, landscape, make.deck)
    opening(site, fine, face, x, y + 1.307, 1.177, 2.543, iron, 0.436, true)
    for (const v of [-1.821, 0, 1.821]) {
      const u = x + v,
        lit = (i + (v < 0 ? 4 : v > 0 ? 1 : 0)) % 3 === 0
      if (v) opening(site, fine, face, u, 11.31, 1.136, 2.231, iron, lit ? 0.552 : 0.039)
      opening(site, fine, face, u, 15.396, 1.008, 2.187, iron, lit ? 0.076 : 0.344)
      const roof = plane(0, 8.421, 0, 1)
      site.box(slate, u, 19.062, 7.936, 1.194, 1.939, 0.857)
      clipped(site, roof, u, 19.122, 0.85, 1.668, 0x4a4d51, lit ? 0.365 : 0.041)
      round(site, fine, roof, u, 19.932, 0.455, iron, lit ? 0.41 : 0.079)
      fine.box(iron, u, 19.101, 8.515, 0.944, 0.071, 0.086)
      for (const s of both) fine.box(iron, u + s * 0.461, 19.114, 8.509, 0.087, 1.743, 0.121)
      for (const row of [1, 2]) {
        clipped(
          site,
          plane(0, -8.013, 0, -1),
          u,
          7.841 + 3.741 * row,
          1.035,
          2.061,
          0x545153,
          lit ? 0.352 : 0.036,
        )
      }
      site.box(0x97a19c, u, 8.449, 8.194, 1.011, 0.514, 0.207, 0.524)
    }
    for (let j = 0; j < 3; j++) {
      const u = x - 2.723 + 1.815 * j
      for (const s of both) {
        fine.beam(0x9c9379, [u, 20.055, 7.779], [u + s * 0.325, 20.558, 7.656], 0.094)
        fine.beam(0x9c9379, [u, 21.079, 7.502], [u + s * 0.325, 20.558, 7.656], 0.094)
      }
    }
    const t = x - 2.73
    site.box(0x7a503d, t, 21.518, -0.831, 0.811, 2.628, 1.484, 0.984, 0, 2.169)
    site.box(sill, t, 22.872, -0.831, 0.987, 0.171, 1.582)
    for (let j = 0; j < 2; j++) {
      const u = x + (j ? 1 : -1) * 1.914
      const y = groveGrade(u)
      fine.box(ink, u, y + 0.791, 14.273, 1.73, 0.067, 0.076)
      site.box(stone, u, y + 0.163, 14.292, 1.741, 0.464, 0.382, 0.972, 0, 2.215)
      for (let k = 0; k < 9; k++)
        fine.box(iron, u - 0.783 + k * 0.193, y + 0.643, 14.269, 0.042, 0.677, 0.045)
    }
  }
  for (const s of both) {
    const map = plane(s * 21.76, 0, s, 0)
    for (const x of [-5.69, -3.64, 3.64, 5.69])
      for (const y of [11.31, 15.396])
        opening(site, fine, map, x, y, 1.118, 2.24, iron, x > 0 && y < 13 ? 0.531 : 0.069)
    for (const y of [9.756, 13.67, 17.367]) fine.box(sill, s * 21.814, y, 0.058, 0.149, 0.128, 16.13)
  }
}

export const site = definePlace({
  plantingOrder: 7,
  id: 'grove-street-flats', origin: groveFrame.slice(0, 2), heading: Math.atan2(groveFrame[2], groveFrame[3]), floor: 7.8,
}, { skin: brownstone })

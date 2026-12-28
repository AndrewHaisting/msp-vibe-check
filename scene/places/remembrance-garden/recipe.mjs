import { definePlace } from '../define.mjs'
import { seedRandom } from '../../library/random.js'
import { gardenX, gardenZ, gu, gv } from '../../geography/grades.js'

const granite = 0x999795,
  charcoal = 0x252635,
  steel = 0x757b84,
  mahogany = 0x956143
const grade = 4.968
function position(u, v) {
  return { x: gardenX + gu * u + gv * v, z: gardenZ - gv * u + gu * v }
}
function world(u, v) {
  const { x, z } = position(u, v)
  return [x, z]
}

function cascade({ make }) {
  const style = {
    surface: 'cascade', shader: 'scene/library/cascade.js', range: 192,
    attributes: { position: 3, uv: 2 },
  }
  const x = 8.07, y = grade + 1.16, z = -2.178
  const w = 9.05 / 2, h = 2.08 / 2
  make.geometry(style, new Float32Array([
    x - w, y + h, z, 0, 1,
    x + w, y + h, z, 1, 1,
    x - w, y - h, z, 0, 0,
    x + w, y - h, z, 1, 0,
  ]), [0, 2, 1, 2, 3, 1])
}

function overlook(site, fine) {
  const y = grade + 0.016
  for (let j = 0; j < 21; j++) {
    const z = -2.34 - j * 0.329
    site.box(j % 2 ? 0xaca7a0 : granite, 3, y - 0.261, z, 1.23, 0.52, 0.321)
    if (j % 5 === 2) {
      fine.box(charcoal, 2.55, y + 0.007, z, 0.143, 0.04, 0.149)
      fine.box(0xffce84, 2.55, y + 0.034, z, 0.097, 0.024, 0.084, 0.84, 2.63)
    }
  }
  site.box(steel, 1.66, y - 0.31, -10.48, 4.62, 0.49, 3.23)
  for (let i = 0; i < 25; i++)
    site.box(mahogany, 1.66, y - 0.061, -12.013 + i * 0.129, 4.66, 0.125, 0.12, 0.75 + (i % 5) * 0.069)
  const corners = [
    [2.13, -8.9],
    [-0.63, -8.9],
    [-0.63, -12.07],
    [3.98, -12.07],
    [3.98, -8.9],
    [3.76, -8.9],
  ]
  for (let i = 1; i < corners.length; i++) {
    const [a, b] = corners[i - 1],
      [c, d] = corners[i]
    const rail = (h, w, high, tint, lit = 0, part = site) =>
      part.beam(tint, [a, y + h, b], [c, y + h, d], w, high, 1, lit)
    rail(1.086, 0.148, 0.109, mahogany)
    rail(1.023, 0.049, 0.034, 0xffd6a4, 2.7)
    for (let j = 0; j < 9; j++) rail(0.115 + j * 0.106, 0.014, 0.014, steel, 0, fine)
    const n = Math.ceil(Math.hypot(c - a, d - b) / 1.43)
    for (let j = 0; j < n; j++) {
      const x = a + ((c - a) * j) / n,
        z = b + ((d - b) * j) / n
      site.box(steel, x, y + 0.414, z, 0.072, 1.25, 0.093)
      fine.box(charcoal, x, y + 0.063, z, 0.162, 0.13, 0.162)
    }
  }
  for (const u of [-0.26, 3.62])
    for (const v of [-11.72, -9.22]) {
      site.box(charcoal, u, 2.05, v, 0.195, 5.63, 0.216)
    }
}

function remembrance({ make, landscape }) {
  const site = make.sections()
  const fine = make.sections({ range: 121 })
  const random = seedRandom(156)
  landscape.clear(position(-11, -1.54), position(12, -1.54), 4.21)
  landscape.clear(position(1.75, -10.54), position(3, -2.1), 3.83)
  const y = grade
  const box = (tint, u, h, v, w, r, d, light = 1, glow = 0) =>
    site.box(tint, u, y + h, v, w, r, d, light, glow)
  box(charcoal, 0.46, -0.536, -0.71, 24.69, 0.934, 3.05)
  for (let j = 0; j <= 13; j++) {
    const x = -10.92 + 1.747 * j
    box(0xb3b2ad, x, -0.039, -0.71, 1.426, 0.078, 3.032, 0.88, 0.027)
    const slab = (u, v) => [x + u, y + 0.007, v - 0.71]
    site.panel(
      0xb0b0ae,
      [slab(-0.711, -1.512), slab(-0.711, 1.512), slab(0.711, 1.512), slab(0.711, -1.512)],
      0.83,
      0.065,
      -12,
    )
    if (j === 13) continue
    const u = x + 0.874
    box(0x343541, u, -0.039, -0.71, 0.341, 0.078, 3.043)
    box(charcoal, u, 0.105, -0.721, 0.315, 0.21, 0.456)
    box(0x282a39, u, 1.59, -0.72, 0.056, 2.89, 0.387)
    for (const side of [-1, 1]) {
      box(0x303342, u + side * 0.147, 1.63, -0.72, 0.042, 2.837, 0.392)
      box(0x3b8ac8, u, 1.604, -0.72 + side * 0.194, 0.249, 2.78, 0.031, 0.94, 0.68)
      box(0x2c81dd, u + side * 0.106, 1.604, -0.51, 0.029, 2.791, 0.016, 0.58, 2.21)
    }
    box(charcoal, u, 3.032, -0.72, 0.346, 0.047, 0.459)
    for (const v of [0.39, -1.77]) {
      fine.box(0x7794b0, u, y + 0.005, v, 0.271, 0.009, 0.769, 0.57, 0.075)
      landscape.shade(...world(u, v), 1.06, 0.56)
    }
  }
  for (const x of [-11.54, 12.42]) {
    box(granite, x, 0.212, -0.74, 0.58, 0.427, 2.47)
    for (let j = 0; j < 6; j++)
      box(mahogany, x - 0.218 + j * 0.086, 0.438, -0.74, 0.079, 0.04, 2.29, 0.91 + (j % 3) * 0.056)
  }
  for (let i = 0; i < 4; i++) {
    const h = 0.165 * (i + 1)
    box(granite, -6.38, -h - 0.142, 1.046 + i * 0.439, 10.9, 0.287, 0.448, 0.93)
    fine.box(0x554e48, -6.38, y - h - 0.04, 1.273 + i * 0.439, 10.84, 0.053, 0.028)
  }
  for (const d of [-1, 1]) {
    const u = -10.49 + d
    site.beam(steel, [u, y + 0.19, 3.08], [u, y + 0.976, 0.7], 0.047)
    for (const z of [0.76, 2.9]) box(steel, u, 0.46 - (z - 0.76) * 0.339, z, 0.048, 1.041, 0.055)
  }
  box(0x93918b, 8.07, 1.174, -2.532, 9.45, 2.541, 0.578)
  box(charcoal, 8.07, 1.155, -2.223, 9.15, 2.134, 0.069)
  box(0xffe1b3, 8.07, 2.221, -2.157, 9.13, 0.027, 0.064, 0.61, 0.82)
  box(0x202023, 8.07, 0.01, -1.974, 9.43, 0.069, 0.48)
  for (let j = 0; j < 5; j++) {
    const x = 8.07 + (j - 2) * 1.81
    box(0xffe3bd, x, 0.027, -1.59, 1.02, 0.057, 0.074, 0.51, 2.65)
    landscape.pool(...world(x, -1), 0.47)
  }
  for (let i = 0; i < 141; i++) {
    const size = 0.056 + 0.08 * random()
    fine.box(
      i % 2 ? 0x514e4c : 0x393735,
      3.51 + 9.22 * random(),
      y + 0.052 + 0.032 * random(),
      -2.124 + random() * 0.325,
      size,
      0.08,
      size * 0.83,
    )
  }
  for (let j = 0; j < 564; j++) {
    const x = -8.14 + 18.01 * random(),
      v = (x < -0.9 ? 2.63 : 0.91) + 0.94 * random()
    landscape.grass(...world(x, v), 0.29 + 0.29 * random(), random() * 6.28)
    landscape.shade(...world(x, v), 0.52, 0.11)
  }
  overlook(site, fine)
}

export const site = definePlace({
  plantingOrder: 14,
  id: 'remembrance-garden', origin: [gardenX, gardenZ], heading: Math.atan2(gv, gu), floor: grade,
}, { skin: [remembrance, cascade] })

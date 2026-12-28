import { definePlace } from '../define.mjs'
import { fleet } from './excursions.js'
import { orient } from '../../library/craft.js'
import { drum, plane, rectangle } from '../../library/profiles.js'
import { lettering, signFrame } from '../../library/ink.js'
import { flatsFrame, flatsGrid, dockLevel, lip } from '../../geography/bohemian-flats.js'

const dark = 0x383638
const silver = 0x969697
const white = 0xe5ddd0
const cedar = 0x8f5a34
const green = 0x204f46
const sides = [-1, 1]
const east = (u, y, v) => {
  const [x, z] = flatsGrid.forward(u, v)
  return [x, y, z]
}
function wharf(site, fine, landscape, deck) {
  const q = dockLevel
  site.box(0x5a534b, 0, q - 0.396, 0, 87.859, 0.657, 3.113)
  site.box(0x9f8e76, 0, q - 0.134, 0, 87.906, 0.23, 3.172)
  for (let i = -18; i <= 18; i++) {
    const x = i * 2.366
    site.box(i % 3 === 1 ? 0xa19381 : 0xa69785, x, q - 0.049, 0, 2.351, 0.098, 3.084, 0.938, 0.01)
    for (const side of sides) {
      fine.box(silver, x, q - 0.023, side * 1.532, 2.354, 0.067, 0.119)
      if (i % 3 === 0) site.box(0x353432, x, q - 0.253, side * 1.624, 0.294, 0.703, 0.197)
    }
    for (let j = 0; j < 9; j++)
      fine.box(0x685e51, x + j * 0.26 - 1.059, q + 0.002, 0, 0.014, 0.006, 2.997, 0.918)
  }
  deck([-43.812, 43.812].map((u) => [east(u, q, -1.531), east(u, q, 1.531)]))
  for (const x of [-40.232, -21.1, 1.121, 19.55, 39.886]) {
    drum(site, x, 1.188, 0.164, q - 0.855, q + 1.218, 0x2b617a, 0.923, 9, white)
    drum(site, x, 1.188, 0.169, q + 0.961, q + 1.079, white, 0.933, 9)
  }
  site.box(0x676259, 0, q - 0.232, 2.139, 87.944, 0.303, 1.353, 0.871)
  site.box(0x9e9788, 13, lip - 0.875, 2.961, 137.817, 1.701, 0.485, 0.879, 0, 0.337)
  site.box(0xcdc2ab, 13, lip - 0.087, 2.943, 137.834, 0.159, 0.619, 0.894)
  deck([-54.36, 81.6].map((u) => [east(u, lip, 2.638), east(u, lip, 3.286)]))
  const gaps = [
    [-54.38, -38.637],
    [-36.271, -11.183],
    [-8.543, 3.172],
    [5.86, 35.393],
    [38.183, 81.617],
  ]
  for (const [a, b] of gaps) {
    for (const h of [0.114, 0.865, 1.123])
      site.box(dark, (a + b) * 0.5, lip + h, 2.808, b - a, 0.058, 0.064, 0.967, 0.061)
    const n = Math.ceil((b - a) / 2.361)
    for (let i = 0; i <= n; i++) {
      const x = a + (i * (b - a)) / n
      site.box(dark, x, lip + 0.558, 2.809, 0.089, 1.18, 0.093)
      fine.box(dark, x, lip + 1.146, 2.806, 0.134, 0.094, 0.132)
      if (i === n) continue
      for (let j = 1; j < 12; j++) {
        const u = x + (j * (b - a)) / n / 12
        fine.box(dark, u, lip + 0.514, 2.809, 0.026, 0.769, 0.029, 0.833)
        if (j % 2 === 1) {
          for (const s of sides)
            fine.beam(dark, [u, lip + 1.077, 2.808], [u + s * 0.092, lip + 0.983, 2.809], 0.021)
        }
      }
    }
  }
  for (const x of [-37.46, -9.854, 4.513, 36.826]) {
    const p = (u, h, d) => [x + u, q + h + d * (lip - q), -0.132 + d * 2.831]
    site.beam(silver, p(0, -0.086, 0), p(0, -0.086, 1), 2.069, 0.175, 0.856)
    deck([0, 1].map((d) => [-1.029, 1.029].map((u) => east(...p(u, 0, d)))))
    for (const s of sides) {
      for (let i = 0; i < 4; i++) site.beam(dark, p(s, 0, i / 3), p(s, 0.997, i / 3), 0.05)
      for (const h of [0.12, 0.57, 0.992]) site.beam(dark, p(s, h, 0), p(s, h, 1), 0.06)
    }
  }
  for (let i = 0; i < 7; i++) {
    const u = -50.296 + i * 21.364
    const [x, z] = flatsGrid.forward(u, 2.531)
    landscape.pool(x, z, 1.092)
    site.box(dark, u, lip + 2.122, 2.531, 0.144, 4.278, 0.146)
    site.box(0x484540, u, lip + 4.272, 2.531, 0.275, 0.11, 0.976)
    site.box(0xffdea5, u, lip + 4.199, 2.582, 0.208, 0.062, 0.856, 1, 4.193)
    fine.box(dark, u, lip + 0.152, 2.531, 0.268, 0.422, 0.27)
  }
}
function boarding(site, fine, landscape, signs) {
  const c = 0.828,
    s = -0.561
  const a = orient(site, 10.75, 70.817, s, c),
    b = orient(fine, 10.75, 70.817, s, c)
  const y = -18.879
  a.box(0x91897b, 0, y - 0.131, 0, 19.32, 0.317, 8.03, 0.868)
  a.box(0x656864, 0, y + 1.488, 0, 18.118, 2.988, 5.92, 0.936)
  const name = signs.stamp('cruises', 401, 109, (ctx, w, h) => {
    ctx.fillStyle = '#203746'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#dba764'
    ctx.lineWidth = 3
    ctx.strokeRect(4, 4, w - 8, h - 8)
    lettering(ctx, 'RIVER CRUISES', w / 2, 37, w * 0.91, 37, '#fff3ce', 900)
    lettering(ctx, 'M I N N E A P O L I S   Q U E E N', w / 2, 82, w * 0.84, 14, '#f3cea0')
  })
  const mark = signFrame(...flatsFrame)
  for (const k of sides) {
    const map = plane(0, 2.972 * k, 0, k)
    for (let i = -3; i <= 3; i++) {
      if (Math.abs(i) === 2) {
        rectangle(a, map, 0x23292c, i * 2.432, y + 1.158, 0.983, 2.315, 0.051)
        rectangle(a, map, 0x344753, i * 2.432, y + 1.467, 0.803, 1.238, 0.063, 0.918, 1.138, -2)
        b.box(silver, ...map(i * 2.432 + 0.354, y + 0.915, 0.101), 0.063, 0.334, 0.055)
      } else {
        rectangle(a, map, white, i * 2.432, y + 1.636, 2.04, 1.432, 0.055)
        rectangle(a, map, 0x313b41, i * 2.432, y + 1.636, 1.93, 1.277, 0.062, 0.861, 1.116, -6)
        b.box(cedar, ...map(i * 2.432, y + 0.936, 0.216), 2.157, 0.094, 0.432)
      }
    }
    for (let j = -7; j <= 7; j++) b.box(0xddd3bf, ...map(j * 1.205, y + 2.498, 0.069), 0.043, 0.308, 0.077)
    for (const x of [-8.679, -3.643, 3.643, 8.679]) a.box(white, x, y + 1.515, k * 3.159, 0.157, 3.032, 0.159)
    a.beam(0x485555, [0, y + 4.286, 0], [0, y + 2.848, 3.586 * k], 18.89, 0.197, 0.838)
    for (let i = -15; i <= 15; i++)
      b.beam(0x76817b, [0.604 * i, y + 4.387, 0], [0.604 * i, y + 2.957, k * 3.589], 0.04, 0.035)
    a.box(white, 0, y + 2.881, k * 3.606, 19.049, 0.252, 0.147, 0.961)
    for (let j = -1; j <= 1; j++)
      a.box(0xfcbd6f, j * 2.246, y + 2.599, k * 3.502, 1.886, 0.067, 0.065, 0.765, 1.56)
    a.box(green, 0, y + 2.984, k * 3.722, 6.027, 1.32, 0.11, 0.963, 0.188)
    mark(name, a.turn([0, y + 2.984, k * 3.785]), 5.938, 1.295, k * s, k * c, 0.526)
    a.panel(
      0x656964,
      [
        [-k * 3.362, 2.906],
        [0, 4.268],
        [k * 3.362, 2.906],
      ].map(([z, w]) => [k * 9.046, y + w, z]),
    )
    for (const h of sides)
      b.beam(white, [9.287 * k, y + 2.821, 3.572 * h], [9.287 * k, y + 4.316, 0], 0.109, 0.112)
    a.box(white, k * 9.101, y + 2.95, 0, 0.101, 0.123, 6.047)
    for (let j = -2; j <= 2; j++) b.box(silver, k * 9.121, y + 3.513 + j * 0.072, 0, 0.091, 0.051, 0.88)
  }
  a.box(0x5b6d6a, 0, y + 4.34, 0, 19.043, 0.143, 0.196)
  const [x, z] = flatsGrid.forward(10.75, 70.817)
  landscape.shade(x, z, 9.521, 0.798)
  for (const k of sides) {
    const [u, , v] = a.turn([2, y, k * 4.042])
    landscape.pool(...flatsGrid.forward(u, v), 0.945)
  }
}

function landing({ make, landscape, signs }) {
  const site = make.sections()
  const fine = make.sections({ range: 179 })
  fleet(site, fine, signs)
  wharf(site, fine, landscape, make.deck)
  boarding(site, fine, landscape, signs)
}

export const site = definePlace({
  id: 'bohemian-landing', origin: flatsFrame.slice(0, 2), heading: Math.atan2(flatsFrame[2], flatsFrame[3]), floor: dockLevel,
}, { skin: landing })

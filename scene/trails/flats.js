import { fleet } from './excursions.js'
import { trim, orient } from '../library/craft.js'
import { drum, plane, rectangle } from '../library/profiles.js'
import { lettering, signFrame } from './markers.js'
import { deckFloor } from '../geography/floors.js'
import { ground } from '../geography/ground.js'
import { flatsFrame, flatsGrid, dockLevel, lip, courtGrid, shelterFloors } from '../geography/bohemian-flats.js'

const dark = 0x383638,
  silver = 0x969697,
  white = 0xe5ddd0,
  cedar = 0x8f5a34,
  green = 0x204f46
const sides = [-1, 1]
const east = (u, y, v) => {
  const [x, z] = flatsGrid.forward(u, v)
  return [x, y, z]
}
function wharf(site, fine, field) {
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
  deckFloor([-43.812, 43.812].map((u) => [east(u, q, -1.531), east(u, q, 1.531)]))
  for (const x of [-40.232, -21.1, 1.121, 19.55, 39.886]) {
    drum(site, x, 1.188, 0.164, q - 0.855, q + 1.218, 0x2b617a, 0.923, 9, white)
    drum(site, x, 1.188, 0.169, q + 0.961, q + 1.079, white, 0.933, 9)
  }
  site.box(0x676259, 0, q - 0.232, 2.139, 87.944, 0.303, 1.353, 0.871)
  site.box(0x9e9788, 13, lip - 0.875, 2.961, 137.817, 1.701, 0.485, 0.879, 0, 0.337)
  site.box(0xcdc2ab, 13, lip - 0.087, 2.943, 137.834, 0.159, 0.619, 0.894)
  deckFloor([-54.36, 81.6].map((u) => [east(u, lip, 2.638), east(u, lip, 3.286)]))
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
    deckFloor([0, 1].map((d) => [-1.029, 1.029].map((u) => east(...p(u, 0, d)))))
    for (const s of sides) {
      for (let i = 0; i < 4; i++) site.beam(dark, p(s, 0, i / 3), p(s, 0.997, i / 3), 0.05)
      for (const h of [0.12, 0.57, 0.992]) site.beam(dark, p(s, h, 0), p(s, h, 1), 0.06)
    }
  }
  for (let i = 0; i < 7; i++) {
    const u = -50.296 + i * 21.364
    const [x, z] = flatsGrid.forward(u, 2.531)
    field.pool(x, z, 1.092)
    site.box(dark, u, lip + 2.122, 2.531, 0.144, 4.278, 0.146)
    site.box(0x484540, u, lip + 4.272, 2.531, 0.275, 0.11, 0.976)
    site.box(0xffdea5, u, lip + 4.199, 2.582, 0.208, 0.062, 0.856, 1, 4.193)
    fine.box(dark, u, lip + 0.152, 2.531, 0.268, 0.422, 0.27)
  }
}
function picnic(site, fine, field) {
  const shelterAngles = [0.298, -0.019, -0.335]
  for (const [i, [u, v, y]] of shelterFloors.entries()) {
    const angle = shelterAngles[i]
    const s = orient(site, u, v, Math.sin(angle), Math.cos(angle))
    const f = orient(fine, u, v, Math.sin(angle), Math.cos(angle))
    const p = (x, z, h) => [x, y + 3.573 - z * 0.173 + h, z]
    s.box(0xc2b9a3, 0, y - 0.138, 0, 7.173, 0.277, 8.24, 0.963, 0, 3.25)
    s.beam(dark, p(0, -4.161, 0), p(0, 4.161, 0), 7.424, 0.304, 0.953)
    s.beam(0x6e723a, p(0, -4.114, 0.171), p(0, 4.114, 0.171), 7.335, 0.104, 0.991)
    for (let j = 0; j < 34; j++) {
      const z = 3.969 * Math.sin(3.9 * j),
        x = 3.49 * Math.cos(2.512 * j)
      f.box(j % 2 ? 0x927d37 : 0x878747, ...p(x, z, 0.223), 0.408, 0.063, 0.292)
    }
    for (const side of sides) {
      const x = side * 3.12
      s.beam(0x595652, p(x, -4.147, -0.17), p(x, 4.147, -0.17), 0.18, 0.293)
      s.beam(silver, p(0, -4.149, -0.11), p(x * 1.19, -4.149, -0.11), 0.081, 0.261, 0.898)
      for (const z of [-3.536, 3.537]) {
        s.beam(0x665b51, [x, y, z], p(x - 0.271 * side, z, -0.296), 0.193, 0.227)
        s.box(0xb9b1a1, x, y + 0.117, z, 0.374, 0.247, 0.369)
        f.box(0x858484, ...p(x - 0.247 * side, z, -0.421), 0.273, 0.621, 0.289)
        for (const a of [-0.159, 0.047])
          f.box(0xd2cdc6, ...p(x - 0.247 * side, z, -0.421 + a), 0.298, 0.056, 0.076)
      }
      const x0 = side * 1.674
      for (const z of [-1.968, 1.968]) {
        s.box(0x886944, x0, y + 0.788, z, 0.867, 0.086, 2.491)
        for (const k of sides) {
          s.box(cedar, x0 + k * 0.768, y + 0.457, z, 0.336, 0.068, 2.413, 0.916)
          for (const d of sides) {
            const a = z + d * 0.828
            f.box(dark, x0 + k * 0.213, y + 0.369, a, 0.074, 0.739, 0.094)
            f.box(dark, x0 + k * 0.59, y + 0.394, a, 0.853, 0.082, 0.092)
          }
        }
        const [a, , b] = s.turn([x0, 0, z])
        const [wx, wz] = flatsGrid.forward(a, b)
        field.dab(wx, wz, 1.633, 0.682)
      }
    }
    for (let j = -3; j <= 3; j++)
      f.beam(0x8c897d, p(-3.571, j * 1.09, -0.282), p(3.571, j * 1.09, -0.282), 0.071, 0.093)
    const [x, z] = flatsGrid.forward(u, v)
    field.dab(x, z, 5.871, 0.574)
    for (let j = 0; j < 23; j++) {
      const [a, , b] = s.turn([4.611 + Math.sin(j * 1.34) * 0.791, 0, Math.cos(j * 8.366) * 3.582])
      const [xx, zz] = flatsGrid.forward(a, b)
      field.grasses.push([xx, zz, 0.705 + 0.542 * Math.abs(Math.sin(j)), j * 2.338])
    }
  }
}
function nets(site, fine, field, wire) {
  const offset = -0.078
  const s = orient(site, -63.435, 37.283, Math.sin(offset), Math.cos(offset))
  const f = orient(fine, -63.435, 37.283, Math.sin(offset), Math.cos(offset))
  const y = -19.519
  for (const x of [-13.164, 0, 13.164]) {
    for (const k of sides) {
      const u = x + k * 4.961
      drum(s, u, 1.986, 0.076, y - 0.112, y + 2.666, 0x46618a, 0.923, 8, white)
      drum(s, u, 1.986, 0.125, y - 0.07, y + 1.863, 0x345e86, 0.937, 8)
      s.box(0xdad5b3, u, y + 1.517, 1.986, 0.22, 0.12, 0.22)
      f.beam(white, [x + k * 4, y, 1.986 - 8], [x + k * 4, y, 1.986 + 8], 0.057, 0.019)
      f.beam(white, [x - 4, y, 1.986 + k * 8], [x + 4, y, 1.986 + k * 8], 0.054, 0.022)
      const [a, b] = courtGrid.forward(u, 1.986)
      field.dab(a, b, 0.387, 0.891)
    }
    for (let i = 0; i < 4; i++) {
      const line = (j, h) => [x + 2.471 * (j - 2), y + h + 0.015 * (j - 2) ** 2, 1.986]
      const a = line(i, 1.411),
        b = line(i + 1, 1.411),
        c = line(i + 1, 2.391),
        d = line(i, 2.391)
      wire.panel(
        [a, b, c, d].map((o) => east(...s.turn(o))),
        2.471,
        0.98,
        0.105,
        0.008,
        0x322e25,
        0,
      )
      s.beam(white, a, b, 0.024, 0.046)
      s.beam(0xe7c275, d, c, 0.017, 0.077)
    }
  }
}
function canoes(site, fine, field) {
  const s = orient(site, -111.587, 47.224, 0.41, 0.912)
  const f = orient(fine, -111.587, 47.224, 0.41, 0.912)
  const y = ground(...flatsGrid.forward(-111.587, 47.224))
  for (const x of [-1.382, 1.382]) {
    s.box(dark, x, y + 0.958, 0, 0.088, 2.3, 0.087)
    s.box(0x91918c, x, y - 0.037, 0, 0.382, 0.299, 0.337)
    for (let j = 0; j < 3; j++) s.box(0x6f7c78, x, y + 0.31 + j * 0.697, 0, 0.094, 0.078, 2.06)
  }
  for (const [j, tint] of [0xa93c32, 0x508073, 0xdee441, 0x288589, 0xe77630].entries()) {
    const z = ((j % 2) - 0.5) * 1.026
    const top = y + 0.369 + Math.floor(j / 2) * 0.697
    const strips = Array.from({ length: 13 }, (_, i) => {
      const u = (i - 6) / 6
      const b = 0.411 * (1 - u * u) + 0.019
      const base = top - 0.204 * u ** 6
      const crown = top + 0.318 - 0.267 * u ** 4
      return { base, crown, x: u * 2.533, b }
    })
    s.loft(
      tint,
      strips.map(({ x, base, crown, b }) => [
        [x, base, z - b],
        [x, base, z + b],
        [x, crown, z + b * 0.61],
        [x, crown, z - b * 0.61],
      ]),
    )
    for (const k of sides)
      for (let i = 1; i < strips.length; i++) {
        const rim = ({ x, base, b }) => [x, base, z + k * b]
        f.beam(0x262a29, rim(strips[i - 1]), rim(strips[i]), 0.023, 0.039, 0.85)
      }
    for (const x of [-1.382, 1.382]) f.box(0xc2bbb0, x, top + 0.109, z, 0.061, 0.351, 0.712)
  }
  field.dab(...flatsGrid.forward(-111.587, 47.224), 2.587, 0.926)
}
function boarding(site, fine, field, signs) {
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
  field.dab(x, z, 9.521, 0.798)
  for (const k of sides) {
    const [u, , v] = a.turn([2, y, k * 4.042])
    field.pool(...flatsGrid.forward(u, v), 0.945)
  }
}
export function flats(works, field, wire, signs) {
  const site = works.site('Bohemian Flats · excursion landing', ...flatsFrame)
  const fine = works.site('Bohemian Flats · railings and trim', ...flatsFrame)
  fleet(site, fine, signs)
  wharf(site, fine, field)
  picnic(site, fine, field)
  nets(site, fine, field, wire)
  canoes(site, fine, field)
  const y = ground(...flatsGrid.forward(-103.451, 32.03))
  site.box(dark, -103.45, y + 0.337, 32.03, 0.126, 0.778, 0.126)
  site.box(dark, -103.45, y + 0.776, 32.03, 0.739, 0.328, 0.52)
  site.box(0x191a18, -103.45, y + 0.941, 32.03, 0.663, 0.031, 0.422)
  for (let i = 0; i < 11; i++) fine.box(silver, -103.74 + 0.058 * i, y + 0.967, 32.024, 0.014, 0.018, 0.523)
  field.dab(...flatsGrid.forward(-103.45, 32.03), 0.57, 0.802)
  const face = signFrame(...flatsFrame)
  const board = signs.stamp('bohemian', 346, 157, (ctx, w, h) => {
    ctx.fillStyle = '#173f38'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ebd296'
    ctx.lineWidth = 3
    ctx.strokeRect(5, 5, w - 10, h - 10)
    lettering(ctx, 'BOHEMIAN FLATS', w / 2, 36, w - 44, 32, '#f4eccc', 800)
    lettering(ctx, 'P A R K', w / 2, 79, 94, 24, '#f8ecca')
    ctx.fillStyle = '#eac270'
    ctx.fillRect(24, 101, w - 48, 2)
    lettering(ctx, 'MISSISSIPPI RIVER  •  MINNEAPOLIS', w / 2, 126, w - 68, 12, '#fff3cb')
  })
  const station = orient(site, -65.729, 79.088, 0.456, 0.89)
  const grade = ground(...flatsGrid.forward(-65.729, 79.088))
  for (const k of sides) {
    station.box(0x6d4c33, k * 0.816, grade + 0.748, 0, 0.13, 1.711, 0.136, 0.841)
    station.box(0xb18d56, k * 0.816, grade + 1.605, 0, 0.175, 0.1, 0.175, 0.938)
  }
  station.box(green, 0, grade + 1.019, 0, 1.956, 0.892, 0.266)
  for (const k of sides)
    face(board, station.turn([0, grade + 1.019, 0.14 * k]), 1.92, 0.88, 0.456 * k, 0.89 * k, 0.167)
  field.dab(...flatsGrid.forward(-65.729, 79.088), 1.56, 0.682)
  for (let j = 0; j < 14; j++) {
    const [x, , z] = station.turn([Math.sin(j * 2.812) * 1.245, 0, 0.367 * Math.cos(j * 4.071)])
    field.grasses.push([...flatsGrid.forward(x, z), 0.351 + 0.202 * Math.sin(j * 7), j * 2.39])
  }
  boarding(site, fine, field, signs)
  site.finish()
  trim(fine, 179)
}

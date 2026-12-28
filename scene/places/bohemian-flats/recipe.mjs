import { definePlace } from '../define.mjs'
import { fencePanels } from '../../library/fence.mjs'
import { orient } from '../../library/craft.js'
import { drum } from '../../library/profiles.js'
import { lettering, signFrame } from '../../library/ink.js'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { flatsFrame, flatsGrid, courtGrid, shelterFloors } from '../../geography/bohemian-flats.js'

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
function picnic(site, fine, landscape) {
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
        landscape.shade(wx, wz, 1.633, 0.682)
      }
    }
    for (let j = -3; j <= 3; j++)
      f.beam(0x8c897d, p(-3.571, j * 1.09, -0.282), p(3.571, j * 1.09, -0.282), 0.071, 0.093)
    const [x, z] = flatsGrid.forward(u, v)
    landscape.shade(x, z, 5.871, 0.574)
    for (let j = 0; j < 23; j++) {
      const [a, , b] = s.turn([4.611 + Math.sin(j * 1.34) * 0.791, 0, Math.cos(j * 8.366) * 3.582])
      const [xx, zz] = flatsGrid.forward(a, b)
      landscape.grass(xx, zz, 0.705 + 0.542 * Math.abs(Math.sin(j)), j * 2.338)
    }
  }
}
function nets(site, fine, landscape, wire) {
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
      landscape.shade(a, b, 0.387, 0.891)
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
function canoes(site, fine, landscape) {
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
  landscape.shade(...flatsGrid.forward(-111.587, 47.224), 2.587, 0.926)
}
function flats({ make, landscape, local, signs }) {
  const site = make.sections({ survey: flatsFrame })
  const fine = make.sections({ survey: flatsFrame, range: 179 })
  const wire = fencePanels(make, local)
  picnic(site, fine, landscape)
  nets(site, fine, landscape, wire)
  canoes(site, fine, landscape)
  const y = ground(...flatsGrid.forward(-103.451, 32.03))
  site.box(dark, -103.45, y + 0.337, 32.03, 0.126, 0.778, 0.126)
  site.box(dark, -103.45, y + 0.776, 32.03, 0.739, 0.328, 0.52)
  site.box(0x191a18, -103.45, y + 0.941, 32.03, 0.663, 0.031, 0.422)
  for (let i = 0; i < 11; i++) fine.box(silver, -103.74 + 0.058 * i, y + 0.967, 32.024, 0.014, 0.018, 0.523)
  landscape.shade(...flatsGrid.forward(-103.45, 32.03), 0.57, 0.802)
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
  landscape.shade(...flatsGrid.forward(-65.729, 79.088), 1.56, 0.682)
  for (let j = 0; j < 14; j++) {
    const [x, , z] = station.turn([Math.sin(j * 2.812) * 1.245, 0, 0.367 * Math.cos(j * 4.071)])
    landscape.grass(...flatsGrid.forward(x, z), 0.351 + 0.202 * Math.sin(j * 7), j * 2.39)
  }
}

export const site = definePlace({
  plantingOrder: 5,
  id: 'bohemian-flats', origin: flatsGrid.forward(0, 38), heading: Math.atan2(flatsFrame[2], flatsFrame[3]), floor: -19.8,
}, { skin: flats })

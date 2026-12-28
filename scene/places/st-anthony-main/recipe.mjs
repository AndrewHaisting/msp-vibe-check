import { definePlace } from '../define.mjs'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { architecture, iron, steel } from '../../library/architecture.js'
import { mainPoint, mainFrame } from '../../geography/main-street.js'
import { plane, rectangle } from '../../library/profiles.js'
import { cinema } from './cinema.js'
import { terraces } from './patio.js'
import { signFrame, lettering as ink } from '../../library/ink.js'
import { lettering } from '../../library/type.js'

const height = (u, v) => {
  const p = mainPoint(u, v)
  return ground(p.x, p.z) + 0.062
}

const buff = 0xc7ae85,
  limestone = 0xcabda4,
  garnet = 0x7c372d,
  teal = 0x16554e,
  smoke = 0x3c4846
const face = signFrame(...mainFrame)

function board(site, signs, word, x, y, v, w, h, fill = '#373635', color = '#efcf92', glow = 0.39) {
  site.box(0x382823, x, y, v, w + 0.087, h + 0.084, 0.138)
  const tile = signs.stamp('shingle-' + word, 352, 80, (ctx, b, a) => {
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, b, a)
    ctx.lineWidth = 2
    ctx.strokeStyle = color
    ctx.strokeRect(5, 6, b - 10, a - 12)
    ink(ctx, word, b / 2, a / 2, b - 49, a * 0.59, color, 700)
  })
  face(tile, [x, y, v + 0.096], w, h, 0, 1, glow)
}

function arch(site, fine, x, y, v, w, h, rise, trim, lit, stone, rand) {
  const map = plane(x, v, 0, 1)
  const m = y + h
  const tint = lit ? 0xc5a273 : 0x394749
  const glow = lit ? 0.32 + rand() * 0.38 : 0.06
  rectangle(site, map, trim, 0, y + h / 2, w + 0.154, h + 0.19, 0.14, 0.87)
  rectangle(
    site,
    map,
    tint,
    0,
    y + h / 2,
    w - 0.146,
    h - 0.23,
    0.166,
    lit ? 0.31 : 0.63,
    glow,
    y < 5 ? -7 : -3,
  )
  const ring = (i, r, d) =>
    map((w / 2 + r) * Math.cos((i * Math.PI) / 8), m + (rise + r) * Math.sin((i * Math.PI) / 8), d)
  for (let i = 0; i < 8; i++) {
    const p = ring(i, 0, 0.192),
      q = ring(i + 1, 0, 0.192)
    site.panel(smoke, [map(0, m - 0.05, 0.192), p, q], 0.52, glow * 0.42)
    site.panel(stone, [p, ring(i, 0.192, 0.228), ring(i + 1, 0.192, 0.228), q], 0.85 + 0.28 * rand())
    if (i % 2 === 1 && w > 1.24) fine.beam(trim, map(0, m, 0.232), ring(i, 0, 0.232), 0.051)
  }
  for (const d of [-1, 1]) fine.box(trim, x + (d * w) / 2, y + h / 2, v + 0.156, 0.128, h, 0.168)
  fine.box(trim, x, y + h * 0.43, v + 0.2, 0.078, h * 0.87, 0.074)
  fine.box(trim, x, m, v + 0.203, w, 0.103, 0.117)
  fine.box(stone, x, y - 0.11, v + 0.15, w + 0.26, 0.192, 0.371)
}

function doors(site, fine, a, b, n, floor, h, trim, v, seed) {
  const w = (b - a) / n
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * w
    const map = plane(x, v, 0, 1)
    site.box(trim, x, floor + h * 0.49, v + 0.068, w - 0.26, h, 0.163)
    const lit = seed() > 0.31
    rectangle(
      site,
      map,
      lit ? 0xb48d69 : 0x394647,
      0,
      floor + 0.53 * h,
      w - 0.53,
      h - 0.498,
      0.171,
      lit ? 0.336 : 0.754,
      lit ? 0.31 : 0.09,
      -7,
    )
    for (const side of [-1, 1]) {
      fine.box(trim, x + side * w * 0.456, floor + h * 0.5, v + 0.24, 0.165, h, 0.274)
      fine.box(trim, x + side * w * 0.156, floor + h * 0.5, v + 0.237, 0.052, h, 0.066)
    }
    fine.box(trim, x, floor + 0.193, v + 0.197, w - 0.24, 0.46, 0.137)
    for (const y of [0.52, 0.813]) fine.box(trim, x, floor + h * y, v + 0.225, w - 0.3, 0.074, 0.061)
    if (i === Math.floor(n / 2))
      for (const side of [-1, 1])
        fine.box(0xc3ad72, x + side * 0.26, floor + 1.15, v + 0.288, 0.04, 0.63, 0.096)
  }
}

function historic(site, fine, signs, { block, cap, flank, windows, random }) {
  const v = -0.67
  block(-198.98, -189.68, -26.1, v, 1.3, 15.68, 0xa4452b, 0.142)
  cap(-198.98, -189.68, -26.1, v, 15.61, 0x7b746a, 0x643826)
  const crown = -194.34
  for (const x of [-198.51, -195.97, -192.63, -190.11]) {
    site.box(0x50433a, x, 16.12, v, 0.448, 1.82, 0.692)
    site.box(iron, x, 17.08, v, 0.642, 0.15, 0.814)
    site.loft(
      iron,
      [0.34, 0.024].map((k, j) =>
        [
          [-k, -k],
          [-k, k],
          [k, k],
          [k, -k],
        ].map(([a, b]) => [x + a, 17.12 + j * 0.643, v + b]),
      ),
    )
  }
  for (const y of [8.04, 11.87, 15.11]) site.box(buff, crown, y, v, 9.44, 0.281, 0.331)
  site.box(iron, crown, 15.81, v, 9.38, 0.548, 0.564)
  for (let i = 0; i < 24; i++) fine.box(steel, crown - 4.44 + i * 0.389, 15.42, v + 0.184, 0.124, 0.31, 0.31)
  doors(site, fine, -198.86, -189.82, 3, 3.89, 3.76, 0x53342c, v, random)
  windows(plane(crown, v, 0, 1), 8.19, 10.09, 4, 1, 4.35, { width: 0.67, lit: 0.53, sills: true })
  windows(plane(crown, v, 0, 1), 3.23, 13.49, 2, 1, 3.32, { width: 0.8, lit: 0.3 })
  for (let i = -2; i <= 2; i++) fine.box(buff, crown + i * 1.958, 10.03, v + 0.14, 0.33, 3.54, 0.306)
  board(site, signs, 'PRACNA', crown, 16.28, -0.184, 3.42, 0.812, '#372e29', '#c9af87', 0.07)
  block(-189.7, -150.59, -45.9, v, 1.48, 15.88, buff, 0.143)
  block(-190.12, -177.86, -49, -22, 3.03, 17.07, 0x9d764d, 0.14)
  cap(-189.7, -150.59, -45.9, v, 15.78, 0x77736b, 0xa28760)
  block(-189.63, -179.56, -8.73, -0.48, 1.4, 15.67, 0xd0c2a4, 0.231)
  doors(site, fine, -189.44, -179.74, 3, 3.89, 3.63, 0x573124, -0.48, random)
  windows(plane(-184.51, -0.469, 0, 1), 9.36, 10.17, 4, 2, 3.54, { width: 0.71, height: 0.74, sills: true })
  for (let i = 0; i < 28; i++) {
    const x = -189.36 + 0.348 * i
    site.beam(i % 2 ? 0x374536 : 0xbba574, [x, 7.84, -0.35], [x, 6.86, 1.14], 0.354, 0.118)
    fine.box(i % 2 ? 0x374536 : 0xbba574, x, 6.746, 1.145, 0.35, 0.24, 0.06)
  }
  const west = -179.59,
    east = -163.87
  block(west, east, -28, -0.49, 1.46, 16.92, limestone, 0.303)
  cap(west, east, -28, -0.49, 16.84, 0x535352, 0x624937)
  for (const [y, w, h] of [
    [8.57, 0.971, 0.278],
    [16.46, 0.53, 0.316],
    [17.22, 0.92, 0.17],
  ])
    site.box(0x574032, -171.73, y, -0.28, 16.03, h, w)
  for (let i = 0; i < 8; i++) {
    const x = west + 0.99 + i * 1.96
    arch(site, fine, x, 4.21, -0.49, 1.57, 2.74, 0.92, teal, random() < 0.28, limestone, random)
    if (i > 0) {
      const p = x - 0.98
      site.box(0x253334, p, 5.58, -0.19, 0.206, 3.71, 0.268)
      for (const h of [4, 4.45, 6.87]) fine.box(0x28282b, p, h, -0.19, 0.373, 0.315, 0.378)
    }
    site.box(teal, x, 4.03, -0.23, 1.72, 0.51, 0.22)
  }
  for (let i = 0; i < 7; i++) {
    const x = west + 1.308 + i * 2.192
    for (const y of [9.07, 12.92])
      arch(site, fine, x, y, -0.49, 1.417, 2.16, 0.821, teal, random() < 0.28, limestone, random)
    rectangle(site, plane(x, -0.49, 0, 1), limestone, -0.39, 12.31, 2.191, 7.61, 0.048, 0.95, 3.14, 6.302)
  }
  for (let i = 0; i < 36; i++) fine.box(0x513727, west + 0.1 + i * 0.44, 16.23, -0.17, 0.131, 0.281, 0.413)
  const cab = -157.25
  doors(site, fine, -163.6, -150.86, 4, 3.85, 3.2, garnet, v, random)
  for (let i = 0; i < 4; i++) {
    const x = -162.24 + i * 3.32
    for (const y of [9.67, 13.46]) {
      site.box(0x68312c, x, y, v + 0.077, 1.61, 2.463, 0.145)
      rectangle(
        site,
        plane(x, v, 0, 1),
        0x3c4241,
        0,
        y,
        1.34,
        2.24,
        0.162,
        0.644,
        random() < 0.33 ? 0.46 : 0.06,
        -4,
      )
      fine.box(garnet, x, y, v + 0.198, 1.42, 0.11, 0.115)
    }
  }
  flank(-150.59, -44.95, -0.96, 1, 6.1, 9, 3, 3.74, { width: 0.36, height: 0.57, sills: true })
  windows(plane(-167.8, -45.9, 0, -1), 33.44, 7.89, 8, 2, 3.72)
  board(site, signs, 'Aster Cafe', cab, 7.59, -0.45, 5.17, 1.067, '#3d5145', '#e7bd65', 0.69)
  for (const x of [cab - 2, cab, cab + 2]) {
    fine.beam(iron, [x, 8.26, -0.67], [x, 8.492, 0.16], 0.063)
    fine.lamp(x, 8.38, 0.16, 0xffdd92, 0.16, 4.13)
  }
  site.box(0xa2845c, -154.69, 17.42, -8.78, 0.91, 3.934, 0.853, 1, 0, 2.16)
  site.box(iron, -154.69, 19.47, -8.78, 1.08, 0.213, 1.07)
}
function rooftop(site) {
  const map = plane(-70.55, -4.22, -0.352, 0.936)
  const rod = (x, y, a, b, w = 0.084, d = -0.16, e = d) => site.beam(iron, map(x, y, d), map(a, b, e), w)
  for (let i = 0; i <= 6; i++) {
    const u = i * 3.2 - 9.6
    rod(u, 23.45, u, 30.42, 0.11)
    rod(u, 23.56, u, 29.88, 0.117, -4, -0.16)
    if (i < 6) rod(u, 24, u + 3.2, 29.8, 0.067)
  }
  for (const y of [28.6, 30.19]) rod(-9.61, y, 9.61, y, 0.099)
  lettering(site, map, 'ST ANTHONY MAIN', 29.43, 19.55, 1.86, 0xff451d, 4.19, 0.116)
  site.box(0xff5b23, ...map(-7.15, 28.7, 0.124), 0.223, 0.246, 0.213, 1.45, 4.35)
  for (let i = 0; i < 3; i++) {
    const q = (t) => map(-5.1 + t * 14.85, 27.1 - i * 0.618 + 0.355 * Math.sin(t * Math.PI * 8.4), 0)
    for (let j = 0; j < 60; j++) site.beam(0x368fff, q(j / 60), q((j + 1) / 60), 0.113, 0.096, 1.22, 3.35)
  }
}

function eastern(site, fine, signs, { block, cap, flank, windows, random }) {
  block(-126.09, -85.83, -72.52, -34.39, 1.49, 17.42, 0x976445, 0.145)
  cap(-126.09, -85.83, -72.52, -34.39, 17.36)
  flank(-126.09, -72, -35, -1, 8.6, 10, 3, 3.43, { width: 0.49, lit: 0.14 })
  windows(plane(-100.86, -34.39, 0, 1), 14.49, 6.66, 4, 3, 4.19, { sills: true })
  windows(plane(-106, -72.52, 0, -1), 39, 8.43, 10, 3, 3.55)
  site.box(0x514743, -100.86, 8.36, -33.43, 14.4, 0.37, 2.4)
  for (const x of [-107, -101, -95]) site.box(iron, x, 6.05, -32.5, 0.19, 4.7, 0.191)
  block(-126.09, -108.18, -35, -0.98, 1.18, 17.25, 0x774836, 0.138)
  cap(-126.09, -108.18, -35, -0.98, 17.18, 0x78716b, 0x715747)
  doors(site, fine, -125.87, -108.39, 4, 4.56, 3.4, 0x47362b, -0.98, random)
  windows(plane(-117.15, -0.97, 0, 1), 17.6, 10.68, 4, 2, 4.13, {
    width: 0.7,
    height: 0.72,
    lit: 0.26,
    sills: true,
  })
  for (const x of [-126.09, -108.18])
    flank(x, -34, -1.19, x < -115 ? -1 : 1, 6.85, 8, 3, 3.95, { sills: true, height: 0.63 })
  site.beam(0x8a6b53, [-117.15, 8.78, -1.09], [-117.15, 7.88, 3.24], 18, 0.18)
  board(site, signs, 'CABANA CLUB', -117.1, 8.02, 3.29, 6.51, 0.83)
  block(-93.9, -79.34, -34.69, -0.32, 1, 8.77, 0x57372d, 0.18)
  cap(-93.9, -79.34, -34.69, -0.32, 8.8)
  flank(-93.9, -34, -1, -1, 6.31, 7, 1, 4.52, { width: 0.61, panes: 4, sills: true })
  doors(site, fine, -93.69, -79.53, 4, 4.087, 3.7, 0x503432, -0.32, random)
  board(site, signs, 'HIDEAWAY', -86.67, 8.36, -0.072, 6.27, 0.97)
  block(-79.6, -61.24, -34.61, -0.54, 0.74, 24.46, 0xa34c34, 0.145)
  cap(-79.6, -61.24, -34.61, -0.54, 24.37, 0x70615a, 0x753925)
  flank(-61.24, -34.38, -1, 1, 6.31, 8, 5, 3.872, { width: 0.38, height: 0.65 })
  flank(-79.6, -34.38, -1, -1, 11.33, 7, 4, 3.49, { width: 0.38, height: 0.55 })
  windows(plane(-70.4, -34.62, 0, -1), 18.2, 7.46, 6, 4, 4.18)
  for (const y of [9.55, 19.91, 23.72]) site.box(0x8c4b35, -70.42, y, -0.53, 18.65, 0.312, 0.597)
  doors(site, fine, -79.59, -61.26, 4, 4.12, 5, 0x342926, -0.54, random)
  board(site, signs, 'JEFE', -68.24, 8.98, -0.233, 2.04, 0.593)
  for (let i = 0; i <= 4; i++)
    site.box(0x994532, -79.52 + i * 4.53, 13.67, -0.41, 0.48, 20.31, 0.47, 1, 0, 2.14)
  for (let i = 0; i < 8; i++) {
    const x = -78.38 + i * 2.27
    for (const y of [10.38, 13.76, 17.21])
      arch(site, fine, x, y, -0.55, 1.47, 2.06, 0.24, 0x564038, random() < 0.16, 0x99412d, random)
  }
  for (let i = 0; i < 12; i++)
    arch(
      site,
      fine,
      -78.82 + i * 1.526,
      20.69,
      -0.55,
      1,
      1.86,
      0.566,
      0x55332b,
      random() < 0.19,
      0x923b23,
      random,
    )
  rooftop(site)
}

function residences(site, fine, { block, cap, flank, windows, random }) {
  const stone = 0xd6d0c4
  const pearl = 0xdfdbce
  block(-54.4, -25.1, -37.3, -0.24, 0.58, 21.22, stone, 0.464)
  cap(-54.4, -25.1, -37.3, -0.24, 21.19, 0x7f796b, stone)
  block(-58.47, -25, -95.74, -36.11, 2.31, 21.12, limestone, 0.45)
  cap(-58.47, -25, -95.74, -36.11, 21.02, 0x746f64, limestone)
  flank(-58.47, -94, -36.3, -1, 7.3, 13, 4, 3.62, { width: 0.542 })
  for (const x of [-54.4, -25.1]) {
    flank(x, -35.7, -0.98, x < -40 ? -1 : 1, 5.13, 11, 5, 3.55, {
      width: 0.764,
      height: 0.88,
      tint: 0x3f5258,
      lit: 0.158,
    })
    for (let j = 0; j < 6; j++) site.box(stone, x, 12.59, -1.26 - j * 6.45, 0.29, 15.38, 0.53)
  }
  const dark = 0x393938
  doors(site, fine, -54.07, -25.46, 7, 3.31, 3.59, dark, -0.235, random)
  site.box(iron, -39.75, 7.33, 0.218, 28.97, 0.271, 1.342)
  const map = plane(-39.75, -0.237, 0, 1)
  windows(map, 14.7, 8.96, 6, 4, 3.43, { width: 0.88, height: 0.86, panes: 2, lit: 0.24, tint: 0x405658 })
  for (let k = -1; k <= 1; k++) site.box(pearl, -39.75 + k * 4.89, 14.08, -0.1, 0.363, 13.67, 0.472)
  for (const d of [-1, 1]) {
    const x = -39.75 + d * 10.87
    for (const l of [-1, 1]) site.box(pearl, x + l * 2.95, 12.28, -0.12, 1.32, 17.92, 0.51, 1, 0, 2.463)
    for (let j = 0; j < 4; j++) {
      const y = 8.96 + j * 3.43
      const opening = plane(x, -0.239, 0, 1)
      rectangle(site, opening, 0x252a28, 0, y, 4.7, 3.02, 0.06, 0.57)
      rectangle(site, opening, 0x344248, 0, y, 4.03, 2.8, 0.081, 0.53, j === 1 ? 0.51 : 0.03, -4)
      const t = j % 2 ? 0.973 : 0.332
      site.box(dark, x, y - 1.44, t * 0.5 - 0.16, 4.78, 0.21, t + 0.05)
      site.box(0x647579, x, y - 0.934, t - 0.19, 4.56, 0.921, 0.073, 0.773)
      for (const b of [-2.27, -0.76, 0.76, 2.27])
        fine.box(iron, x + b, y - 0.891, t - 0.132, 0.051, 1.055, 0.047)
      fine.box(iron, x, y - 0.374, t - 0.135, 4.72, 0.073, 0.078)
    }
  }
  block(-47, -35, -25, -16, 21.11, 24.47, 0x92877c, 0)
  cap(-47, -35, -25, -16, 24.33)
}

function upperRoofs(site, fine, { random }) {
  for (const [u, v, y, n] of [
    [-195, -13, 15.75, 2],
    [-183.41, -38, 17.12, 2],
    [-180, -14, 15.95, 1],
    [-167, -12, 17, 3],
    [-156, -26, 15.94, 2],
    [-119, -29, 17.29, 3],
    [-116, -57, 17.46, 2],
    [-98, -66, 17.46, 4],
    [-88.2, -19, 8.89, 2],
    [-70, -23, 24.48, 2],
    [-44, -9, 21.29, 3],
  ]) {
    const x = u + random()
    site.box(0x786f60, x, y + 0.31, v + 2 * n, 1.76, 0.55, 3.86 * n)
    site.box(0xbab5ac, x + 1.09, y + 0.28, v + 2 * n, 0.64, 0.52, 3.07 * n)
    for (let j = 0; j < n; j++) {
      const t = v + j * 3.56
      const h = 0.58 + random() * 1.08
      site.box(0xada79b, x, y + h * 0.5 + 0.22, t, 2.04, h, 2.87)
      site.box(0xd3cbb8, x, y + h + 0.27, t, 2.19, 0.184, 3.01)
      site.box(0x544e46, x, y + h + 0.387, t, 1.31, 0.092, 1.42)
      for (let k = 0; k < 4; k++) fine.box(steel, x + 1.03, y + 0.33 + k * h * 0.213, t, 0.063, 0.091, 2.42)
    }
  }
}

function garden(site, fine, landscape) {
  for (const d of [-1, 1]) {
    const x = -138.54 + 7.83 * d
    site.box(0x956743, x, 4.966, -30.45, 8.62, 3.193, 6.3, 1, 0, 2.141)
    site.box(0xc1ad91, x, 6.59, -30.45, 8.83, 0.225, 6.42)
    site.box(0x483328, x, 6.701, -30.53, 8.23, 0.049, 5.95)
    for (let j = 0; j < 6; j++) {
      const p = mainPoint(x - 3.33 + j * 1.37, -29.56 + (j % 2) * 0.93)
      landscape.tree(p.x, 6.54, p.z, 1.63, 1.59, true)
    }
    const p = mainPoint(x, -29.65)
    landscape.tree(p.x, 6.71, p.z, 10.24, 0.913, false)
    fine.beam(iron, [-138.54 + 3.32 * d, 5.21, -23.5], [-138.54 + 3.32 * d, 8.12, -33.87], 0.092)
    for (let i = 0; i <= 4; i++)
      fine.box(iron, -138.54 + 3.32 * d, 4.49 + 0.719 * i, -23.5 - 2.592 * i, 0.063, 1.44, 0.069)
  }
  for (let i = 0; i < 18; i++)
    site.box(
      i % 4 === 1 ? 0xafa188 : 0xc1b59f,
      -138.54,
      4.06 + 0.175 * i,
      -23.46 - i * 0.599,
      7.32,
      0.44,
      0.62,
      1,
      0,
      0.38,
    )
}

function edging(fine, detail, landscape) {
  const lines = [
    [-251.4, 8.63],
    [-128, 9.04],
    [-98.56, 8.96],
    [-24.23, 8.02],
    [-4.72, 8.63],
    [31.45, 11.87],
    [125.42, 12.46],
  ]
  for (let i = 1; i < lines.length; i++) {
    if (i === 4) continue
    const [l, t] = lines[i - 1],
      [r, v] = lines[i]
    const n = Math.ceil((r - l) / 1.58)
    for (let j = 0; j < n; j++) {
      const f = j / n,
        x = l + f * (r - l),
        z = t + (v - t) * f,
        w = (r - l) / n
      const crossing = [-194.5, -156, -128.44, -98.63, -24.13, 125.3].some(
        (p) => Math.abs(p - x - w * 0.5) < 1.82,
      )
      if (crossing) continue
      const y = height(x, z),
        a = height(x + w, z + (v - t) / n)
      const start = [x, y - 0.099, z],
        end = [x + w - 0.017, a - 0.099, z + (v - t) / n]
      fine.beam(j % 3 ? 0xa79e90 : 0xb4a998, start, end, 0.341, 0.351, 0.934, 0, 3)
      const pt = (f, d, h) => [x + w * f, y + (a - y) * f + h, z + ((v - t) / n) * f + d]
      fine.beam(0x61594e, pt(0, 0.232, -0.057), pt(1, 0.232, -0.057), 0.166, 0.129)
      if (j % 18 === 5) {
        detail.beam(iron, pt(0.16, 0.407, -0.1), pt(0.81, 0.407, -0.1), 0.47, 0.26, 0.38)
        for (let k = 0; k < 12; k++) {
          const f = 0.19 + k * 0.054
          detail.beam(0x675851, pt(f, 0.19, 0.036), pt(f, 0.608, 0.036), 0.046, 0.029)
        }
      }
    }
  }
  for (const [x, v] of [
    [-232.04, 3.48],
    [-214.41, 3.59],
    [-181.88, 5.32],
    [-166.81, 1.05],
    [-152.61, 1.01],
    [-128.08, 1.91],
    [-107.17, 2.52],
    [-93.11, 5.19],
    [-65.17, 5.08],
    [-55.39, 2.38],
  ]) {
    const p = mainPoint(x, v)
    const y = height(x, v)
    fine.box(0x6f4936, x, y + 0.28, v, 1.25, 0.681, 0.733, 0.964, 0, 2.136)
    fine.box(0x342b21, x, y + 0.63, v, 1.3, 0.088, 0.81)
    landscape.shade(p.x, p.z, 1.63, 0.54)
    for (let i = -1; i <= 1; i++) {
      const q = mainPoint(x + 0.377 * i, v)
      landscape.tree(q.x, y + 0.5, q.z, 0.91 + 0.16 * i, 1.26, true)
      for (let k = 0; k < 5; k++) {
        const a = x + 0.375 * i + 0.153 * Math.sin(k * 3.42)
        const t = v + 0.239 * Math.cos(k * 2.27)
        const h = y + 0.864 + 0.249 * Math.sin(k * 3 + i) ** 2
        detail.beam(0x4d5b24, [x + 0.375 * i, y + 0.64, v], [a, h, t], 0.024)
        detail.box(k % 2 ? 0xdcae46 : 0xc6624b, a, h, t, 0.119, 0.084, 0.099, 1.39, 0.053)
      }
    }
  }
}

function avenue(site, fine, landscape) {
  for (const [u, v, h] of [
    [-242, 6.98, 12.3],
    [-230, 6.29, 9.8],
    [-212, 6.61, 13.1],
    [-191.3, 6.38, 12.9],
    [-179, 6.9, 10.7],
    [-161, 6.16, 14.5],
    [-144.2, 6.42, 10.8],
    [-135.3, 6.86, 10.7],
    [-118, 6.9, 13.3],
    [-103.9, 6.77, 14.48],
    [-83.94, 6.5, 14.27],
    [-63.7, 6.5, 13.2],
    [-46.3, 6.4, 11.8],
    [-30.7, 6.32, 10.56],
    [-141.5, -9.59, 11.84],
  ]) {
    const p = mainPoint(u, v),
      y = height(u, v)
    landscape.tree(p.x, y - 0.217, p.z, h, 0.943, false)
    landscape.shade(p.x, p.z, 2.64, 0.72)
    site.box(0x463327, u, y - 0.001, v, 1.41, 0.091, 1.39)
    for (const d of [-0.74, 0.74]) {
      fine.box(steel, u, y + 0.053, v + d, 1.54, 0.139, 0.082)
      fine.box(steel, u + d, y + 0.053, v, 0.082, 0.139, 1.48)
    }
  }
  for (const u of [-246.1, -222.82, -196.46, -174.13, -151.3, -128.4, -106.59, -79.8, -58.42, -36.12]) {
    const v = u > -80 ? 7.54 : 7.98,
      y = height(u, v)
    const p = mainPoint(u, v)
    landscape.pool(p.x, p.z, 0.82)
    landscape.shade(p.x, p.z, 1, 0.57)
    fine.box(iron, u, y + 2.207, v, 0.132, 4.54, 0.132)
    for (const [dh, w, h] of [
      [0.349, 0.33, 0.8],
      [0.79, 0.31, 0.19],
      [0.907, 0.23, 0.079],
      [4.23, 0.26, 0.21],
      [4.76, 0.443, 0.132],
      [4.892, 0.231, 0.158],
      [5.043, 0.088, 0.238],
    ])
      fine.box(0x323732, u, y + dh, v, w, h, w)
    fine.box(0xffeac3, u, y + 4.501, v, 0.293, 0.376, 0.293, 0.85, 4.91)
    for (const d of [-0.149, 0.149])
      for (const r of [-0.149, 0.149]) fine.box(iron, u + d, y + 4.5, v + r, 0.038, 0.472, 0.038)
  }
}

function stAnthony({ make, landscape, signs }) {
  const site = make.sections({ survey: mainFrame })
  const fine = make.sections({ survey: mainFrame, range: 147 })
  const detail = make.sections({ survey: mainFrame, range: 61 })
  const facade = architecture(site, fine, 1367)
  cinema(site, fine, signs, landscape, facade)
  historic(site, fine, signs, facade)
  eastern(site, fine, signs, facade)
  residences(site, fine, facade)
  upperRoofs(site, fine, facade)
  garden(site, fine, landscape)
  terraces(site, fine, detail, landscape, signs, height)
  avenue(site, fine, landscape)
  edging(fine, detail, landscape)
}

const court = mainPoint(-147, -6)
export const site = definePlace({
  plantingOrder: 13,
  id: 'st-anthony-main', origin: [court.x, court.z], heading: Math.atan2(mainFrame[2], mainFrame[3]), floor: 4.1,
}, { skin: stAnthony })

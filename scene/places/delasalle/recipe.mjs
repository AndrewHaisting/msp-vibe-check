import { schoolWing } from './wing.mjs'
import { definePlace } from '../define.mjs'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { sides } from '../../library/spans.js'
import { plane, rectangle, drum } from '../../library/profiles.js'
import { lettering, signFrame } from '../../library/ink.js'
import { architecture } from '../../library/architecture.js'
import { orient } from '../../library/craft.js'

const stone = 0xcdb99a,
  white = 0xd6cfc2,
  brown = 0x754a37,
  brick = 0x934938,
  soot = 0x2a2729,
  steel = 0x53575a
const classic = -66.2
const east = [-36.8, -60.3, -0.086, 0.9963]

function bronze({ stamp }, text) {
  return stamp(text, 384, 53, (ctx, w, h) => {
    ctx.fillStyle = '#d2bfa5'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ad987c'
    ctx.lineWidth = 4
    ctx.strokeRect(2, 2, w - 4, h - 4)
    for (const [y, c] of [
      [30, '#fce6c9'],
      [27, '#765a43'],
    ]) {
      lettering(ctx, text, w * 0.5, y, w * 0.859, 27, c, 500)
    }
  })
}
function pane(site, front, u, h, w, height, offset, lit = 0) {
  rectangle(site, front, soot, u, h, w + 0.1, height + 0.1, offset)
  rectangle(
    site,
    front,
    lit ? 0xdfb573 : 0x465364,
    u,
    h,
    w,
    height,
    offset + 0.014,
    lit ? 0.21 : 0.96,
    lit,
    -2,
  )
}
function sconce(site, x, y, z, landscape) {
  const metal = 0x463225
  drum(site, x, z, 0.077, y - 2.43, y - 0.146, metal, 0.81, 8)
  drum(site, x, z, 0.144, y - 0.265, y - 0.175, metal, 0.79, 8)
  for (let j = -2; j <= 2; j++) {
    const u = y + j * 0.072
    const r = 0.191 * Math.sqrt(1 - (j * j) / 6.25)
    drum(site, x, z, r, u - 0.037, u + 0.037, 0xfee2bb, 1, 10, 0xfee2bb, 0, 3.6)
  }
  landscape.pool(x, z, 0.59)
}
function entrance(site, fine, landscape, signs, deck) {
  const x = classic
  const { box, beam } = fine
  const facing = signFrame()
  const front = plane(x, -7.56, 0, 1)
  const y = 8.783
  const z = -6.344,
    step = 0.311,
    rise = 0.17
  const top = (i) => y - i * rise
  const edge = (i) => z + i * step
  const width = 4.22
  site.box(stone, x, y - 0.207, -7.16, width, 0.416, 1.633)
  const count = 13
  site.box(0xb8a386, x, 7.42, -7.13, width + 0.23, 2.48, 1.598)
  const row = (v, h) => [[x - width / 2, h, v], [x + width / 2, h, v]]
  deck([row(-7.81, y), row(z, y), row(edge(count), top(count))])
  for (let i = 1; i <= count; i++) {
    const h = top(i)
    site.box(0xa6927b, x, (h + 5.59) / 2, edge(i - 0.5), width + 0.173, h - 6.01, 0.323, 1, 0, 0.219)
    site.box(0xbaa98f, x, h - 0.122, edge(i - 0.5), width, 0.245, 0.314)
    box(0x8a7760, x, h - 0.16, edge(i), width, 0.031, 0.034)
  }
  const a = edge(count),
    b = 2.05
  for (let i = 0; i < 6; i++) {
    const q = i / 6,
      u = a + (b - a) * q,
      v = a + ((b - a) * (i + 1)) / 6
    beam(0xbab49f, [x, ground(x, u) - 0.041, u], [x, ground(x, v) - 0.041, v], 3.2, 0.179)
  }
  landscape.clear({ x, z: -8 }, { x, z: 2.4 }, 2.89)
  landscape.shade(x, -6.41, 4.9, 0.78)
  for (const s of sides) {
    const u = x + 2.15 * s
    const landing = 8.87
    for (let i = 0; i <= count; i++) {
      const h = top(i)
      site.box(0xa6927b, x, (h + 5.59) / 2, edge(i - 0.5), width + 0.173, h - 6.01, 0.323, 1, 0, 0.219)
      box(stone, u, h - 0.276, edge(i) - 0.18, 0.316, 0.878, 0.354)
      if (i % 3 === 0) box(soot, u, h + 0.629, edge(i) - 0.12, 0.058, 0.945, 0.059)
    }
    site.box(0xb5a182, u, 7.856, -6.953, 0.388, 2.56, 1.54)
    for (const height of [0.394, 0.998]) {
      beam(soot, [u, landing + height, -7.61], [u, landing + height, z], 0.047, 0.05)
      beam(soot, [u, landing + height, z], [u, landing + height - count * rise, a], 0.052, 0.064)
    }
    for (let i = 0; i <= count; i += 0.5) box(soot, u, top(i) + 0.743, edge(i), 0.025, 0.67, 0.022)
    sconce(site, x + 2.45 * s, 11.294, -6.63, landscape)
    box(stone, x + s * 2.44, 7.642, -6.616, 0.62, 2.41, 0.648)
    const center = x + s * 0.59
    site.box(0x473029, center, 10.278, -7.582, 1.181, 2.993, 0.18)
    pane(site, front, s * 0.593, 10.41, 0.884, 2.06, 0.128)
    for (const offset of [-1, 0, 1]) box(soot, center + offset * 0.229, 10.446, -7.383, 0.026, 2.08, 0.051)
    for (let i = 0; i < 6; i++) box(soot, center, 9.535 + i * 0.305, -7.381, 0.915, 0.028, 0.059)
    box(0xb0945f, x + s * 0.135, 9.753, -7.328, 0.052, 0.41, 0.071)
    for (let i = 0; i < 8; i++) {
      const h = 8.997 + i * 0.533
      box(stone, x + 1.538 * s, h, -7.323, 0.205, 0.209, 0.14)
      for (const k of sides)
        beam(
          0xac997a,
          [x + s * 1.538 - 0.17, h + k * 0.179, -7.331],
          [x + s * 1.538 + 0.17, h - k * 0.179, -7.331],
          0.109,
          0.054,
        )
    }
    for (const h of [8.81, 11.91, 12.06, 13.55, 13.72])
      box(stone, x + 1.55 * s, h, -7.406, 0.638, 0.109, 0.372)
    for (let i = 0; i < 4; i++) {
      landscape.garden(x + s * (4.69 + i * 4.77), -6.69, 1.38, 2.48)
      landscape.shade(x + s * (4.69 + i * 4.77), -6.69, 2.35, 0.55)
    }
  }
  for (const u of [-4.24, 4.24]) {
    for (const h of [8.27, 12.31, 16.35]) {
      rectangle(site, front, 0x3a4752, u, h, 2.104, 2.735, -0.256, 0.61, 0, -2)
      box(stone, x + u, h - 1.518, -7.79, 2.482, 0.113, 0.371, 0.79)
    }
  }
  rectangle(site, front, 0x3a4752, 0, 16.42, 3.127, 2.748, -0.248, 0.67, 0, -2)
  for (const s of sides) {
    box(stone, x + s * 0.531, 16.43, -7.756, 0.091, 2.784, 0.131, 0.75)
    for (let i = 0; i < 6; i++) {
      const edge = (i) => [x + s * 1.386 * Math.cos(i * 0.26), 19.916 + 0.61 * Math.sin(i * 0.26), -7.586]
      beam(0xba9f78, edge(i), edge(i + 1), 0.25, 0.084, 0.72)
      box(
        0xc8ab84,
        x + s * (0.12 + i * 0.202),
        19.67,
        -7.641,
        0.083,
        0.63 + 0.18 * Math.sin(i * 0.76),
        0.219,
        0.85,
      )
    }
    for (let i = 0; i < 3; i++)
      box(0xb7976d, x + s * 2.165, 20.64 + 0.23 * i, -7.526, 0.832 - i * 0.116, 0.132, 0.682, 0.843)
  }
  for (let i = 0; i < 16; i++) {
    const p = (t) => [
      x + 0.411 * Math.cos((t * Math.PI) / 8),
      14.369 + 0.454 * Math.sin((t * Math.PI) / 8),
      -7.276,
    ]
    beam(0xbaa183, p(i), p(i + 1), 0.097, 0.082, 0.916)
  }
  box(0xb79c76, x, 14.392, -7.324, 0.098, 0.554, 0.26, 0.71)
  box(0xb79c76, x, 14.464, -7.316, 0.433, 0.109, 0.26, 0.71)
  const center = [x, 11.89, -7.498]
  const ring = (n, r, d) => [
    x + r * Math.cos((n * Math.PI) / 18),
    11.89 + r * Math.sin((n * Math.PI) / 18),
    -7.498 + d,
  ]
  for (let i = 0; i < 18; i++) {
    site.panel(0x2f4145, [center, ring(i, 1.16, 0), ring(i + 1, 1.16, 0)], 0.82, 0.109)
    beam(soot, ring(i, 1.133, 0.032), ring(i + 1, 1.133, 0.032), 0.091, 0.081)
    beam(stone, ring(i, 1.236, 0.113), ring(i + 1, 1.236, 0.113), 0.178, 0.128)
    if (i % 3 === 0) beam(0x604431, center, ring(i, 1.133, 0.016), 0.032, 0.03)
  }
  box(0x49342a, x, 11.904, -7.468, 2.48, 0.142, 0.228)
  site.box(stone, x, 13.646, -7.497, 2.875, 0.453, 0.351)
  facing(bronze(signs, 'DE LA SALLE HIGH SCHOOL'), [x, 13.641, -7.311], 2.759, 0.393, 0, 1)
  box(0xbaaa8f, x, 13.236, -7.207, 0.259, 0.445, 0.223)
  for (const side of sides) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const u = side * (9.33 + i * 5.56)
        if ((side < 0 && i === 1 && j === 2) || (side > 0 && i === 2 && j === 1)) continue
        for (let k = -1.5; k <= 1.5; k++) {
          rectangle(
            site,
            front,
            0x343e48,
            u + k * 1.0125,
            8.27 + j * 4.04,
            1.008,
            2.717,
            -0.266,
            0.59 + 0.28 * Math.sin(5 * k + i + j * 3),
            0,
            -2,
          )
        }
      }
  }
}

function clock(signs) {
  return signs.stamp('DeLaSalle clock', 160, 160, (ctx, w, h) => {
    ctx.fillStyle = '#cdbfae'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#39291e'
    ctx.translate(w / 2, h / 2)
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(-2, -68, 4, 16)
      ctx.rotate(Math.PI / 6)
    }
    ctx.save()
    ctx.rotate(-0.664)
    ctx.fillRect(-3, -38, 6, 50)
    ctx.restore()
    ctx.rotate(0.93)
    ctx.fillRect(-2, -59, 4, 71)
  })
}

function clockTower(site, fine, landscape, signs) {
  const front = plane(1.94, 4.126, 1, 0)
  const face = signFrame(...east)
  const { box } = site
  box(brick, 0.091, 12.426, 4.15, 3.67, 12.94, 8.26, 1, 0, 2.085)
  for (const [y, d] of [
    [17.714, 0.216],
    [18.927, 0.32],
  ])
    box(stone, 0.133, y, 4.15, 3.866, d, 8.46)
  box(0x50413a, 2.065, 17.58, 4.15, 0.392, 0.143, 8.69)
  const fixed = (stamp, y, w, h) => face(stamp, [2.151, y, 4.126], w, h, 1, 0, 0.081)
  box(stone, 1.991, 15.381, 4.126, 0.245, 1.796, 1.796)
  fixed(clock(signs), 15.381, 1.724, 1.724)
  fixed(bronze(signs, 'DeLaSalle'), 9.823, 4.39, 0.731)
  box(soot, 1.932, 7.95, 4.126, 0.153, 2.877, 5.071)
  for (let i = -1.5; i <= 1.5; i++) {
    pane(site, front, i * 1.175, 7.913, 1.065, 2.62, 0.108, i < 0 ? 0.228 : 0)
    if (Math.abs(i) < 1) fine.box(0xb1a18d, 2.118, 7.782, 4.126 - i * 0.44, 0.056, 0.404, 0.059)
  }
  box(0x443a38, 2.045, 9.414, 4.126, 0.486, 0.084, 4.921)
  pane(site, front, 0, 11.918, 4.94, 3.288, 0.156)
  const arch = (t) => front(t * 2.61, 13.427 - 0.476 * t * t, 0.247)
  for (let i = -8; i < 8; i++) {
    fine.beam(brown, arch(i / 8), arch((i + 1) / 8), 0.308, 0.19)
  }
  for (let i = -1; i <= 1; i++) fine.box(soot, 2.158, 11.909, 4.126 + i * 1.482, 0.119, 3.242, 0.097)
  site.box(0xc8bba6, 3.104, 6.384, 4.12, 2.398, 0.28, 5.264)
  for (const s of sides) {
    const v = 4.126 + s * 2.703
    fine.box(soot, 3.14, 6.981, v, 0.121, 1.134, 0.121)
    fine.box(0xe7a439, 3.14, 7.298, v, 0.131, 0.071, 0.131)
    const [x, , z] = site.turn([2.6, 0, v])
    landscape.pool(x, z, 0.72)
  }
}
function auditorium(base, detail, landscape, signs) {
  const site = orient(base, ...east),
    fine = orient(detail, ...east)
  const { block, cap, random, flank, front } = architecture(site, fine, 4862)
  const sand = 0xc7baa7,
    roof = 0x807b75
  block(-46.2, -25.37, -98.26, -20.3, 6.69, 18.365, sand, 0.21)
  block(-42.96, -12.12, -64.13, -21.4, 5.83, 18.32, brown, 0.11)
  cap(-46.2, -25.37, -98.26, -20.3, 18.43, roof)
  cap(-25.38, -12.12, -64.12, -21.4, 18.39, roof)
  block(-25.4, -1.97, -93.16, -38.1, 5.67, 13.82, sand, 0.16)
  block(-13.02, 0.01, -38.11, 16.15, 5.63, 13.782, sand, 0.143)
  block(-46.12, -7.13, -21.4, 11.49, 5.69, 13.78, sand, 0.15)
  cap(-25.43, -1.97, -93.16, -38.1, 13.82, roof)
  cap(-13.02, 0.01, -38.11, 16.15, 13.782, roof)
  cap(-46.12, -7.13, -21.4, 11.49, 13.805, roof)
  for (const [a, b, u, count] of [
    [-93.16, -38.1, -1.972, 12],
    [-38.1, 0, 0.01, 8],
    [8.27, 16.1, 0.01, 2],
  ]) {
    const face = plane(u, (a + b) * 0.5, 1, 0)
    const span = (b - a) / count
    site.box(steel, u + 0.09, 13.734, (a + b) * 0.5, 0.32, 0.322, b - a)
    site.box(soot, u + 0.131, 9.734, (a + b) * 0.5, 0.298, 0.17, b - a)
    for (let j = 0; j <= count; j++) {
      const v = a + j * span
      site.box(0x393637, u + 0.12, 10.22, v, 0.292, 7.13, 0.236)
      if (j === count) continue
      for (let k = 0; k < 3; k++) {
        pane(
          site,
          face,
          b - v - ((k + 0.5) * span) / 3 - (b - a) / 2,
          8.26,
          span / 3 - 0.12,
          2.667,
          0.073,
          random() < 0.15 ? 0.49 : 0,
        )
      }
      if (v < -43 || (v > -37 && v < -6)) {
        const [x, , z] = site.turn([u + 1.64, 0, v + span * 0.49])
        landscape.garden(x, z, 0.71 + random() * 0.43, 1.27)
        landscape.shade(x, z, 1.71, 0.55)
      }
    }
  }
  site.box(brick, -0.81, 10, -41.43, 3.091, 8.267, 6.195, 1, 0, 2.085)
  const rear = plane(0.752, -41.43, 1, 0)
  pane(site, rear, 0, 11.27, 4.474, 2.493, 0.04, 0.146)
  pane(site, rear, 0, 7.887, 4.597, 2.932, 0.056, 0.244)
  site.box(0x5e5552, 1.501, 9.698, -41.43, 2.04, 0.197, 5.02)
  site.box(stone, 2.458, 6.269, -41.43, 3.522, 0.21, 4.76)
  for (const v of [-43.66, -39.2]) site.box(steel, 2.27, 7.915, v, 0.149, 3.5, 0.154)
  front(-45.24, -26.4, -98.26, 15.01, 4, 1, 2.52, { lit: 0.16, height: 0.42, width: 0.62 })
  front(-24.81, -1.98, -93.16, 8.474, 6, 1, 4.54, { lit: 0.11, width: 0.76 })
  site.box(0xac9788, -46.26, 9.016, -58.77, 0.296, 2.1, 78.92, 1, 0, 3)
  for (let i = 0; i <= 13; i++) {
    site.box(i % 4 === 0 ? brown : stone, -46.36, 13.26, -98.09 + i * 5.96, 0.281, 9.41, 0.325)
    if (i % 3 === 1) fine.box(soot, -46.669, 16.92, -98.09 + i * 5.96, 0.36, 0.26, 0.64)
  }
  for (const v of [-21.73, -58.2, -83.4]) {
    const top = v < -60 ? 18.636 : 18.611
    for (let j = 0; j < 3; j++) {
      const x = -39.75 + j * 4.22
      site.box(0x9e9891, x, top + 0.426, v, 3.69, 1.03, 4.218)
      fine.box(0x655f53, x, top + 0.858, v, 3.886, 0.055, 4.47)
      drum(site, x, v, 0.926, top + 0.934, top + 1.061, steel, 0.8, 10, soot)
      for (let k = 0; k < 7; k++) fine.box(0x88837e, x + (k - 3) * 0.24, top + 1.079, v, 0.069, 0.055, 1.672)
    }
  }
  for (const v of [-82, -47, -23, -5, 9]) {
    site.box(0xa29e98, -6.315, 14.217, v, 5.6, 0.524, 2.388)
    for (let i = -2; i <= 2; i++) fine.box(0x67635d, -6.315, 14.502, v + i * 0.473, 5.385, 0.064, 0.059)
  }
  block(-50.33, -45.47, -61.42, -19.8, 7.6, 12.813, brick, 0.11)
  cap(-50.33, -45.47, -61.42, -19.8, 12.813, roof)
  flank(-50.33, -61.29, -20, -1, 10.688, 10, 1, 3.78, { sills: true, lit: 0.193 })
  block(-56.175, -45.95, -19.7, -13.78, 11.622, 14.433, sand, 0.159)
  site.box(steel, -55.48, 10.29, -16.78, 0.26, 3.735, 5.671)
  front(-56.16, -46, -19.7, 12.973, 4, 1, 2.63, { lit: 0.5, width: 0.91, height: 0.78 })
  for (const v of [-55.77, -17.18]) {
    const x = v < -50 ? -50.335 : -46.125
    const gate = plane(x, v, -1, 0)
    site.box(brick, x - 0.195, 10.83, v, 0.539, 4.13, 4.4, 1, 0, 2.11)
    pane(site, gate, 0, 10.62, 3.3, 2.943, 0.496, 0.14)
    site.box(steel, x - 1.05, 12.42, v, 2.326, 0.168, 4.693)
    for (const s of sides) site.box(steel, x - 1.859, 10.62, v + 2.142 * s, 0.152, 3.63, 0.147)
    const [u, , t] = site.turn([x - 0.88, 0, v])
    landscape.pool(u, t, 0.79)
  }
  clockTower(site, fine, landscape, signs)
}
function chapel(site, fine, landscape) {
  const { block, cap, windows, flank, front } = architecture(site, fine, 2853)
  const brick2 = 0x8e4e38
  for (const [x, b, z, d, h] of [
    [-125.67, -90, -54.34, -40.73, 18.34],
    [-101.49, -86, -65.62, -54.19, 18.36],
    [-107.63, -90.01, -40.83, -30.94, 18.42],
    [-116.18, -113.71, -40.76, -34.07, 14.18],
    [-87.54, -80.16, -64.21, -45.73, 18.18],
  ]) {
    block(x, b, z, d, 7.04, h, brick2, 0.097)
    cap(x, b, z, d, h, 0x766c60, 0xb29885)
  }
  const opts = { lit: 0.117, sills: true, height: 0.59, width: 0.42, panes: 2 }
  windows(plane(-98.84, -30.94, 0, 1), 17.46, 9.69, 5, 3, 3.26, opts)
  windows(plane(-116.8, -40.73, 0, 1), 17.35, 9.71, 6, 3, 3.24, opts)
  front(-125.67, -101.46, -54.34, 10.51, 8, 3, 2.919, opts)
  flank(-125.67, -54.34, -40.73, -1, 10.31, 4, 3, 3.059, opts)
  flank(-107.63, -40.83, -30.94, -1, 10.13, 3, 3, 3.127, opts)
  flank(-89.04, -19.74, -8.47, -1, 8.64, 3, 3, 3.885, { width: 0.47, sills: true })
  flank(-85.08, -43.67, -19.64, -1, 9.178, 5, 3, 3.57, opts)
  for (let i = 0; i < 3; i++) {
    const x = -119.2 + i * 10.74
    site.box(0x9b9487, x, 18.97, -46.225, 3.51, 1.14, 3.78)
    site.box(steel, x, 19.56, -46.225, 3.626, 0.109, 3.956)
  }
  site.box(0x938376, -87.196, 19.416, -56.446, 3.633, 2.408, 6.727)
  drum(site, -65.68, -56.43, 1.188, 14, 29.51, brick2, 1, 12, brown, 2.098)
  drum(site, -65.68, -56.43, 1.306, 29.33, 29.815, stone, 1, 12, soot)
  for (const [x, z, w, d] of [
    [-63.45, -163.17, 13.46, 9.03],
    [-63.5, -170.7, 13.02, 6.22],
  ]) {
    block(x - w * 0.5, x + w * 0.5, z - d * 0.5, z + d * 0.5, 6.6, 11.84, brick2, 0.104)
    cap(x - w * 0.5, x + w * 0.5, z - d * 0.5, z + d * 0.5, 11.85)
  }
  front(-69.79, -57.23, -173.81, 10.19, 6, 1, 2.66, opts)
  site.box(0x504336, -70.22, 9.74, -171, 0.192, 2.618, 3.32)
  site.box(0x40343a, -70.7, 11.179, -171, 1.49, 0.139, 4.187)
  for (const z of [-171, -169]) landscape.shade(-70.34, z, 2.36, 0.626)
}
function arcade(site, fine, landscape) {
  function run([x, z], [u, v], n) {
    const length = Math.hypot(u - x, v - z)
    const pitch = length / n
    const side = orient(site, x, z, z - v, u - x)
    const trim = orient(fine, x, z, z - v, u - x)
    const mx = (x + u) * 0.5,
      mz = (z + v) * 0.5
    const y = ground(mx, mz) + 2.18
    side.box(0x72675d, length * 0.5, y + 1.288, 0, length + 0.71, 0.192, 3.375)
    for (const s of sides) {
      side.box(brick, length * 0.5, y + 1.04, s * 1.384, length + 0.62, 0.415, 0.412, 1, 0, 2.091)
      for (let j = 0; j <= n; j++) {
        const x = j * pitch
        side.box(brick, x, y - 1.025, s * 1.384, 0.553, 3.269, 0.48, 1, 0, 2.091)
        trim.box(stone, x, y - 0.107, s * 1.384, 0.698, 0.101, 0.625)
        if (j === n) continue
        const arch = (i, h) => [
          x + pitch * 0.5 - (pitch - 0.388) * 0.5 * Math.cos((i * Math.PI) / 10),
          y + h,
          s * 1.384,
        ]
        for (let i = 0; i < 10; i++) {
          const row = (j) => arch(j, Math.sin((j * Math.PI) / 10) * 0.931)
          trim.beam(0xa45437, row(i), row(i + 1), 0.529, 0.263)
          const h = 0.5 * (row(i)[1] + row(i + 1)[1]) - y
          const a = arch(i + 0.5, (1.005 + h) * 0.5)
          side.box(brick, ...a, Math.abs(row(i + 1)[0] - row(i)[0]) + 0.019, 1.034 - h, 0.39)
        }
      }
    }
    side.box(0xbdaa92, length * 0.5, y - 2.421, 0, length + 0.374, 0.568, 3.02)
    landscape.shade(mx, mz, 4.62, 0.74)
    landscape.clear({ x, z }, { x: u, z: v }, 2.66)
  }
  run([-107.27, -31.19], [-107.27, -23.46], 3)
  run([-107.27, -23.46], [-102.49, -23.46], 2)
  run([-102.49, -23.46], [-93.94, -17.78], 4)
  run([-93.94, -17.78], [-88.84, -17.78], 2)
}
function schoolGrounds({ make, landscape, signs }) {
  const site = make.sections({ survey: [0, 0] })
  const fine = make.sections({ survey: [0, 0], range: 246 })
  entrance(site, fine, landscape, signs, make.deck)
  auditorium(site, fine, landscape, signs)
  chapel(site, fine, landscape)
  arcade(site, fine, landscape)
  yard(site, fine, landscape)
  site.box(0x70665c, -65.09, 19.027, -35.05, 39.987, 0.095, 30.677, 0.741)
  site.box(0x64605c, -66.18, 18.923, -14.264, 45.122, 0.12, 10.91, 0.806)
  for (const x of [-85.046, -45.06]) site.box(0xa57c5e, x, 19.091, -34.981, 0.241, 0.398, 30.943)
  for (const z of [-50.453, -20.357]) site.box(0x968471, -65.061, 19.088, z, 40.16, 0.413, 0.282)
  for (let i = 0; i < 16; i++)
    fine.box(0x857d72, -84.21 + i * 2.54, 19.089, -35.04, 0.05, 0.026, 30.654, 0.793)
}

function yard(site, fine, landscape) {
  for (const [x, z, angle] of [
    [-126.1, -105.21, -0.12],
    [-128.27, -103.24, 0.62],
    [-129.98, -100.77, 1.27],
    [-129.84, -98.7, 1.99],
    [-127.94, -96.9, 2.55],
  ]) {
    const bed = orient(site, x, z, Math.sin(angle), Math.cos(angle))
    const y = ground(x, z)
    bed.box(0x564132, 0, y + 0.219, 0, 1.29, 0.41, 2.455)
    for (const s of sides) {
      bed.box(0x927155, s * 0.68, y + 0.253, 0, 0.11, 0.467, 2.54)
      bed.box(0x927155, 0, y + 0.253, s * 1.224, 1.44, 0.467, 0.135)
    }
    for (const v of [-0.81, 0, 0.81]) {
      const [a, , b] = bed.turn([0, 0, v])
      landscape.garden(a, b, 1.25, 0.902)
      landscape.grass(a, b, 0.906, angle)
    }
    landscape.shade(x, z, 2.16, 0.88)
  }
  const step = orient(site, -136, -109.9, -0.04872, 0.9988)
  for (let i = 0; i < 10; i++) {
    const v = -0.401 - i * 0.808
    const y = 10.232 + i * 0.131
    step.box(stone, 0, y - 0.152, v, 2.311, 0.297, 0.817)
    step.box(0x897c6a, 0, y - 0.059, v + 0.41, 2.322, 0.019, 0.056)
    for (const s of sides) {
      const x = s * 1.059
      step.box(steel, x, y + 0.482, v, 0.064, 0.974, 0.067)
      step.box(stone, s * 1.185, y - 0.231, v, 0.254, 0.685, 0.831)
    }
  }
  for (const s of sides) step.beam(steel, [s * 1.059, 11.088, 0], [s * 1.059, 12.389, -8.239], 0.096, 0.091)
  landscape.clear({ x: -136, z: -109.9 }, { x: -135.6, z: -118.1 }, 2.2)
  for (const s of sides) {
    site.box(soot, -136 + s * 1.1, 10.61, -110.2, 0.069, 1.032, 0.069)
  }
  site.beam(0xbbafa0, [-135.64, 11.327, -117.92], [-135.64, 11.405, -119.237], 2.44, 0.174)
  const booth = orient(site, -135.82, -160.44, -0.1378, 0.9904)
  const panel = plane(2.19, 39.086, 0, 1)
  pane(booth, panel, 0, 12.92, 1.16, 2.362, 0.046, 0.127)
  for (const s of sides) {
    pane(booth, panel, 3.22 * s + -0.42, 13.173, 2.071, 1.03, 0.053)
    booth.box(0x76655b, 2.19 + s * 0.722, 12.902, 39.138, 0.102, 2.451, 0.131)
  }
  booth.box(steel, 2.18, 14.159, 39.484, 2.972, 0.119, 1.138)
  booth.box(stone, 2.18, 11.372, 40.319, 2.093, 0.317, 2.531)
}

export const site = definePlace({
  plantingOrder: 2,
  id: 'delasalle', origin: [-84, -55], floor: 8.2,
}, { skin: [schoolGrounds, schoolWing] })

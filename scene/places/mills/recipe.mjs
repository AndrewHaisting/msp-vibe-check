import { definePlace } from '../define.mjs'
import { cx, cz, along, across, millPoint } from '../../geography/raceway.js'
import { drum, plane } from '../../library/profiles.js'
import { lettering } from '../../library/type.js'
import { architecture, limestone, ochre, iron, steel, metal } from '../../library/architecture.js'

const buff = 0xd1c2a9,
  stained = 0x938774,
  rust = 0x88442c,
  front = -0.59

function goldMedal(site) {
  for (const side of [-1, 1]) {
    const x = side < 0 ? 178.6 : 204.4
    const map = plane(x, 33.3, side, 0)
    const rod = (u, y, v, h, w, d = -0.2, f = d) => site.beam(iron, map(u, y, d), map(v, h, f), w, w, 0.84)
    for (let i = -2; i <= 2; i++) {
      const u = i * 2.9
      rod(u, 60.9, u, 74.83, 0.123)
      rod(u, 61, u, 72, 0.125, -6.85, -0.2)
      if (i === 2) continue
      for (let j = 0; j < 3; j++) {
        const y = 61.2 + j * 4.4
        rod(u, y, u + 2.9, y + 4.4, 0.067)
        rod(u + 2.9, y, u, y + 4.4, 0.067)
      }
    }
    for (const [word, y, width] of [
      ['GOLD', 73.75, 10.2],
      ['MEDAL', 69.35, 12.8],
      ['FLOUR', 64.95, 12.1],
    ]) {
      for (const a of [-0.79, 0.78]) rod(-width / 2, y + a, width / 2, y + a, 0.155, -0.068)
      lettering(site, map, word, y, width, 2.55, 0xffb829, 3.35, 0.285, 0, 0x413530)
    }
  }
}

function elevator(site, fine, { block, cap, front: row, flank, random }) {
  block(154, 211.5, 39, 51.8, -0.9, 12.6, ochre, 0.18)
  cap(154, 211.5, 39, 51.8, 12.6)
  flank(211.5, 39, 51.8, 1, 7.9, 4, 2, 2.72)
  block(175.8, 208.6, 17, 37, -0.77, 38.8, buff, 0)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const x = 177.23 + i * 7.65,
        z = 18.66 + j * 8
      drum(site, x, z, 4.12, -0.91, 39.24, 0xd4cabc, 0.98 + 0.08 * random(), 28, metal, 3)
      drum(site, x, z, 4.165, 38.77, 39.43, stained, 0.9, 28)
      if (!j) {
        drum(site, x, z, 1.15, 39.41, 39.74, metal, 0.82, 12)
        for (const a of [-2.35, 2.35]) fine.box(steel, x + a, 39.94, 15.51, 0.094, 1.11, 0.08)
      }
    }
  for (const y of [39.89, 40.48]) fine.box(steel, 192.56, y, 15.51, 36.24, 0.065, 0.069)
  block(173, 211.64, 22, 39.3, 38.99, 39.81, 0xa89985, 0)
  block(176.77, 206.4, 24.06, 39.1, 39.48, 49.94, 0xbfb3a2, 0)
  block(176.77, 206.4, 28.75, 39.1, 49.86, 61.08, 0xd2c7b6, 0)
  cap(176.77, 206.4, 28.75, 39.1, 61.07)
  cap(176.77, 206.4, 24.06, 28.66, 49.94)
  const slit = { width: 0.23, height: 0.41, lit: 0.094, sills: true }
  row(176.77, 206.4, 24.06, 42.45, 7, 2, 5.06, slit)
  row(176.77, 206.4, 28.75, 53.3, 7, 2, 5.01, slit)
  for (const [x, d] of [
    [176.77, -1],
    [206.4, 1],
  ]) {
    flank(x, 24.06, 39.1, d, 42.45, 4, 2, 5.06, slit)
    flank(x, 28.75, 39.1, d, 53.31, 3, 2, 5.01, slit)
  }
  for (let i = 0; i < 4; i++) {
    const x = 153.8 + i * 5.52
    for (const z of [17.35, 23.54]) {
      drum(site, x, z, 3.08, -0.97, 41.58, 0xc5b7a5, 0.94 + 0.115 * random(), 24, metal, 3)
      drum(site, x, z, 3.115, 41.12, 41.74, stained, 0.93, 24)
    }
    for (let j = 0; j < 8; j++) fine.box(iron, x + 0.5, 4.72 + j * 4.81, 14.29, 0.59, 0.071, 0.155)
  }
  block(153.44, 173.73, 19.18, 24, -1, 41.72, limestone, 0)
  block(150.79, 173.05, 20.16, 28.6, 41.12, 42.66, stained, 0)
  cap(150.76, 173, 20.09, 28.67, 42.63)
  block(150.78, 173.5, 26.83, 39.39, -0.94, 30.9, ochre, 0.19)
  for (let k = 0; k < 2; k++) {
    const x = 150.69 - 0.14 * k
    for (let i = 0; i < 43; i++) fine.box(steel, x, i * 0.99, 17.23, 0.19, 0.07, 0.76)
    fine.box(rust, x, 21.2, 16.85 + k * 0.78, 0.12, 42.53, 0.11)
  }
  site.box(iron, 191.92, 41.13, 39.72, 1.53, 41.67, 1.66)
  for (const v of [150.7, 173.36, 211.21]) {
    fine.box(iron, v, 18.44, 18.21, 0.16, 38.72, 0.18)
  }
  goldMedal(site)
}

function courtyard(site, fine, { block, cap, random }) {
  const palette = [0xc7b399, 0x978876, 0xc6bba8, 0xada08a, 0xb1a695]
  const pick = () => palette[Math.floor(random() * palette.length)]
  const old = (l, r, a, b, y, t, hue = limestone) =>
    block(l, r, a, b, y, t, hue, 0.405, 0.87 + random() * 0.17)
  const pier = (l, r, y, t, hue) => old(l, r, 15, 16.51, y, t, hue)
  function arch(x, y, r, rise, thick) {
    for (let i = 0; i < 9; i++) {
      function end(i) {
        const a = (Math.PI * i) / 9,
          c = Math.cos(a),
          s = Math.sin(a)
        const p = (k, z) => [x + (r + k) * c, y + (rise + k) * s, z]
        return [p(0, 14.938), p(thick, 14.938), p(thick, 16.56), p(0, 16.56)]
      }
      site.loft(pick(), [end(i), end(i + 1)], 0.92)
    }
  }
  block(108.2, 151.9, 11.58, 51, -1.23, front, 0x988773, 0)
  for (let j = 0; j < 2; j++) {
    const z = j ? 41.01 : 19.4
    for (let i = 0; i < 5; i++) {
      const x = 111.78 + i * 5.45
      old(x, x + 0.71, z, z + 7.72, front, front + 0.38, stained)
      old(x + 0.65, x + 3.26, z + 7, z + 7.76, front, front + 0.41, stained)
    }
  }
  const tops = [9.62, 10.45, 9.94, 10.29, 10.74, 11.04, 11.56, 12.77, 14.41]
  for (let i = 0; i < 9; i++) {
    const x = 112.6 + i * 3.35
    const entry = i === 4
    if (!entry) pier(x - 1.677, x + 1.677, -1.17, 3.58)
    else {
      for (const a of [-1, 1]) pier(x + a * 1.44 - 0.245, x + a * 1.44 + 0.245, -0.85, 2.41)
      arch(x, 2.41, 1.26, 0.78, 0.38)
      pier(x - 1.68, x + 1.68, 3.16, 3.65)
      for (const sign of [-1, 1]) {
        const a = x + sign * 1.44
        pier(a - 0.25, a + 0.25, 2.4, 3.24)
        fine.box(steel, x + sign * 1.13, 1.02, 15.77, 0.105, 3.29, 0.098)
        fine.box(iron, x + sign * 1.82, 1.65, 14.97, 0.78, 0.62, 0.092)
        for (let k = 0; k < 5; k++)
          fine.box(0xcdad76, x + sign * 1.82, 1.52 + k * 0.067, 14.916, 0.27 + k * 0.056, 0.019, 0.012)
      }
      for (const side of [-1, 1]) {
        const u = x + side * 1.13
        for (let j = 0; j <= 22; j++) fine.box(steel, u, 0.03, 16.7 + j * 1.46, 0.065, 1.21, 0.064)
        for (const y of [-0.33, 0.55]) fine.box(steel, u, y, 33.24, 0.065, 0.06, 32.85)
      }
      block(x - 1.22, x + 1.22, 12.2, 51, front, -0.44, 0x76665a, 0)
    }
    for (let j = 0; j < 2; j++) {
      const y = 3.53 + j * 3.57
      pier(x - 1.679, x - 0.55, y, y + 2.11)
      pier(x + 0.55, x + 1.679, y, y + 2.11)
      arch(x, y + 1.98, 0.55, 0.23, 0.27)
      pier(x - 1.689, x + 1.689, y + 2.21, j ? Math.max(y + 2.42, tops[i]) : y + 3.61)
      fine.box(0x938473, x, y - 0.04, 15.59, 1.35, 0.166, 1.83)
      fine.box(0x513e36, x, y + 0.88, 15.8, 1.12, 0.071, 0.08)
      fine.box(0x413834, x, y + 0.91, 15.8, 0.08, 1.97, 0.07)
    }
    for (let j = 0; j < 5; j++) {
      const u = x - 1.39 + 0.66 * j
      pier(u - 0.34, u + 0.34, tops[i] - 0.06, tops[i] + random() * 0.92, pick())
      if (!entry && random() < 0.52) {
        const vy = (1 + Math.floor(random() * 6)) * 0.405
        fine.box(0xada08a, u, vy + 0.21, 14.995, 0.53 + random() * 0.25, 0.389, 0.094, 0.92, 0, 2.405)
      }
    }
    if (!entry) {
      site.box(0x776452, x, 2.72, 14.91, 0.69, 0.35, 0.27)
      for (let j = 0; j < 2; j++) {
        const u = x + (j - 0.5) * 2.93
        fine.box(stained, u, 5.71, 14.97, 0.46, 0.32, 0.21, 0.79)
        fine.box(iron, u, 5.66, 14.85, 0.12, 0.095, 0.044)
      }
    }
  }
  for (const [x, side] of [
    [111.35, -1],
    [140.05, 1],
  ]) {
    for (let i = 0; i < 10; i++) {
      const z = 17.44 + 3.41 * i
      const height = (side < 0 ? 11.39 : 15.66) + i * (side < 0 ? 1.23 : 2.08) + random() * 1.88
      old(x - 0.65, x + 0.65, z - 1.72, z + 1.72, -1.21, 3.58)
      let y = 3.58
      for (; y < height; y += 3.56) {
        old(x - 0.65, x + 0.65, z - 1.72, z - 0.53, y, y + 2.34)
        old(x - 0.65, x + 0.65, z + 0.53, z + 1.72, y, y + 2.34)
        old(x - 0.65, x + 0.65, z - 0.54, z + 0.54, y + 2.06, y + 2.38)
        old(x - 0.66, x + 0.66, z - 1.72, z + 1.72, y + 2.33, y + 3.58)
      }
      let edge = z - 1.7
      while (edge < z + 1.63) {
        const width = 0.36 + 0.63 * random()
        const h = y + 0.28 + random() * 0.61
        old(x - 0.64, x + 0.57, edge, edge + width, y - 0.07, h, pick())
        fine.box(
          pick(),
          x,
          h + 0.084,
          edge + 0.5 * width,
          0.81 + random() * 0.25,
          0.185 + random() * 0.31,
          width * 0.78,
        )
        edge += width
      }
    }
    site.box(rust, x - side * 0.8, 8.27, 33.85, 0.29, 0.42, 34.61)
    for (let i = 0; i < 4; i++) {
      const z = 17.22 + i * 9.01
      site.box(rust, x - side * 0.86, 5.93, z, 0.34, 13.27, 0.29)
      site.beam(rust, [x - side * 0.86, 5.59, z], [x - side * 0.86, 8.27, z + 2.86], 0.23)
    }
  }
  site.box(rust, 125.82, 8.27, 16.82, 28.08, 0.42, 0.32)
  for (const x of [111.95, 122.23, 129.15, 139.18]) {
    site.box(iron, x, 8.48, 17.24, 0.74, 0.74, 0.58)
    site.lamp(x, 8.4, 17.56, 0xffb857, 0.37, 6)
  }
  block(102.68, 110.78, 14.68, 27, -1.11, 7.22, stained, 0.39)
  cap(102.68, 110.78, 14.68, 27, 7.22)
  block(97, 110.78, 32, 41.59, -0.97, 7.12, ochre, 0.19)
  block(87, 110.78, 41, 51.78, -1.18, 11.21, limestone, 0.36)
  cap(87, 110.78, 41, 51.78, 11.23)
  cap(97, 110.78, 32, 41.59, 7.14)
  block(92, 110.67, 13.7, 43, -1.04, -0.32, 0x837567, 0)
  for (const z of [32.49, 41.79, 45.12])
    for (let j = 0; j < 2; j++) {
      fine.box(iron, 96.1, 0.91, z + j * 1.26, 0.14, 2.57, 0.14)
      fine.box(iron, 96.1, 0.91, z + j * 1.26, 0.27, 0.18, 0.27)
    }
  for (let i = 0; i < 4; i++) {
    const x = 88.12 + i * 3.54
    fine.box(steel, x, 0.17, 14.44, 0.118, 1.78, 0.12)
    fine.box(steel, x, 1.11, 14.44, 0.179, 0.11, 0.18)
    if (i) fine.box(steel, x - 1.77, 0.98, 14.44, 3.54, 0.067, 0.093)
  }
  block(140.65, 150.93, 14.51, 26.55, -1, 10.63, 0x947359, 0.18)
  cap(140.65, 151, 14.51, 26.55, 10.66)
}
function museum(site, fine, parts) {
  const { block, cap, windows, front: row, flank } = parts
  block(110.64, 150.4, 51, 89.16, -1.16, 37.18, 0xb39c7a, 0.27)
  cap(110.64, 150.4, 51, 89.16, 37.18)
  block(111, 140.1, 50.2, 51.61, -1.2, 36.58, 0x43525a, 0)
  const glass = { width: 0.972, height: 0.935, lit: 0.48, tint: 0x507483, panes: 4, glow: 1.25 }
  row(111, 140.1, 50.2, 2, 13, 8, 4.46, glass)
  for (let j = 0; j < 9; j++) site.box(iron, 125.52, j * 4.46 - 0.28, 49.87, 29.42, 0.29, 0.68)
  for (let i = 0; i < 14; i++) fine.box(iron, 111 + i * 2.242, 18.11, 49.91, 0.146, 36.74, 0.54)
  block(134.35, 140.15, 37.34, 50.58, -0.95, 42.72, 0x3e4e52, 0)
  cap(134.35, 140.15, 37.34, 50.58, 42.73, metal, iron)
  row(134.35, 140.15, 37.34, 1.78, 3, 11, 3.89, { ...glass, lit: 0.18 })
  flank(134.35, 37.34, 50.51, -1, 1.78, 6, 11, 3.89, { ...glass, lit: 0.18 })
  block(140.1, 150.56, 26.44, 51.33, -0.95, 30.24, 0xbd966c, 0.214)
  cap(140.1, 150.56, 26.44, 51.33, 30.25)
  block(140.41, 150.31, 37.34, 51.33, 30.21, 38.11, ochre, 0.22)
  cap(140.41, 150.31, 37.34, 51.33, 38.13)
  row(140.1, 150.56, 26.44, 2.59, 3, 7, 4.03, { width: 0.35, sills: true })
  row(140.41, 150.31, 37.34, 32.25, 3, 2, 3.91, { width: 0.31 })
  for (const x of [134.5, 136.21, 138.19, 139.96]) site.box(iron, x, 22.76, 37.17, 0.18, 45.68, 0.29)
  site.box(0xe3d1bb, 137.19, 45.53, 37.45, 5.71, 4.43, 0.31, 1, 0.23)
  site.box(0x982e18, 137.19, 45.53, 37.25, 5.39, 4.15, 0.21, 1, 0.45)
  const board = plane(137.19, 37.12, 0, -1)
  for (const [word, y] of [
    ['MILL', 46.56],
    ['CITY', 44.64],
  ])
    lettering(site, board, word, y, 4.84, 1.5, 0xffecd8, 1.05, 0.056)
  row(140.72, 150.91, 14.51, 3.15, 4, 2, 4.34, { width: 0.39, sills: true })
  row(102.72, 110.78, 14.68, 2.12, 3, 1, 4.15, { sills: true })
  row(97, 110.78, 32, 2.76, 5, 1, 4.83)
  flank(102.68, 14.68, 27, -1, 2.04, 4, 1, 4.42, { sills: true })
  flank(97, 32, 41, -1, 2.76, 3, 1, 4.83)
  flank(87, 41, 51.78, -1, 2.34, 4, 2, 4.19)
  row(87, 110.78, 41, 2.34, 8, 2, 4.19)
  const back = plane(130.52, 89.16, 0, 1)
  windows(back, 39.72, 8.19, 11, 6, 4.98, { sills: true, width: 0.49 })
  site.box(steel, 130.49, 10.74, 90.38, 39.87, 0.35, 2.86)
  lettering(site, plane(130.5, 91.39, 0, 1), 'MILL CITY MUSEUM', 11.58, 15.88, 0.89, 0xffb839, 3.87, 0.15)
  block(119, 127.6, 65.91, 83, 37.03, 40.19, stained, 0.24)
  block(139.24, 144.2, 67.05, 80.81, 37.16, 39.09, metal, 0)
  block(86.8, 110.59, 51.87, 89.31, -1.08, 47.46, 0xb99e7c, 0.22)
  cap(86.8, 110.59, 51.87, 89.31, 47.46)
  const grids = { width: 0.89, height: 0.796, lit: 0.266, tint: 0x46535d, panes: 4 }
  row(86.8, 110.59, 51.87, 3, 5, 9, 5.16, grids)
  windows(plane(98.68, 89.31, 0, 1), 23.77, 8.16, 5, 8, 5.16, grids)
  flank(86.8, 51.87, 89.31, -1, 2.99, 8, 9, 5.16, grids)
  flank(110.59, 51.87, 89.31, 1, 39.12, 8, 2, 5.16, grids)
  for (let i = 0; i < 6; i++)
    site.box(0xbca384, 87.14 + i * 4.594, 23.52, 51.72, 0.55, 47.72, 0.62, 1, 0, 2.21)
  for (let j = 1; j < 9; j++) site.box(0xbd9e76, 98.67, 5.16 * j + 0.31, 51.72, 23.72, 0.31, 0.42)
  block(91.52, 105, 68.79, 81.51, 47.41, 52.35, 0x857567, 0.23)
  for (const x of [93.89, 102.46]) {
    drum(site, x, 60, 2.89, 47.47, 54.48, iron, 0.86, 20)
    drum(site, x, 60, 3.12, 54.26, 55.32, 0x584840, 0.92, 20)
    drum(site, x, 60, 2.98, 55.32, 55.58, 0x342e2e)
  }
  for (const [x, z] of [
    [104, 52],
    [109, 65],
    [129.4, 64],
    [137, 76],
    [142, 56],
  ]) {
    site.box(metal, x, 48.21 - (x > 115 ? 10.27 : 0), z, 2.84, 1.71, 3.82)
  }
}

function star(site) {
  const map = plane(-12.47, 29.95, 0, -1)
  const line = (x, y, u, v, d = -0.1, b = d, w = 0.081) => site.beam(iron, map(x, y, d), map(u, v, b), w)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 1.99
    line(x, 42.54, x, 52.68, -0.12, -0.12, 0.12)
    line(x, 42.54, x, 50.68, -3.25, -0.1)
    if (j < 3) for (let i = 0; i < 3; i++) line(x, 42.6 + 3 * i, x + 1.99, 45.6 + 3 * i)
  }
  for (const y of [43, 44.43, 48.51]) line(-3.04, y, 3.04, y)
  const star = 48.57
  function point(i) {
    const r = i % 2 ? 1.02 : 2.19,
      a = Math.PI * 0.2 * i
    return map(Math.sin(a) * r, star - Math.cos(a) * r, 0.09)
  }
  for (let i = 0; i < 10; i++) {
    const center = map(0, star, 0.58)
    site.panel(i % 2 ? 0xb1481f : 0xe87c32, [center, point(i), point(i + 1)], 1.13, 0.93)
    site.panel(iron, [center, point(i + 1), point(i)])
    site.beam(iron, point(i), point(i + 1), 0.086)
    site.beam(iron, point(i), center, 0.054)
  }
  for (const sign of [-1, 1]) {
    const arc = -sign * 0.082
    const h = sign === 1 ? 52.7 : 45.46
    for (let i = -6; i < 6; i++)
      for (const edge of [-0.51, 0.52]) {
        const u = i * 0.563,
          v = u + 0.563
        line(u, h + arc * u * u + edge, v, h + arc * v * v + edge, -0.037, -0.037, 0.062)
      }
    lettering(site, map, sign === 1 ? 'NORTH STAR' : 'BLANKETS', h, 6.83, 1.034, 0xff9a46, 1.86, 0.135, arc)
  }
}
function northStar(site, fine, { block, cap, front: row, windows, flank }) {
  block(-15.37, 1.68, 14.8, 35.24, -1.02, 16.9, buff, 0.196)
  cap(-15.37, 1.68, 14.8, 35.24, 16.9)
  block(-15.39, 24.89, 34.42, 59.71, -1.21, 25.65, 0xb99c79, 0.171)
  cap(-15.39, 24.89, 34.42, 59.71, 25.65)
  block(24.32, 36.11, 41.33, 70.14, -1.42, 26.77, ochre, 0.162)
  cap(24.32, 36.11, 41.33, 70.14, 26.77)
  block(25.19, 33.77, 52.38, 63.97, 26.7, 33.06, 0xbda883, 0.168)
  block(-15.41, -9.54, 28.75, 35.41, 16.71, 42.48, 0xccb69b, 0.165)
  cap(-15.41, -9.54, 28.75, 35.41, 42.5, metal, limestone)
  for (const h of [18.1, 25.29, 30.28, 36.42]) block(-15.46, -9.5, 28.69, 35.43, h, h + 0.69, stained, 0.169)
  const single = { width: 0.51, height: 0.597, sills: true, lit: 0.26 }
  row(-15.37, 1.68, 14.8, 2.27, 7, 4, 4.023, single)
  flank(-15.37, 14.8, 34.4, -1, 2.27, 8, 4, 4.023, single)
  flank(1.68, 14.8, 34.4, 1, 2.27, 8, 4, 4.023, single)
  for (let i = 0; i < 7; i++) fine.box(ochre, -14.12 + 2.438 * i, 15.73, 14.693, 1.71, 0.21, 0.39)
  const bays = { width: 0.78, height: 0.628, lit: 0.27 }
  row(1.68, 24.89, 34.42, 2.49, 7, 6, 4.117, bays)
  row(-9.54, 1.68, 34.42, 18.96, 4, 2, 4.1, bays)
  row(24.89, 36.11, 41.33, 2.49, 4, 6, 4.29, bays)
  windows(plane(4.75, 59.71, 0, 1), 40.27, 6.84, 12, 5, 4.09, bays)
  flank(36.11, 41.33, 70.14, 1, 2.49, 8, 6, 4.27, bays)
  flank(-15.39, 35.41, 59.71, -1, 2.49, 8, 6, 4.117, bays)
  star(site)
}

function mills({ make, landscape }) {
  const site = make.sections()
  const fine = make.sections({ range: 218 })
  const parts = architecture(site, fine, 1745)
  for (const [l, r, v, w] of [
    [-8, 22, 30, 14],
    [98, 201, 27, 14],
    [99, 141, 54, 18],
  ]) {
    const point = (s) => {
      const [x, z] = millPoint(s, -v)
      return { x, z }
    }
    landscape.clear(point(l), point(r), w)
    for (let j = l; j < r; j += 3) landscape.shade(...millPoint(j, 14 - v), 5.5, 0.48)
  }
  landscape.pool(...millPoint(126, -13), 1.61)
  landscape.pool(...millPoint(105, -13), 0.93)
  northStar(site, fine, parts)
  elevator(site, fine, parts)
  courtyard(site, fine, parts)
  museum(site, fine, parts)
}

function skyline({ make }) {
  const site = make.sections()
  const { block } = architecture(site, site, 1745)
  block(154, 211.5, 39, 51.8, -0.9, 12.6, ochre, 0.18)
  block(175.8, 208.6, 17, 37, -0.77, 38.8, buff, 0)
  block(173, 211.64, 22, 39.3, 38.99, 39.81, 0xa89985, 0)
  block(176.77, 206.4, 24.06, 39.1, 39.48, 49.94, 0xbfb3a2, 0)
  block(176.77, 206.4, 28.75, 39.1, 49.86, 61.08, 0xd2c7b6, 0)
  block(153.44, 173.73, 19.18, 24, -1, 41.72, limestone, 0)
  block(150.79, 173.05, 20.16, 28.6, 41.12, 42.66, stained, 0)
  block(150.78, 173.5, 26.83, 39.39, -0.94, 30.9, ochre, 0.19)
  block(102.68, 110.78, 14.68, 27, -1.11, 7.22, stained, 0.39)
  block(140.65, 150.93, 14.51, 26.55, -1, 10.63, 0x947359, 0.18)
  block(110.64, 150.4, 51, 89.16, -1.16, 37.18, 0xb39c7a, 0.27)
  block(134.35, 140.15, 37.34, 50.58, -0.95, 42.72, 0x3e4e52, 0)
  block(86.8, 110.59, 51.87, 89.31, -1.08, 47.46, 0xb99e7c, 0.22)
  block(91.52, 105, 68.79, 81.51, 47.41, 52.35, 0x857567, 0.23)
  block(-15.37, 1.68, 14.8, 35.24, -1.02, 16.9, buff, 0.196)
  block(-15.39, 24.89, 34.42, 59.71, -1.21, 25.65, 0xb99c79, 0.171)
  block(24.32, 36.11, 41.33, 70.14, -1.42, 26.77, ochre, 0.162)
  block(25.19, 33.77, 52.38, 63.97, 26.7, 33.06, 0xbda883, 0.168)
  block(-15.41, -9.54, 28.75, 35.41, 16.71, 42.48, 0xccb69b, 0.165)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++)
      drum(site, 177.23 + i * 7.65, 18.66 + j * 8, 4.12, -.91, 39.43, 0xd4cabc, 1, 8, metal)
  for (const x of [93.89, 102.46]) drum(site, x, 60, 2.98, 47.47, 55.58, iron, .86, 8)
  star(site)
  goldMedal(site)
}

export const site = definePlace({
  id: 'mills', origin: [cx, cz], heading: Math.atan2(across, along), floor: -0.59, hold: 1.4, distant: skyline,
}, { skin: mills })

import { ground } from '../geography/ground.js'
import { trim, edges, ring } from '../library/craft.js'
import { architecture, iron, metal, steel } from '../library/architecture.js'
import { drum, plane, rectangle } from '../library/profiles.js'
import { markStrip } from '../geography/lines.js'
import { lettering } from '../library/type.js'
import { archLight, mainFrame, mainBlock, mainPoint } from '../geography/main-street.js'

const stone = 0xc1b49f,
  warm = 0xb79976,
  shade = 0x8b7968,
  red = 0x783b30

export const millBlock = (x, z) => mainBlock(x, z, 0, 124, -42, 2) || mainBlock(x, z, 60, 186, -100, -62)

function neon(site) {
  const map = plane(109.8, -23.25, -Math.SQRT1_2, Math.SQRT1_2)
  function rod(u, y, v, h, w, back = -0.3, end = back) {
    site.beam(steel, map(u, y, back), map(v, h, end), w, w, 0.9)
  }
  for (let i = -5; i <= 5; i++) {
    const u = i * 2.36
    rod(u, 61.1, u, 71.52, 0.097)
    rod(u, 61.1, u, 71, 0.112, -3, -0.3)
    if (i === 5) continue
    for (let j = 0; j < 3; j++) {
      const y = 61.4 + j * 3.3
      rod(u, y, u + 2.36, y + 3.3, 0.055)
      rod(u + 2.36, y, u, y + 3.3, 0.055)
    }
  }
  for (const y of [62.3, 64.3, 65.26, 67.23, 68.3, 71.28]) rod(-11.85, y, 11.85, y, 0.099, -0.095)
  const tint = 0xff2422
  let x = -11.56
  for (const [glyph, w, dy, h] of [
    ['P', 2.28, 0, 3.51],
    ['l', 1.04, 0, 2.63],
    ['l', 1.16, 0, 3.54],
    ['l', 1.16, 0, 3.54],
    ['S', 2.02, 0, 2.58],
    ['b', 2.23, 0, 3.56],
    ['u', 2.19, 0, 2.5],
    ['r', 1.89, 0, 2.59],
    ['y', 2.39, -0.84, 3.36],
    ["'", 0.84, 2.34, 1.47],
    ['S', 1.94, 0, 2.58],
  ]) {
    const cx = x + w / 2
    lettering(
      site,
      (a, b, d) => map(a + cx, b, d),
      glyph,
      67.96 + dy + h / 2,
      w,
      h,
      tint,
      5.9,
      0.24,
      0,
      0x6f2a22,
    )
    if (w === 1.04) site.box(tint, ...map(cx, 71.15, 0.1), 0.54, 0.55, 0.5, 1.42, 5.9)
    x += w + 0.28
  }
  lettering(site, map, 'BEST FLOUR', 65.68, 22.66, 2.14, tint, 5.5, 0.23, 0, 0x691e13)
}

function tank(site, fine) {
  const x = 72.9,
    z = -28.59
  const points = ring(4, 4.81, 4.81, Math.PI / 4)
  const at = ([u, v], y, k = 1) => [x + u * k, y, z + v * k]
  edges(points, (a, b) => {
    site.beam(0xbdb8b4, at(a, 48.12), at(a, 58.03, 0.74), 0.292, 0.29, 1, -1.84)
    for (let i = 0; i < 2; i++) {
      const y = 48.4 + i * 4.61,
        k = 1 - 0.13 * i
      site.beam(0x98989c, at(a, y, k), at(b, y, k), 0.15, 0.22, 1, -1.14)
      site.beam(metal, at(a, y, k), at(b, y + 4.61, k - 0.13), 0.08)
      site.beam(metal, at(b, y, k), at(a, y + 4.61, k - 0.13), 0.08)
    }
  })
  drum(site, x, z, 0.424, 48, 58, metal, 1, 12, null, 0, -1.2)
  drum(site, x, z, 3.28, 57.09, 63.65, 0xf1dfbc, 1.2, 28, null, 0, 1.55)
  for (const [y, r, t, g] of [
    [57.43, 3.64, steel, 0.08],
    [63.65, 3.45, 0x95644a, 0.39],
    [58.97, 3.3, 0xceb18a, 0.53],
    [61.51, 3.3, 0xccad84, 0.53],
  ])
    drum(site, x, z, r, y - 0.1, y + 0.066, t, 1, 28, null, 0, g)
  edges(ring(28), (a, b, i) => {
    site.panel(
      i % 3 ? 0xac7650 : 0xb57e52,
      [at(a, 63.71, 3.54), at([0, 0], 66.27), at(b, 63.71, 3.54)],
      1,
      0.59,
    )
    let p = at(a, 57.17, 3.29),
      q = at(b, 57.17, 3.29)
    for (let j = 1; j <= 6; j++) {
      const theta = (j * Math.PI) / 12,
        y = 57.17 - 3.04 * Math.sin(theta),
        k = 3.29 * Math.cos(theta)
      const r = at(a, y, k),
        s = at(b, y, k)
      site.panel(0xd4d1cf, [p, q, s, r], 0.95, -1.86)
      p = r
      q = s
    }
    fine.beam(steel, at(a, 57.53, 3.55), at(a, 58.46, 3.55), 0.062)
    fine.beam(steel, at(a, 58.42, 3.55), at(b, 58.42, 3.55), 0.085)
  })
  for (const d of [-0.32, 0.32]) fine.box(steel, x - 3.86, 56.24, z + d, 0.081, 16.28, 0.088)
  for (let y = 48.42; y < 64.4; y += 0.37) fine.box(steel, x - 3.86, y, z, 0.074, 0.058, 0.72)
  site.box(iron, x, 66.45, z, 0.185, 0.83, 0.185)
}

function bins(site, fine, { block, cap, windows, flank, random }) {
  for (let col = 0; col < 16; col++) {
    const u = 64.28 + col * 7.74
    for (let row = 0; row < 4; row++) {
      if (row !== 0 && row !== 3 && col !== 0 && col !== 15) continue
      const v = -69.14 - row * 7.85
      drum(site, u, v, 4.07, 3.2, 38.35, 0xe3dfd7, 0.95 + 0.12 * random(), 24, 0xccc5b5, 3)
    }
  }
  block(63, 182, -93, -68, 5, 38.21, 0xc7c0ab, 1)
  block(60, 184.7, -94.15, -67.93, 38.05, 41.37, 0xd6d3ce, 1)
  cap(60, 184.7, -94.15, -67.93, 41.4, 0x9a9189)
  for (let j = 0; j < 2; j++) {
    const v = j ? -94.15 : -67.93
    windows(plane(122.3, v, 0, j ? -1 : 1), 123.3, 39.86, 16, 1, 3, { width: 0.16, height: 0.4, lit: 0 })
    for (let i = 1; i < 16; i++) fine.box(0xa1978b, 60 + 7.76 * i, 39.67, v, 0.14, 3.46, 0.217)
  }
  block(102.3, 118.4, -77, -64.7, 38, 61.3, 0xeeeae0, 1)
  cap(102.3, 118.4, -77, -64.7, 61.21)
  block(102, 118.65, -77.43, -64.27, 57.94, 58.25, 0xa29b91, 0)
  flank(102.3, -76.5, -65, -1, 45, 3, 4, 4.3, { lit: 0, width: 0.32, height: 0.49 })
  windows(plane(110, -64.68, 0, 1), 14.1, 44.2, 3, 4, 4.37, { lit: 0.15, width: 0.37, height: 0.36 })
  for (const [u, y, h] of [
    [110.1, 48.72, 46.34],
    [106.73, 40.63, 37.65],
  ]) {
    site.beam(0xb6b2ac, [u, y, -36], [u, h, -66.8], 2.34, 2.49, 0.83)
    for (const k of [-1, 1])
      for (const r of [-1.23, 1.25])
        site.beam(0x675449, [u + 1.17 * k, y + r, -36], [u + 1.17 * k, h + r, -66.8], 0.15, 0.151)
    for (let i = 0; i < 16; i++)
      fine.box(0x77695f, u, y + ((h - y) * i) / 16, -36.72 - i * 1.84, 2.44, 2.53, 0.081)
  }
}

function headhouse(site, fine, { block, cap, flank, windows, random }) {
  const brown = 0xa2896e
  block(52, 97.62, -37.59, -7.34, 6, 48.46, brown, 0.144)
  cap(52, 97.62, -37.59, -7.34, 48.24, 0x9f9184, 0x8e775b)
  block(52, 58.85, -14, -6.8, 18.12, 39.44, 0x887966, 0.17)
  windows(plane(78, -7.34, 0, 1), 38.24, 21.18, 7, 6, 4.32, {
    width: 0.642,
    height: 0.582,
    lit: 0.18,
    sills: true,
    panes: 4,
  })
  windows(plane(74.23, -37.6, 0, -1), 43.1, 18.93, 9, 7, 4.42, { lit: 0.15 })
  flank(52, -37.12, -7.46, -1, 39.6, 6, 2, 4.15)
  for (let i = 0; i <= 7; i++)
    site.box(0x967856, 58.9 + i * 5.461, 32.7, -7.31, 0.64, 28.79, 0.416, 1, 0, 2.16)
  for (let i = 0; i < 4; i++) {
    const y = 19.45 + random() * 0.48
    const u = 101.43 + 6.24 * i
    drum(site, u, -13.24, 3.26, 6, y + 20.32, 0x813e32, 0.93 + 0.11 * random(), 22, 0x645246, 2.27)
    drum(site, u, -13.24, 3.28, y + 19.88, y + 20.35, 0x725649, 0.9, 22)
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      drum(
        site,
        121.08,
        -14.13 - j * 8 - i * 1.83,
        2.59,
        4.4,
        32.3,
        red,
        0.81 + 0.29 * random(),
        18,
        null,
        2.18,
      )
  block(97.63, 121.05, -37.8, -15.13, 3.4, 61.42, red, 0.18)
  block(98.2, 123.48, -38.1, -10.08, 39.57, 50.88, 0x74372b, 0.166)
  block(97.72, 118.6, -37.43, -13.33, 11.8, 39.78, 0x6d372a, 0.19)
  cap(98.2, 123.48, -38.1, -10.08, 50.92, 0x847e76, 0x774734)
  cap(97.63, 121.05, -37.8, -15.13, 61.39, 0x6e6459, 0x764337)
  block(113.2, 120.4, -37.02, -31.36, 61.45, 64.82, 0x938676, 0.14)
  cap(113.2, 120.4, -37.02, -31.36, 64.71)
  for (const [u, v, n, w] of [
    [109.34, -15.12, 1, 22.9],
    [109.34, -37.81, -1, 22.9],
    [97.61, -26.52, -1, 21.44],
    [121.07, -26.52, 1, 21.44],
  ]) {
    const front = u === 109.34
    const map = plane(u, v, front ? 0 : n, front ? n : 0)
    windows(map, w, 52.46, 4, 2, 5.33, { width: 0.24, height: 0.36, lit: 0.21, sills: true })
  }
  flank(123.5, -37, -11, 1, 42.24, 4, 2, 5.36, { width: 0.22, height: 0.34 })
  flank(121.07, -37, -14, 1, 35.68, 4, 1, 5.36, { width: 0.22, height: 0.34 })
  windows(plane(110.76, -10.06, 0, 1), 24, 41.69, 5, 2, 4.8, { width: 0.22, height: 0.34 })
  for (let i = 0; i < 10; i++)
    rectangle(site, plane(99.91 + i * 2.41, -10.04, 0, 1), 0x3f4649, 0, 49.09, 0.68, 0.74, 0.049)
  for (const [x, z, nx, v] of [
    [109.31, -15.114, 0, 1],
    [97.61, -26.47, -1, 0],
  ]) {
    const face = plane(x, z, nx, v)
    for (const u of [-7.45, 0, 7.45]) rectangle(site, face, red, u, 56.25, 7.42, 9.85, 0.01, 1, 1.97, 6.18)
  }
  for (const [x, y, z, w, d] of [
    [90, 48.5, -23.8, 6.98, 6.98],
    [93.65, 48.5, -29.32, 2.2, 3.3],
    [77, 48.5, -14, 11, 3],
    [102.27, 50.89, -12.47, 4.6, 3.27],
  ]) {
    site.box(0xaca296, x, y + 1.42, z, w, 2.79, d)
    for (let i = 0; i < 7; i++) fine.box(0x514a46, x, y + 0.83 + i * 0.21, z + d / 2, w * 0.88, 0.106, 0.12)
  }
  neon(site)
  tank(site, fine)
  bins(site, fine, { block, cap, windows, flank, random })
}

function arched(site, fine, random, map, x, y, w, h, rise, bright) {
  const spring = y + h * 0.5
  const tone = bright ? 0xffbf83 : 0x354550
  const brightness = bright ? 0.17 : 0.48 + random() * 0.57
  const glow = bright ? 0.29 + random() * 0.6 : 0
  rectangle(site, map, 0x1d1918, x, y, w + 0.24, h + 0.15, 0.104, 0.41)
  rectangle(site, map, tone, x, y, w, h, 0.132, brightness, glow, -4)
  const n = w > 2 ? 12 : 6
  const depth = rise > 0.45 ? 0.36 : 0.238
  const point = (i, r, d) =>
    map(x + (w / 2 + r) * Math.cos((Math.PI * i) / n), spring + (rise + r) * Math.sin((Math.PI * i) / n), d)
  for (let i = 0; i < n; i++) {
    const a = point(i, 0, 0.114),
      b = point(i + 1, 0, 0.114)
    site.panel(0x20252b, [map(x, spring - 0.04, 0.114), a, b], 0.63)
    const l = point(i, 0, depth),
      r = point(i + 1, 0, depth)
    site.panel(0x9c8c75, [l, r, b, a], 0.65)
    site.panel(
      i === n / 2 ? stone : 0xab9b83,
      [l, point(i, 0.29, depth), point(i + 1, 0.29, depth), r],
      0.94 + 0.36 * random(),
    )
    if (w > 2 && i % 2 === 1) fine.beam(warm, map(x, spring, 0.164), point(i, 0, 0.163), 0.069)
  }
  for (const d of [-1, 1]) {
    const u = x + d * (w / 2 + 0.19)
    fine.beam(stone, map(u, spring, 0.1), map(u, y - h / 2, 0.1), 0.205, 0.194, 1, 0, 2.35)
  }
  fine.beam(
    0xad9e88,
    map(x - w / 2 - 0.25, y - h / 2 - 0.098, 0.206),
    map(x + w / 2 + 0.25, y - h / 2 - 0.098, 0.206),
    0.44,
    0.19,
  )
  if (w > 1.6)
    for (const dx of w > 4 ? [-0.21, 0.21] : [0])
      fine.beam(
        stone,
        map(x + w * dx, y - h / 2, 0.183),
        map(x + w * dx, spring + rise * 0.88, 0.183),
        0.262,
        0.194,
      )
}

function aMill(site, fine, { block, cap, random, windows }) {
  block(0, 52, -35.58, 0, 0.33, 33.58, stone, 0.334)
  cap(0, 52, -35.58, 0, 33.54, 0xa59f97, 0xb4a690)
  block(0.13, 16.39, -28, -16.2, 33.55, 36.97, 0xb0a898, 1)
  cap(0.13, 16.39, -28, -16.2, 36.94)
  block(16.23, 51.88, -35.41, -3.72, 33.35, 37.52, 0xbdb7ae, 1)
  cap(16.23, 51.88, -35.41, -3.72, 37.42)
  block(16.64, 35.99, -4.58, 0.04, 33.44, 37.32, stone, 0.304)
  cap(16.64, 35.99, -4.58, 0.04, 37.24)
  for (const [y, w, h] of [
    [8.17, 0.13, 0.19],
    [24.86, 0.26, 0.31],
    [28.85, 0.32, 0.29],
    [32.83, 0.35, 0.34],
    [33.36, 0.54, 0.32],
  ]) {
    block(-w, 52 + w, -35.58 - w, w, y, y + h, 0xbca78a, 0.32)
  }
  const front = plane(26, 0, 0, 1)
  const side = plane(0, -17.79, -1, 0)
  for (const [map, count, pitch] of [
    [front, 13, 3.97],
    [side, 7, 4.97],
  ]) {
    const last = (count - 1) / 2
    for (let i = -last; i <= last; i++) {
      const u = i * pitch
      const corner = Math.abs(i) === last
      const center = map === front && Math.abs(i) < 1.2
      for (let j = 0; j < 7; j++) {
        const y = [5.87, 10.53, 14.69, 18.69, 22.88, 26.91, 30.55][j]
        if (center && i === 0 && (j === 2 || j === 3 || j === 5)) continue
        if (center && j === 5) continue
        if (i === 0 && j === 0 && map === front) continue
        const arc = corner && j === 6
        const w = arc ? 2.93 : j === 6 ? 1.78 : j === 5 ? 1.51 : j === 0 && Math.abs(i) === 1 ? 2.02 : 1.12
        arched(
          site,
          fine,
          random,
          map,
          u,
          y,
          w,
          arc ? 1.88 : j === 0 ? 2.86 : 2.33,
          arc ? 1.32 : j === 5 ? 0.31 : 0.173,
          random() < 0.13,
        )
      }
      if (!corner)
        fine.beam(
          0xb4a690,
          map(u + pitch * 0.49, 8.3, 0.042),
          map(u + pitch * 0.49, 28.76, 0.042),
          0.167,
          0.29,
          1,
          0,
          2.33,
        )
      for (const [y, h, glow] of [
        [18.57, 20.36, 1.18],
        [30.81, 4.02, 2.18],
      ])
        if (i < last) rectangle(site, map, stone, u + pitch * 0.5, y, pitch, h, 0.064, 0.956, glow, 6.334)
    }
  }
  for (const [x, w] of [
    [26, 8.8],
    [0, 4.15],
    [52, 4.15],
  ])
    site.box(stone, x, 33.8, 0.12, x === 26 ? w * 0.6 : 0.44, 0.56, 0.87)
  arched(site, fine, random, front, 0, 26.04, 5.35, 2.14, 1.55, false)
  lettering(site, plane(26, 0.44, 0, 1), 'PILLSBURY', 24.07, 9.54, 0.98, 0xfff8ee, 0.57, 0.123)
  lettering(site, plane(26, 0.37, 0, 1), 'A', 16.68, 3.26, 4.33, 0xfff8e8, 0.42, 0.158)
  for (const s of [-1, 1]) site.box(stone, 26 + 5.96 * s, 18.3, 0.122, 0.84, 29.47, 0.46, 1, 0, 2.33)
  block(2.32, 16.05, -35.91, -33.66, 32.94, 34.04, stone, 0.347)
  windows(plane(26, -35.58, 0, -1), 51, 10.63, 12, 6, 4.01, { width: 0.36, sills: true })
  for (let i = 0; i < 9; i++) site.box(shade, 1.82 + 6.03 * i, 18.45, -35.9, 0.6, 26.98, 0.91, 0.85, 0, 2.29)
  for (let i = 0; i < 7; i++) {
    const x = 19.83 + i * 4.67
    site.box(0x918b84, x, 38.28, -31.15, 3.12, 1.64, 2.62)
    fine.box(0xd1c8b6, x, 39.24, -31.15, 3.27, 0.34, 2.75)
    drum(site, x, -30.54, 0.66, 38.98, 39.68, metal, 0.97, 12, iron)
  }
}

function serviceLane(site, fine, field) {
  site.box(0x938b82, 41.58, 8.18, -59.82, 28.52, 6.6, 2.93, 0.93, 0, 3)
  for (let i = 0; i < 2; i++) {
    const u = 34.84 + 12.68 * i
    const planeAtDoor = plane(u, -58.35, 0, 1)
    rectangle(site, planeAtDoor, iron, 0, 8.74, 7.89, 4.95, 0.053)
    rectangle(site, planeAtDoor, metal, 0, 8.53, 7.42, 4.57, 0.082)
    for (let j = 0; j < 18; j++) fine.box(iron, u, 6.59 + 0.235 * j, -58.24, 7.56, 0.04, 0.06)
    site.box(0xc5b6a3, u, 11.19, -58.01, 8.5, 0.43, 1.32)
    fine.box(0xffcd88, u, 10.94, -57.68, 3, 0.125, 0.18, 1, 1.78)
  }
  for (let i = 0; i < 11; i++) {
    const u = 54.35 + i * 4
    site.box(0x897462, u, 19.18, -37.63, 0.62, 25.91, 0.52, 1, 0, 2.19)
    rectangle(site, plane(u + 1.88, -37.62, 0, -1), 0xa48c72, 0, 11.85, 3.95, 9.84, 0.025, 0.82, 1.18, 6.144)
    rectangle(
      site,
      plane(u + 1.88, -37.62, 0, -1),
      0x434346,
      0,
      9.31,
      2.42,
      3.72,
      0.101,
      0.86,
      i % 4 ? 0.08 : 0.38,
      -4,
    )
    if (i % 2 === 0) {
      const p = mainPoint(u, -40.8)
      field.pool(p.x, p.z, 0.86)
      fine.box(0xffd199, u, 13.27, -37.98, 0.36, 0.17, 0.36, 1, 4.6)
    }
  }
  for (const u of [99.97, 105.16, 116.28]) {
    const map = plane(u, -37.83, 0, -1)
    rectangle(site, map, red, 0, 19.9, 5.12, 26.91, 0.03, 1.04, 1.27, 6.18)
    for (let j = 0; j < 6; j++)
      rectangle(site, map, 0x2f3232, 0, 9.71 + j * 4.06, 1.31, 1.98, 0.067, 0.93, j % 4 === 0 ? 0.85 : 0, -3)
  }
  for (const u of [34.3, 61, 85.5, 117.13, 148.81]) {
    const p = mainPoint(u, -55.4)
    const y = ground(p.x, p.z)
    fine.box(iron, u, y + 3.09, -55.4, 0.133, 6.29, 0.133)
    fine.box(iron, u, y + 6.27, -54.78, 0.156, 0.16, 1.51)
    fine.box(0xffd699, u, y + 6.14, -54.36, 0.308, 0.135, 0.63, 0.89, 3.4)
    field.pool(p.x, p.z, 1)
  }
}

function loading(site, fine, { block, cap, windows, flank }, field) {
  block(52, 123.85, -36.3, 1.2, 1.44, 18.18, warm, 0.148)
  cap(52, 123.85, -36.3, 1.2, 18.18, 0x807465, 0x99816b)
  windows(plane(87.8, 1.2, 0, 1), 70.25, 10.72, 15, 2, 4.15, {
    width: 0.63,
    height: 0.48,
    lit: 0.18,
    sills: true,
    panes: 3,
  })
  flank(123.85, -35, 1, 1, 9.64, 7, 3, 3.5)
  for (let i = 0; i < 15; i++) {
    const x = 55.31 + i * 4.66
    const dark = i === 3 || i === 11
    site.box(0x30312e, x, 5.33, 1.28, 3.15, 3.74, 0.22)
    for (const d of [-1, 1])
      rectangle(
        site,
        plane(x, 1.395, 0, 1),
        dark ? 0x445358 : 0x746c5e,
        d * 0.743,
        5.43,
        1.419,
        3.33,
        0.016,
        0.8,
        dark ? 0 : 0.36,
        -4,
      )
    site.box(warm, x + 2.03, 6.3, 1.23, 0.5, 6.84, 0.72, 1, 0, 2.15)
  }
  block(0.8, 123.38, 0.1, 3.27, 1.67, 3.67, shade, 0.36)
  block(0.7, 123.49, 0, 3.43, 3.65, 3.97, 0xaba28e, 0.31)
  const canopy = 0x463c32
  for (const [a, b, v] of [
    [0.04, 51.92, 0.12],
    [53.67, 123.82, 1.26],
  ]) {
    const w = b - a
    site.box(canopy, (a + b) / 2, 8.16, (v + 3.87) / 2, w, 0.193, 3.99 - v)
    site.box(0x90816c, (a + b) / 2, 8.31, (v + 3.87) / 2, w, 0.14, 4.02 - v)
    site.box(0x473d39, (a + b) / 2, 8.21, 3.89, w, 0.34, 0.144)
    const n = v < 1 ? 13 : 15
    for (let i = 0; i <= n; i++) {
      const x = a + (i * w) / n
      fine.beam(iron, [x, 6.33, v - 0.22], [x, 8.13, 3.5], 0.145, 0.14)
      fine.box(iron, x, 7.97, (3.86 + v) / 2, 0.18, 0.235, 3.92 - v)
      fine.box(iron, x, 6.47, v, 0.29, 0.45, 0.31)
      if (i === n) continue
      if (i > 0)
        rectangle(
          site,
          plane(x, v < 1 ? 0 : 1.2, 0, 1),
          v < 1 ? stone : warm,
          0,
          6.02,
          w / n,
          4.2,
          0.066,
          0.74,
          2.08,
          v < 1 ? 6.334 : 6.148,
        )
      const next = x + (0.5 * w) / n
      fine.box(0xffd08b, next, 8.059, v + 0.71, 1.17, 0.091, 0.22, 0.84, 3.72)
      const p = mainPoint(next, 2.64)
      field.pool(p.x, p.z, 0.59)
      field.dab(p.x, p.z, 4.4, 0.49)
    }
  }
  for (const [a, b] of [
    [0.9, 23.4],
    [28.6, 84.4],
    [89.6, 123.38],
  ]) {
    const n = Math.ceil((b - a) / 2)
    for (let i = 0; i <= n; i++) fine.box(metal, a + ((b - a) * i) / n, 4.56, 3.33, 0.064, 1.2, 0.071)
    for (const h of [4.31, 4.75, 5.11]) fine.box(metal, (a + b) / 2, h, 3.33, b - a, 0.069, 0.066)
  }
  for (const x of [26, 87]) {
    for (let i = 0; i < 7; i++)
      site.box(0xb6ae9c, x, 3.82 - 0.15 * i, 3.6 + 0.352 * i, 5.28, 0.3, 0.373, 0.91, 0, 2.27)
    for (const d of [-2.51, 0, 2.51]) {
      fine.beam(iron, [x + d, 4.99, 3.26], [x + d, 3.95, 5.91], 0.075)
      for (let i = 0; i <= 2; i++) fine.box(iron, x + d, 4.46 - 0.51 * i, 3.35 + i * 1.21, 0.071, 1.04, 0.071)
    }
  }
  for (const u of [1.96, 20.06, 31.95, 49.83, 54.64, 72.91, 96.28, 119.61]) {
    const v = u < 52 ? 0.34 : 1.49
    fine.box(0x473b32, u, 5.97, v, 0.137, 4.31, 0.12)
    for (let y = 4.45; y < 8; y += 2) fine.box(0x3e3026, u, y, v, 0.252, 0.146, 0.2)
    fine.beam(iron, [u, 8, v], [u, 8.1, 3.87], 0.134)
  }
  for (const u of [7.42, 37.67, 69.44, 106.1]) {
    const v = u < 20 ? 7.33 : 9.14
    for (let i = 0; i < 4; i++) {
      const a = u + i * 1.07
      const rack = mainPoint(a, v)
      const y = ground(rack.x, rack.z) + 0.058
      for (const d of [-0.36, 0.36]) {
        fine.box(iron, a, y + 0.376, v + d, 0.056, 0.932, 0.056)
        fine.box(iron, a, y + 0.007, v + d, 0.148, 0.061, 0.131)
      }
      fine.box(iron, a, y + 0.82, v, 0.056, 0.075, 0.76)
    }
    const p = mainPoint(u + 1.5, v)
    field.dab(p.x, p.z, 2.55, 0.35)
  }
  for (const x of [25.08, 26.92]) {
    site.box(iron, x, 5.89, 0.17, 1.78, 3.94, 0.26)
    rectangle(site, plane(x, 0.32, 0, 1), 0x947657, 0, 6.06, 1.55, 3.35, 0.04, 0.61, 0.69, -4)
    fine.box(0xd8b075, x + Math.sign(26 - x) * 0.61, 5.35, 0.467, 0.062, 0.72, 0.063)
  }
  for (const [x, v] of [
    [52, 2.18],
    [122.91, 2.33],
  ]) {
    site.box(iron, x, 10.92, v, 0.23, 3.2, 2.55)
    for (const d of [-1, 1]) {
      const f = plane(x + d * 0.14, v, d, 0)
      lettering(site, f, 'A', 11.23, 1.59, 1.66, 0xeae5d1, 1.8, 0.056)
      lettering(site, f, 'MILL', 9.99, 1.74, 0.43, 0xf3efdc, 1.8, 0.057)
    }
    for (const y of [9.78, 11.76]) fine.box(steel, x, y, v - 1.26, 0.122, 0.119, 2.24)
  }
}
export function pillsbury(works, field) {
  const site = works.site('Pillsbury · A-Mill, headhouse and river sign', ...mainFrame)
  const fine = works.site('Pillsbury · loading platform and millwork', ...mainFrame)
  const parts = architecture(site, fine, 981221)
  aMill(site, fine, parts)
  headhouse(site, fine, parts)
  serviceLane(site, fine, field)
  loading(site, fine, parts, field)
  for (const u of [2.78, 34.25, 63.74, 94.18, 122.12]) {
    const v = 7.71 + 0.093 * Math.min(31.5, u) + 0.006 * u
    const p = mainPoint(u, v)
    archLight(fine, field, u, v, ground(p.x, p.z) + 0.048)
  }
  markStrip(mainPoint(1.1, 2), mainPoint(123, 2), 3.2)
  site.finish()
  trim(fine, 197)
}

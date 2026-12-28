import {
  onCampus,
  approachLevel,
  transitEnd,
  transitLane,
  westEnd,
  eastEnd,
  crossGrade,
  terraceGrade,
  universityFrame,
} from '../geography/campus.js'
import { plazaPoint } from '../geography/museum-site.js'
import { markStrip } from '../geography/lines.js'
import { trim } from '../library/craft.js'
import { deckFloor } from '../geography/floors.js'
import { globe } from './campus-rail.js'

function eastCut(works, skin) {
  const site = works.site('Washington Avenue · transit cut', ...universityFrame)
  const at = (d, t, h = 0) => [transitLane(d, t), approachLevel(t) + h, t]
  const line = [
    -175,
    -184,
    -194,
    -201,
    -208,
    -214,
    -222,
    -230,
    -237,
    -244,
    -251,
    -273,
    -297,
    -323,
    -350,
    -378,
    -405,
    -431,
    transitEnd,
  ]
  const rows = [],
    bed = []
  let last
  for (const [i, t] of line.entries()) {
    const surface = (d) => onCampus(transitLane(d, t), t, approachLevel(t))
    const next = skin.row(surface, -10.815, 10.815, t, 6, 0, 0, 0, 0)
    if (i) skin.connect(last, next)
    last = next
    const l = surface(-10.815),
      r = surface(10.815)
    rows.push([l, r])
    bed.push([at(-10.815, t, -0.651), at(10.815, t, -0.651), at(10.815, t, -0.02), at(-10.815, t, -0.02)])
    if (!i) continue
    const prev = line[i - 1]
    const p = (t) => {
      const [x, , z] = onCampus(transitLane(0, t), t)
      return { x, z }
    }
    markStrip(p(prev), p(t), 12.2)
    for (const side of [-1, 1]) {
      const beam = (tint, d, h, w, z, g, b, m) =>
        site.beam(tint, at(side * d, prev, h), at(side * d, t, h), w, z, g, b, m)
      for (const d of [1.825, 3.275]) {
        beam(0x433b36, d, 0.059, 0.166, 0.134)
        beam(0x948071, d, 0.143, 0.093, 0.062)
      }
      beam(0x393432, 2.55, 4.36, 0.037, 0.044)
      const opening = side < 0 ? t <= -184 && t >= -194 : t <= -194 && t >= -208
      if (!opening) {
        beam(0xafa191, 10.878, -0.799, 0.534, 1.732, 1, 0.047, 3)
        beam(0xcec8be, 10.797, 0.124, 0.509, 0.274)
        if (t > -350) {
          beam(0xb9ae9d, 10.923, 0.523, 0.465, 0.711)
          beam(0xeee7d6, 10.918, 0.913, 0.509, 0.137)
          if (t <= -214 && t >= -323) {
            beam(0x63564a, 11.114, 1.423, 0.09, 0.092)
            const pitch = Math.ceil((prev - t) / 2.24)
            for (let j = 0; j < pitch; j++) {
              const [x, y, z] = at(11.114 * side, t + ((prev - t) * j) / pitch, 1.19)
              site.box(0x594e49, x, y, z, 0.081, 0.567, 0.093)
            }
          }
        }
      }
      const support = [-184, -208, -230, -251, -273, -297, -323, -350, -378, -405, -431, -459].includes(t)
      if (support) {
        const [x, y] = at(4.38 * side, t)
        site.box(0x514b48, x, y + 3.51, t, 0.176, 7.04, 0.172)
        site.box(0xbcb2a3, x, y + 0.31, t, 0.47, 0.641, 0.513)
        site.box(0x756965, x - 1.31 * side, y + 5.169, t, 2.742, 0.093, 0.101)
        site.beam(0x685d54, [x, y + 6.016, t], [x - 2.202 * side, y + 5.181, t], 0.068)
        site.box(0x514d45, x - 1.83 * side, y + 4.771, t, 0.07, 0.822, 0.069)
        site.box(0xddceb6, x, y + 6.46, t, 1.297, 0.167, 0.372)
        site.lamp(x + 0.43 * side, y + 6.334, t, 0xffbc71, 0.257, 3.18)
      }
    }
  }
  deckFloor(rows)
  site.loft(0x9b9489, bed, 0.813, 0, 3)
  site.finish()
}

export function doorsteps(works, site, skin) {
  const details = works.site('West Bank Plaza · railings', ...universityFrame)
  function point(u, t) {
    const [x, , z] = onCampus(u, t)
    return { x, z }
  }
  const lift = (p, h) => [p[0], p[1] + h, p[2]]
  function pavement(rows, grade, back = 0, road = false) {
    const extent = [],
      profile = []
    let last
    for (const [a, b, dt] of rows) {
      const [[u, t], [v, z]] = [a, b].map((q) => (typeof q === 'number' ? [q, dt] : q))
      const width = Math.hypot(v - u, z - t)
      const l = [u, grade(u, t), t],
        r = [v, grade(v, z), z]
      profile.push([lift(l, -0.595), lift(r, -0.595), lift(r, -0.019), lift(l, -0.019)])
      const surface = (x) => (x <= 0 ? onCampus(u, t, l[1]) : onCampus(v, z, r[1]))
      const next = skin.row(surface, road ? u : 0, road ? v : width, dt ?? u, road ? 6 : 7, 0, 0, 0, 0)
      if (last != null) skin.connect(last, next)
      extent.push([surface(0), surface(width)])
      last = next
      markStrip(point(u, t), point(v, z), 2.62)
    }
    deckFloor(extent)
    site.loft(0xbeb09f, profile, 0.961, 0, 3)
    for (let i = 1; i < profile.length; i++) {
      const [a, b] = [profile[i - 1][0], profile[i][0]]
      const [c, d] = [profile[i - 1][1], profile[i][1]]
      const r = Math.max(Math.hypot(a[0] - b[0], a[2] - b[2]), Math.hypot(c[0] - d[0], c[2] - d[2]))
      for (let j = 1; j < r / 3; j++) {
        const sample = (p, q) =>
          point(p[0] + ((q[0] - p[0]) * j) / (r / 3), p[2] + ((q[2] - p[2]) * j) / (r / 3))
        markStrip(sample(a, b), sample(c, d), 2.39)
      }
      if (back) {
        for (const [p, q] of [
          [a, b],
          [c, d],
        ])
          site.beam(0x998b76, lift(p, -back / 2), lift(q, -back / 2), 0.57, back, 0.93, 0, 2.35)
      }
    }
  }
  function fence(line, grade, lamps = true) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      const n = Math.max(1, Math.round(Math.hypot(x - u, z - v) / 2))
      const at = (t, h) => {
        const a = x + (u - x) * t,
          b = z + (v - z) * t
        return [a, grade(a, b) + h, b]
      }
      for (const [h, w, d, c] of [
        [-0.252, 0.409, 0.612, 0xe5a12e],
        [0.149, 0.092, 0.089, 0x9a948e],
        [1.207, 0.126, 0.104, 0xc5beba],
      ])
        site.beam(c, at(0, h), at(1, h), w, d, 1.12, 0.058)
      for (let j = 0; j <= n * 12; j++) {
        const s = j / (n * 12)
        if (j % 12 === 0) {
          site.beam(0x938d85, at(s, 0.022), at(s, 1.27), 0.079)
          if (lamps && j % 48 === 0 && j < n * 12) {
            const [a, h, b] = at(s, 0)
            globe(site, a, h, b)
          }
        } else details.beam(0xbeb8ad, at(s, 0.171), at(s, 1.193), 0.024)
      }
    }
  }
  function cycle(line, grade) {
    let last,
      station = 0
    for (let i = 0; i < line.length; i++) {
      const [u, t, w = 1.71] = line[i]
      const [x, z] = line[Math.max(0, i - 1)],
        [v, b] = line[Math.min(line.length - 1, i + 1)]
      if (i) station += Math.hypot(u - x, t - z)
      const m = 1 / Math.hypot(v - x, b - z)
      const surface = (d) => {
        const p = u + (i === 0 ? Math.sign(b - z) : (b - z) * m) * d,
          q = t - (i === 0 ? 0 : (v - x) * d * m)
        return onCampus(p, q, grade(p, q) + 0.031)
      }
      const next = skin.row(surface, -w, w, station, 8, 0, 0, 0, 0)
      if (last != null) skin.connect(last, next)
      last = next
    }
  }
  for (const dir of [-1, 1]) {
    const t = dir > 0 ? westEnd : eastEnd
    const end = dir > 0 ? 313 : -175
    const y = (u, z) => approachLevel(z)
    pavement(
      [
        [-10.815, 10.815, t],
        [-10.815, 10.815, end],
      ],
      y,
      0,
      true,
    )
    for (const side of [-1, 1]) {
      function line(tint, u, h, w, d, gain = 1, glow = 0) {
        const a = [side * u, y(0, t) + h, t],
          b = [side * u, y(0, end) + h, end]
        site.beam(tint, a, b, w, d, gain, glow)
      }
      for (const u of [2.55 - 0.725, 2.55 + 0.725]) {
        line(0x433b36, u, 0.059, 0.166, 0.134)
        line(0x948071, u, 0.143, 0.093, 0.062)
      }
      line(0x393432, 2.55, 4.36, 0.037, 0.044)
      line(0xbab6ad, 10.83, 0.432, 0.484, 0.939)
      line(0xcfbca5, 10.923, -1.41, 0.572, 2.86)
      if (dir > 0) {
        line(0xa59c8d, 11.111, 2.821, 0.61, 4.986)
        line(0xffe7ba, 8.65, 4.808, 0.223, 0.085, 0.64, 0.512)
      }
    }
  }
  eastCut(works, skin)
  markStrip(point(0, 182), point(0, 259), 20.2)
  const west = [
    [-14.21, 12.88, westEnd],
    [-15.53, 15.41, 265.86],
    [-16, 20.56, 267.58],
    [-16, 20.56, 276],
    [-16.61, 20, 306],
    [-16.68, 20, 314.72],
  ]
  pavement(west, crossGrade, 5.44)
  pavement(
    [
      [[-15, 271.27], [-15, 276.84], -15],
      [[-27, 268.39], [-27, 273.59], -27],
    ],
    crossGrade,
  )
  for (const u of [-14.35, 18.58])
    for (const z of [266, 283, 302]) site.box(0xbcb4a6, u, 5.017, z, 1.517, 6.073, 1.467, 0.85, 0, 3)
  fence(
    [
      [-13.61, westEnd],
      [-15.53, 265.86],
      [-16, 267.58],
      [-16, 271.03],
    ],
    crossGrade,
  )
  fence(
    [
      [-16, 276.55],
      [-16.61, 306],
    ],
    crossGrade,
  )
  fence(
    [
      [11.22, westEnd],
      [12.88, westEnd],
      [15.41, 265.86],
      [20.56, 267.58],
      [20.56, 275.4],
    ],
    crossGrade,
  )
  fence(
    [
      [20.56, 284.8],
      [20, 311.66],
    ],
    crossGrade,
  )
  for (const branch of [
    [
      [-9.77, 272.54],
      [-13.5, 274.29],
      [-18.47, 273.21],
      [-26.91, 271.18],
    ],
    [
      [-8.92, 268.11],
      [-5.27, 272.37],
      [-1.55, 274.59],
      [2.96, 276.34],
      [9.01, 277.97],
      [16.17, 279.91],
      [20.81, 281.28],
    ],
  ]) {
    cycle([[-9.22, 258.55, 4.28], [-9.98, 263.3, 2.63], ...branch], crossGrade)
  }
  const east = [
    [-23.64, 20.81, -165.24],
    [-23.64, 20.81, -159.87],
    [-23.66, 19.96, eastEnd],
  ]
  pavement(east, terraceGrade)
  pavement(
    [
      [[20.81, -165.24], [19.96, eastEnd], 20],
      [plazaPoint(-7, -18.43), plazaPoint(-7, -3.86), 23.3],
      [plazaPoint(-3.79, -20), plazaPoint(-3.79, -1.55), 27],
      [plazaPoint(2.44, -21), plazaPoint(2.44, 0.92), 33],
    ],
    terraceGrade,
  )
  pavement(
    [
      [-23.64, -11.248, -217.5],
      [-23.64, -11.56, -205],
      [-23.64, -12.83, -181],
      [-23.64, -12.83, -170],
      [-23.64, -11.988, -165.24],
    ],
    terraceGrade,
  )
  pavement(
    [
      [[-21.55, -219.65], [-21.55, -210], -21.55],
      [[-35.125, -222.88], [-35.125, -214.35], -35.125],
    ],
    terraceGrade,
  )
  for (const [u, v] of [
    [-19.11, -164.48],
    [-19.5, -177],
    [-19.2, -192],
    [-19.77, -207],
    [-26.97, -216],
    [14.85, -160],
    [-11.57, -161],
    [11.57, -161],
  ])
    site.box(0xc4b8a7, u, 7, v, 1.12, 7.367, 1.638, 1, 0.017, 3)
  site.box(0xb2a797, 14.85, 0.654, -160, 1.122, 5.386, 1.639, 0.89, 0, 3)
  fence(
    [
      [-13.73, eastEnd],
      [-23.6, eastEnd],
      [-26.36, -155.33],
      [-28.58, -156.62],
      [-30.72, -158.37],
      [-32.34, -159.82],
    ],
    terraceGrade,
  )
  pavement(
    [
      [[-23.64, eastEnd], [-23.64, -187.1], -23.64],
      [[-26.36, -155.33], [-26.36, -186], -26.36],
      [[-28.58, -156.62], [-28.58, -184], -28.58],
      [[-30.72, -158.37], [-30.72, -180.23], -30.72],
      [[-32.73, -160.01], [-32.73, -175.77], -32.73],
      [[-33.71, -161.25], [-33.71, -173.8], -33.71],
    ],
    terraceGrade,
  )
  fence(
    [
      [-28.23, -184.39],
      [-26.36, -186],
      [-23.6, -187.12],
      [-23.6, -207],
      [-23.6, -210.5],
    ],
    terraceGrade,
  )
  fence(
    [
      [-11.36, -216.82],
      [-11.56, -205],
      [-12.83, -181],
      [-12.83, -170],
      [-11.988, -165.24],
      [20.79, -165.24],
    ],
    terraceGrade,
  )
  fence(
    [
      [11.21, eastEnd],
      [19.95, eastEnd],
    ],
    terraceGrade,
  )
  cycle(
    [
      [-9.327, eastEnd + 0.062, 4.388],
      [-9.38, eastEnd - 1.178, 3.941],
      [-11.98, -159.13, 3.05],
      [-15.47, -165.4, 1.92],
      [-16.21, -173.33],
      [-14.25, -207.87],
      [-14.46, -210.58],
      [-15.53, -212.31],
      [-18.62, -213.64],
      [-26.34, -215.42],
      [-35.13, -217.48],
    ],
    terraceGrade,
  )
  fence(
    [
      [-15.03, -217.49],
      [-21.55, -217.49],
      [-21.55, -219.65],
      [-31.21, -221.96],
    ],
    terraceGrade,
    false,
  )
  fence(
    [
      [-11.36, -216.82],
      [-11.85, -217.49],
    ],
    terraceGrade,
    false,
  )
  const foot = -229.44
  const level = terraceGrade(0, -217.49)
  const flight = (i, d, h) => {
    const s = i * 0.345 + (i > 14 ? 1.6 : 0)
    return [-13.41 + s * 0.256 + d, level - ((level - approachLevel(foot) - 0.163) * i) / 30 + h, -217.49 - s]
  }
  const rows = []
  for (let i = 0; i <= 30; i++) {
    const width = 1.405
    const right = flight(i, width, 0),
      left = flight(i, -width, 0)
    rows.push([left, right].map(([x, y, z]) => onCampus(x, z, y)))
    if (!i) {
      for (const d of [-width, width]) site.beam(0x9b938d, flight(i, d, -0.081), flight(i, d, 1.093), 0.071)
      continue
    }
    const mid = flight(i, 0, 0)
    mid[2] += 0.171
    const tread = (p, span) => site.box(0xafa292, p[0], p[1] - 0.24, p[2], width * 2, 0.48, span, 1, 0.053, 3)
    tread(mid, 0.351)
    if (i === 15) {
      const [x, y, z] = flight(14, 0, 0)
      tread([x + 0.202, y, z - 0.798], 1.608)
    }
    for (const d of [-width, width]) {
      site.beam(0xc3bebb, flight(i - 1, d, 1.088), flight(i, d, 1.088), 0.071, 0.071, 1.17, 0.117)
      site.beam(0x847666, flight(i - 1, d, -0.17), flight(i, d, -0.17), 0.211, 0.674, 1, 0.015, 3)
      if (i % 3 === 0 || i === 14) site.beam(0x9b938d, flight(i, d, -0.081), flight(i, d, 1.093), 0.071)
    }
  }
  deckFloor(rows)
  markStrip(point(-13.367, -218), point(-5.45, -253.1), 2.71)
  for (let j = 0; j < 5; j++) {
    const v = -218.6 - j * 5.23
    const corner = (z, h) => [transitLane(-15.175, z), approachLevel(z) + h, z]
    site.beam(0xb69c80, corner(v, 0.718), corner(v - 5.23, 0.718), 0.499, 1.593, 1, 0.035, 2.34)
    site.beam(0xd8cbbc, corner(v, 1.553), corner(v - 5.23, 1.553), 0.615, 0.137, 1, 0.035)
  }
  trim(details, 176)
}

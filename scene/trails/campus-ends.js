import {
  onCampus,
  approachLevel,
  westEnd,
  eastEnd,
  crossGrade,
  terraceGrade,
  universityFrame,
} from './campus.js'
import { plazaPoint } from './museum-site.js'
import { markStrip } from './lines.js'
import { trim } from './craft.js'
import { deckFloor } from './deck-floor.js'
import { globe } from './campus-rail.js'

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
    const end = dir > 0 ? 313 : -224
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
      if (dir < 0)
        for (let j = 1; j <= 2; j++) {
          const z = t - 26 * j
          site.box(0x726965, 4.3 * side, approachLevel(z) + 2.947, z, 0.132, 5.896, 0.145)
          site.box(0x867d73, 2.98 * side, approachLevel(z) + 4.916, z, 2.678, 0.087, 0.175)
          site.box(0x675d54, 2.55 * side, approachLevel(z) + 4.656, z, 0.079, 0.522, 0.055)
        }
      if (dir > 0) {
        line(0xa59c8d, 11.111, 2.821, 0.61, 4.986)
        line(0xffe7ba, 8.65, 4.808, 0.223, 0.085, 0.64, 0.512)
      }
    }
  }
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
  site.box(0xb2a797,14.85,.654,-160,1.122,5.386,1.639,.89,0,3)
  fence(
    [
      [-13.73, eastEnd],
      [-23.6, eastEnd],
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
  trim(details, 176)
}

import { definePlace } from '../define.mjs'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { CatmullRomCurve3, ShapeUtils, Vector2, Vector3 } from 'three'
import { universityFrame, towardCampus } from '../../geography/campus.js'
import { drum, plane, rectangle } from '../../library/profiles.js'
import { orient, ring } from '../../library/craft.js'
import { lettering, signFrame } from '../../library/ink.js'
import { curtain } from '../../library/cladding.mjs'
const silver = 0xbcbab5,
  iron = 0x43484b
const cream = 0xd9cebb,
  red = 0x89432b
const a = -44.148,
  b = -165.87
const floors = [6.026, 10.924, 15.094, 19.281, 23.18, 26.854]
function sweep(coords, n) {
  const path = new CatmullRomCurve3(coords.map(([u, v]) => new Vector3(u, 0, v)))
  return path.getSpacedPoints(n).map(({ x, z }) => [x, z])
}
const front = sweep(
  [
    [-95.77, -195.88],
    [-96.84, -190.97],
    [-95.888, -185.47],
    [-91.17, -177.134],
    [-82.11, -168.05],
    [-69.57, -160.12],
    [-54.44, -155.84],
    [-43.12, -155.19],
    [-35.54, -157.31],
    [-30.04, -161.94],
    [-26.408, -168.47],
    [-26.16, -176.84],
    [-28.57, -181.12],
    [-31.88, -184.18],
  ],
  56,
)
function toward([x, v], h) {
  return [x, h, v]
}
function band(site, outline, y, deep, color, bright, holes = [], glow = 0.04) {
  const shape = outline.map((p) => new Vector2(...p)),
    cuts = holes.map((r) => r.map((p) => new Vector2(...p)))
  const points = shape.concat(...cuts)
  for (const corners of ShapeUtils.triangulateShape(shape, cuts)) {
    const top = corners.map((i) => [points[i].x, y, points[i].y])
    const face = top.map(([x, h, v]) => [x, h - deep, v])
    site.panel(color, top.reverse(), bright)
    site.panel(cream, face, bright * 0.81, glow)
  }
  for (const line of [outline, ...holes]) {
    const reverse = ShapeUtils.isClockWise(line.map((p) => new Vector2(...p))) !== (line === outline)
    line.forEach((p, i) => {
      const q = line[(i + 1) % line.length]
      const corners = [toward(p, y - deep), toward(q, y - deep), toward(q, y), toward(p, y)]
      if (reverse) corners.reverse()
      site.panel(color, corners, bright, glow * 0.58)
    })
  }
}
function atrium(site, fine) {
  const hole = ring(40, 5.117).map(([x, z]) => [a + x, b + z])
  const back = [
    [-33.67, -184.4],
    [-88.21, -200.365],
  ]
  const wall = front.map(([x, z]) => [-58 + (x + 58) * 0.994, -181 + (z + 181) * 0.994]).concat(back)
  band(site, wall, 5.952, 8.34, 0xb6a998, 0.817, [], 0.036)
  for (const [i, y] of floors.entries()) {
    const roof = i === 5
    band(
      site,
      roof ? front.concat(back) : wall,
      y,
      roof ? 0.748 : 0.312,
      roof ? 0xbcb7a8 : 0xa49f98,
      0.96,
      i && !roof ? [hole] : [],
      roof ? 1.39 : 0.254,
    )
    if (roof) break
    const high = floors[i + 1]
    for (let j = 0; i < 4 && j < 28; j++) {
      const point = (k, r, dy = 0) => {
        const t = 2 * Math.PI * (k / 28 + 0.37)
        return [a + r * Math.cos(t), y + (k * (high - y)) / 28 + dy, b + r * Math.sin(t)]
      }
      const floor = [point(j, 2.76), point(j, 5.164), point(j + 1, 5.164), point(j + 1, 2.76)]
      site.panel(cream, floor.slice().reverse(), 1.17, 0.58)
      site.panel(
        silver,
        floor.map(([x, h, z]) => [x, h - 0.2, z]),
        0.73,
        0.177,
      )
      for (const r of [2.787, 5.082]) {
        const ribbon = [
          point(j, r, -0.166),
          point(j + 1, r, -0.166),
          point(j + 1, r, 1.021),
          point(j, r, 1.021),
        ]
        site.panel(0xf1efdf, ribbon, 1.179, 0.659)
        site.panel(0xf1efdf, ribbon.reverse(), 1.236, 0.672)
        fine.beam(iron, point(j, r, 1.036), point(j + 1, r, 1.036), 0.056, 0.052, 1, 0.254)
      }
    }
    for (const [u, z] of [
      [-35, -173],
      [-52, -164.3],
      [-59.7, -165.56],
      [-67.46, -169],
      [-75.7, -171.9],
      [-83.94, -178.3],
    ]) {
      site.box(0xc5c0b6, u, (high + y) * 0.5, z, 0.779, high - y, 0.757, 0.98, 0.18)
      for (const side of [-1, 1]) {
        fine.box(0xead9ba, u + 2.36 * side, high - 0.41, z, 3.111, 0.12, 0.22, 1.09, 2.63)
        fine.box(iron, u + 1.77 * side, y + 0.38, z + 1.63, 0.127, 0.773, 0.143)
        fine.box(0xbca183, u + 1.77 * side, y + 0.819, z + 1.63, 2.192, 0.113, 0.951, 1, 0.13)
      }
    }
  }
  drum(site, a, b, 2.18, 6.046, 6.159, 0x245785, 0.99, 22, 0x4ca2bf, 0, 0.68)
  drum(site, -37.51, -172.461, 9.213, 26.614, 33.874, 0xbfc2c2, 1.094, 36, 0xd3d3cf, 4, 0.114)
  const inner = orient(site, -61.944, -183.346, -0.2724, 0.9621)
  inner.box(0x9d4f36, 0, 16.669, 0, 56.05, 21.235, 13.22, 1.05, 0.069, 2.096)
  inner.box(0xc2bdb1, 0, 31.445, 1.62, 51.73, 0.616, 16.04)
  inner.box(0xb9bbbc, 0, 29.23, 1.615, 51.7, 4.913, 15.92, 1.022, 0.049, 4)
  drum(site, -86.762, -185.381, 8.218, 26.027, 31.796, 0xb5b7b3, 0.975, 25, 0xbfbdb8, 4, 0.063)
  for (let j = 0; j < 6; j++) {
    inner.box(iron, j * 4.732 - 18.453, 31.928, 1.52, 3.65, 0.506, 7.226)
    inner.box(silver, j * 4.732 - 18.453, 32.173, 1.52, 3.51, 0.11, 7.168)
  }
  const edge = [front.at(-1), ...back, front[0]]
  for (let i = 1; i < edge.length; i++) {
    const [x, z] = edge[i - 1],
      [u, v] = edge[i]
    const length = Math.hypot(u - x, v - z)
    const rooms = orient(site, (x + u) / 2, (z + v) / 2, (z - v) / length, (u - x) / length)
    rooms.box(red, 0, 15.82, -0.527, length + 0.227, 21.871, 1.054, 1.045, 0.045, 2.089)
    const bays = Math.floor(length / 6.8)
    for (let y = 8.98; y < 27; y += 4.163) {
      const map = plane(0, 0.009, 0, 1)
      for (let j = 0; j < bays; j++) {
        const d = ((j + 0.5) / bays - 0.5) * length
        rectangle(rooms, map, 0x513d30, d, y, 6.047, 1.441, 0.017)
        rectangle(
          rooms,
          map,
          (j + i) % 3 ? 0x355264 : 0x917960,
          d,
          y,
          5.954,
          1.278,
          0.034,
          0.955,
          (j + i) % 3 ? 0.086 : 0.681,
          -2,
        )
        fine.beam(
          cream,
          [x + ((u - x) * j) / bays, y - 0.77, z + ((v - z) * j) / bays],
          [x + ((u - x) * (j + 1)) / bays, y - 0.77, z + ((v - z) * (j + 1)) / bays],
          0.198,
          0.096,
        )
      }
    }
  }
  for (let y = 9.31; y < 26; y += 4.029)
    for (let x = -85; x < -52; x += 6.83) {
      const d = -177.93 + 0.282 * (x + 61.44) + 3.39
      const map = plane(x, d, -0.2724, 0.9621)
      rectangle(site, map, 0xc7915b, 0, y, 5.61, 2.583, 0.178, 0.699, 0.553, -6)
    }
}
function rotunda(site, fine, glass, signs) {
  const cap = 26.896
  let k = 0
  for (const p of front) {
    const q = front[k + 1]
    if (!q) break
    const low = 6.03
    const entrance = k >= 43 && k < 48
    if (entrance) glass.pane(p, q, low, 10.834, k)
    glass.pane(p, q, entrance ? 14.492 : low, 26.48, k)
    const length = Math.hypot(p[0] - q[0], p[1] - q[1])
    const s = (p[1] - q[1]) / length,
      c = (q[0] - p[0]) / length
    const fin = orient(site, p[0], p[1], s, c)
    const post = (l, h) => {
      fin.box(0xa7b1af, 0, (h + l) * 0.5, 0.01, 0.293, h - l, 0.615, 1.22, 0.216)
      fin.box(0x747b7b, 0, (h + l) * 0.5, 0.332, 0.278, h - l, 0.05, 1.439, 0.318, 4)
      fin.box(0xdde4e1, -0.094, (h + l) * 0.5, 0.369, 0.055, h - l, 0.042, 1.28, 0.531)
    }
    if (entrance && k !== 43) {
      post(low, 10.88)
      post(14.49, 26.53)
    } else post(low, 26.53)
    fin.box(0xb4b4a9, length * 0.5, 26.641, 0.046, length + 0.113, 0.783, 0.888, 1.09, 0.257)
    fin.box(0xe2b770, length * 0.5, 26.223, 0.029, length + 0.136, 0.097, 0.84, 1.126, 1.458)
    fin.box(0x716663, length * 0.5, 6.148, 0, length + 0.04, 0.391, 0.59, 0.84, 0.25)
    if (entrance) {
      fin.box(0x373430, length * 0.5, 14.791, -0.41, length + 0.23, 0.724, 1.693, 1.24, 0.211)
      fin.box(0xfee0a4, length * 0.5, 14.379, -0.297, 0.21, 0.078, 0.186, 1, 0.92)
      fin.box(0xc9bdae, length * 0.5, 10.746, -0.297, length + 0.142, 0.338, 1.563)
    }
    for (let j = 1; j < 5; j++) {
      const h = floors[j]
      fin.box(0x526969, length * 0.5, h - 0.132, -0.043, length + 0.093, 0.396, 0.14, 0.98, 0.19)
      fin.box(0xffe3b6, length * 0.5, h - 0.316, -0.531, length + 0.079, 0.072, 0.063, 0.69, 0.741)
    }
    k++
  }
  const start = front[43],
    end = front[48]
  const face = plane(-29.241, -165.892, 0.879, 0.477)
  const door = signFrame(...universityFrame)
  const signsOnDoor = signs.stamp('bruininks-entry', 841, 72, (ctx, w, h) => {
    lettering(ctx, 'Robert H. Bruininks Hall', w * 0.5, h * 0.5, w - 34, h - 21, '#f3eeda', 600)
  })
  rectangle(site, face, 0x262b2e, 0, 12.701, 11.525, 3.686, -0.856, 0.655)
  rectangle(site, face, 0x0c1e24, 0, 14.085, 9.748, 0.728, 0.352, 0.655)
  door(signsOnDoor, face(0, 14.062, 0.373), 7.178, 0.492, 0.879, 0.477, 0.326)
  for (let i = -3; i <= 3; i++) {
    const u = i * 1.205
    rectangle(site, face, 0x557376, u, 12.323, 1.16, 2.754, -0.332, 1, 0.283, -6)
    fine.beam(iron, face(u + 0.586, 10.894, -0.255), face(u + 0.586, 13.72, -0.255), 0.1, 0.141)
    fine.beam(silver, face(u + 0.42, 11.73, -0.102), face(u + 0.42, 12.408, -0.102), 0.073)
    fine.beam(iron, face(u - 0.583, 11.01, -0.275), face(u + 0.58, 11.01, -0.275), 0.143, 0.159)
  }
  for (const [x, z] of [start, end]) site.box(iron, x, 12.627, z, 0.405, 3.706, 0.42, 1, 0.071)
}
function terrace(site, fine, landscape, deckFloor) {
  const deck = [
    [-54, -152],
    [-52.3, -149],
    [-48.3, -146.715],
    [-39.31, -144.314],
    [-29.874, -144.491],
    [-22.816, -146.2],
    [-14.493, -149.432],
    [-14.836, -187.777],
    [-48.351, -181.765],
  ]
  const height = 6.015
  band(site, deck, height, 0.584, 0xbcac91, 1.21, [], 0.083)
  band(site, deck, 5.521, 7.707, 0xac957b, 0.923, [], 0.045)
  const p = (t) => {
    const [x, z] = towardCampus(...t)
    return { x, z }
  }
  for (let j = 1; j < deck.length; j++) {
    const x = deck[j - 1],
      q = deck[j]
    const at = (a, y) => toward(a, y)
    site.beam(cream, at(x, 4.992), at(q, 4.992), 0.47, 2.032, 0.921, 0.066, 2.46)
    if (j >= 7) continue
    for (const [y, d, w, col] of [
      [4.72, 0.234, 0.603, 0xb09c80],
      [5.583, 0.187, 0.832, 0xb7ac9a],
      [6.485, 0.966, 0.35, 0xb4a393],
      [6.983, 0.146, 0.461, 0xd2c6b7],
    ]) {
      site.beam(col, at(x, y), at(q, y), w, d, 1.062, 0.057)
    }
    const m = Math.round(Math.hypot(x[0] - q[0], x[1] - q[1]) / 2.9)
    for (let i = 0; i <= m; i++) {
      const u = x[0] + ((q[0] - x[0]) * i) / m,
        v = x[1] + ((q[1] - x[1]) * i) / m
      site.box(0xa99b88, u, 2.07, v, 0.671, 7.641, 0.724, 0.919, 0.038, 3)
      fine.box(0xffda95, u, 6.53, v - 0.234, 0.247, 0.102, 0.102, 1, 1.32)
      if (i < m) {
        const [x, z] = towardCampus(u + 0.39, v + 2.61 + 0.637 * Math.sin(u))
        landscape.tree(
          x,
          ground(x, z) - 0.154,
          z,
          1.951 + 0.7 * Math.cos(v * 2.679),
          1.27 + 0.35 * Math.cos(u + 0.496),
          true,
        )
      }
    }
    landscape.clear(p(x), p(q), 4.841)
  }
  for (let i = 1; i < deck.length - 1; i++) {
    const path = [deck[0], deck[i], deck[i + 1]].map((e) => {
      const [x, z] = towardCampus(...e)
      return [x, height, z]
    })
    deckFloor([
      [path[0], path[1]],
      [path[2], path[2]],
    ])
  }
  for (const [u, v] of [
    [-46.31, -151.344],
    [-42.691, -149.441],
    [-39.27, -151.43],
    [-35.84, -148.07],
    [-32.89, -151.435],
    [-28.76, -149.88],
    [-25.05, -151.7],
  ]) {
    drum(site, u, v, 0.523, 6.781, 6.852, iron, 0.87, 11, silver, 0, 0.328)
    fine.box(iron, u, 6.398, v, 0.087, 0.786, 0.103)
    fine.box(iron, u, 6.039, v, 0.524, 0.047, 0.434)
    for (let j = 0; j < 3; j++) {
      const angle = j * 2.0944 + u
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const chair = orient(fine, u + s * 0.911, v + c * 0.911, s, c)
      chair.box(silver, 0, 6.481, 0, 0.456, 0.063, 0.41)
      for (const r of [-1, 1]) {
        chair.box(iron, r * 0.19, 6.249, 0, 0.05, 0.459, 0.379)
        chair.box(iron, r * 0.211, 6.67, 0.208, 0.033, 0.446, 0.054)
      }
      for (let i = 0; i < 3; i++) chair.box(silver, 0, 6.69 + i * 0.093, 0.211, 0.414, 0.052, 0.049)
    }
  }
  for (const [x, z] of [
    [-28.12, -157.167],
    [-28.31, -164.12],
    [-23.71, -175.289],
    [-20.8, -157.118],
  ]) {
    drum(site, x, z, 0.428, 4.62, 10.611, 0xa39b90, 0.972, 11)
  }
  for (let i = 0; i < 7; i++) {
    const [x, z] = towardCampus(-78.14 + i * 4.1, -158.32 + 0.27 * (i * 4.1))
    landscape.garden(x, z, 1.32, 1.57)
  }
  landscape.clear(p([-83, -184]), p([-34, -173.31]), 19.4)
}
function bruininks({ make, landscape, signs }) {
  const site = make.sections({ survey: universityFrame })
  const fine = make.sections({ survey: universityFrame, range: 183 })
  const glass = curtain(make, a, b)
  atrium(site, fine)
  rotunda(site, fine, glass, signs)
  terrace(site, fine, landscape, make.deck)
}

export const site = definePlace({
  plantingOrder: 17,
  id: 'bruininks', origin: towardCampus(a, b), heading: Math.atan2(universityFrame[2], universityFrame[3]), floor: 6.015,
}, { skin: bruininks })

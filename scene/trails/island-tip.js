import { groveFrame, hotelFrame, pavilionFrame, bellFrame, groveGrade } from '../geography/island-yards.js'
import { ground } from '../geography/ground.js'
import { project } from '../geography/alignment.js'
import { trim, orient } from '../library/craft.js'
import { drum, plane, rectangle } from '../library/profiles.js'
import { lettering } from '../library/type.js'
import { signFrame, lettering as paint } from './markers.js'
import { markStrip } from '../geography/lines.js'
import { architecture } from '../library/architecture.js'
import { deckFloor } from '../geography/floors.js'

const both = [-1, 1]
const iron = 0x32403b,
  patio = 0x41504a,
  ink = 0x21302f,
  stone = 0xb9a084,
  cream = 0xe1ceb0,
  sill = 0xc8b797
function clear(frame, l, r, z, radius) {
  const grid = project(frame)
  const at = (u) => {
    const [x, z0] = grid.forward(u, z)
    return { x, z: z0 }
  }
  markStrip(at(l), at(r), radius)
}
function light(frame, field, u, v, k = 1) {
  const [x, z] = project(frame).forward(u, v)
  field.pool(x, z, k)
}
function clipped(site, map, x, y, w, h, tint, glow = 0.15, style = -2) {
  rectangle(site, map, tint, x, y, w, h, 0.058, 0.815, glow, style)
}
function opening(site, fine, map, x, y, w, h, cast, glow = 0, door = false) {
  const b = y - h / 2
  const corners = (v, l) => map(x + v, b + l, 0.173)
  clipped(site, map, x, y, w, h, 0x645e54, glow, door ? -6 : -2)
  for (const s of both)
    site.beam(cast, corners((s * w) / 2, -0.033), corners((s * w) / 2, h + 0.065), 0.158, 0.104)
  fine.beam(cast, corners(-w / 2, h * 0.503), corners(w / 2, h * 0.503), 0.067, 0.042)
  site.beam(sill, corners(-w * 0.57, 0), corners(w * 0.57, 0), 0.38, 0.115)
  site.beam(cast, corners(-w * 0.57, h + 0.056), corners(w * 0.57, h + 0.056), 0.22, 0.145)
}
function round(site, fine, map, x, y, r, cast, glow) {
  const c = map(x, y, 0.112)
  let a
  for (let i = 0; i <= 9; i++) {
    const phi = (Math.PI * i) / 9
    const edge = map(x + r * Math.cos(phi), y + r * Math.sin(phi), 0.141)
    if (i) {
      site.panel(0x514c41, [c, a, edge], 0.682, glow)
      fine.beam(cast, a, edge, 0.135, 0.092)
      if (i % 2) fine.beam(cast, c, edge, 0.054)
    }
    a = edge
  }
}
function steps(site, fine, x, y, field) {
  const custom = groveGrade(x)
  const n = 11,
    w = 0.948,
    d = 0.286
  const path = []
  for (let j = 0; j <= n; j++) {
    const high = y - ((y - custom) * j) / n
    const z = 10.044 + j * d
    site.box(0x747167, x, high - 1.551, z, 1.916, 3.102, d + 0.003, 0.891, 0, 3)
    fine.box(0x928c77, x, high - 0.033, z + 0.13, 1.961, 0.079, 0.086)
    path.push([x - w, x + w].map((u) => orientPoint(u, high, z)))
  }
  deckFloor(path)
  function orientPoint(u, v, z) {
    const [a, b] = project(groveFrame).forward(u, z)
    return [a, v, b]
  }
  site.box(patio, x, y - 0.171, 9.024, 2.389, 0.346, 2.202, 0.897)
  site.box(iron, x, y + 2.79, 9.093, 2.646, 0.245, 2.51, 0.876, 0.03)
  site.box(0x647368, x, y + 2.946, 9.081, 2.812, 0.083, 2.583)
  for (const s of both) {
    const u = x + 1.037 * s
    site.box(patio, u, (y + 2.746 + custom) / 2, 9.877, 0.17, y + 2.971 - custom, 0.176)
    fine.box(iron, u, y + 0.364, 9.877, 0.231, 0.725, 0.236)
    fine.box(patio, u, y + 2.576, 9.877, 0.304, 0.178, 0.302)
    site.box(patio, u, custom + 0.436, 13.216, 0.149, 1.117, 0.143)
    for (const k of [0.153, 0.923]) {
      site.beam(patio, [u, y + k, 8.331], [u, y + k, 10.02], 0.08)
      site.beam(patio, [u, y + k, 10], [u, custom + k, 13.191], 0.08)
    }
    for (let i = 1; i < 17; i++)
      fine.box(patio, u, y + 0.534 - ((y - custom) * i) / 17, 10 + (i * 3.175) / 17, 0.031, 0.804, 0.042)
    for (let i = 0; i < 8; i++) fine.box(patio, u, y + 0.534, 8.45 + 0.177 * i, 0.032, 0.831, 0.039)
    const [a, b] = project(groveFrame).forward(x + s * 1.829, 11.659)
    field.plantings.push([a, custom, b, 1.554, 1.264, true])
    field.dab(a, b, 2.771, 0.651)
  }
  for (let j = 0; j < 10; j++) fine.box(iron, x - 1.127 + 0.251 * j, y + 2.563, 10.223, 0.091, 0.196, 0.143)
  fine.box(0xfdd894, x + 0.729, y + 1.777, 8.338, 0.15, 0.342, 0.169, 0.972, 1.066)
  light(groveFrame, field, x, 11.3, 0.517)
}

function brownstone(works, field) {
  const site = works.site('Grove Street Flats', ...groveFrame)
  const fine = works.site('Grove Street · entry ironwork', ...groveFrame)
  clear(groveFrame, -21.5, 21.5, 4.081, 12.82)
  const { block } = architecture(site, fine, 951)
  const face = plane(0, 8.109, 0, 1)
  block(-21.76, 21.76, -8.01, 8.109, 5.918, 17.734, 0xb39b81, 0.299)
  block(-22, 22, -8.234, 8.299, 17.687, 17.961, 0xd6bda1, 0)
  block(-22.041, 22.041, -8.349, 8.391, 17.945, 18.233, patio, 0)
  const slate = 0x454449
  site.loft(
    slate,
    [-21.897, 21.897].map((x) => [
      [x, 18.15, -8.205],
      [x, 18.15, 8.223],
      [x, 21.562, 7.279],
      [x, 21.562, -7.24],
    ]),
    0.944,
    0.046,
    4,
  )
  block(-21.856, 21.856, -7.21, 7.261, 21.54, 21.731, 0x756e66, 0)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 5.446,
      y = 9.938
    steps(site, fine, x, y, field)
    opening(site, fine, face, x, y + 1.307, 1.177, 2.543, iron, 0.436, true)
    for (const v of [-1.821, 0, 1.821]) {
      const u = x + v,
        lit = (i + (v < 0 ? 4 : v > 0 ? 1 : 0)) % 3 === 0
      if (v) opening(site, fine, face, u, 11.31, 1.136, 2.231, iron, lit ? 0.552 : 0.039)
      opening(site, fine, face, u, 15.396, 1.008, 2.187, iron, lit ? 0.076 : 0.344)
      const roof = plane(0, 8.421, 0, 1)
      site.box(slate, u, 19.062, 7.936, 1.194, 1.939, 0.857)
      clipped(site, roof, u, 19.122, 0.85, 1.668, 0x4a4d51, lit ? 0.365 : 0.041)
      round(site, fine, roof, u, 19.932, 0.455, iron, lit ? 0.41 : 0.079)
      fine.box(iron, u, 19.101, 8.515, 0.944, 0.071, 0.086)
      for (const s of both) fine.box(iron, u + s * 0.461, 19.114, 8.509, 0.087, 1.743, 0.121)
      for (const row of [1, 2]) {
        clipped(
          site,
          plane(0, -8.013, 0, -1),
          u,
          7.841 + 3.741 * row,
          1.035,
          2.061,
          0x545153,
          lit ? 0.352 : 0.036,
        )
      }
      site.box(0x97a19c, u, 8.449, 8.194, 1.011, 0.514, 0.207, 0.524)
    }
    for (let j = 0; j < 3; j++) {
      const u = x - 2.723 + 1.815 * j
      for (const s of both) {
        fine.beam(0x9c9379, [u, 20.055, 7.779], [u + s * 0.325, 20.558, 7.656], 0.094)
        fine.beam(0x9c9379, [u, 21.079, 7.502], [u + s * 0.325, 20.558, 7.656], 0.094)
      }
    }
    const t = x - 2.73
    site.box(0x7a503d, t, 21.518, -0.831, 0.811, 2.628, 1.484, 0.984, 0, 2.169)
    site.box(sill, t, 22.872, -0.831, 0.987, 0.171, 1.582)
    for (let j = 0; j < 2; j++) {
      const u = x + (j ? 1 : -1) * 1.914
      const y = groveGrade(u)
      fine.box(ink, u, y + 0.791, 14.273, 1.73, 0.067, 0.076)
      site.box(stone, u, y + 0.163, 14.292, 1.741, 0.464, 0.382, 0.972, 0, 2.215)
      for (let k = 0; k < 9; k++)
        fine.box(iron, u - 0.783 + k * 0.193, y + 0.643, 14.269, 0.042, 0.677, 0.045)
    }
  }
  for (const s of both) {
    const map = plane(s * 21.76, 0, s, 0)
    for (const x of [-5.69, -3.64, 3.64, 5.69])
      for (const y of [11.31, 15.396])
        opening(site, fine, map, x, y, 1.118, 2.24, iron, x > 0 && y < 13 ? 0.531 : 0.069)
    for (const y of [9.756, 13.67, 17.367]) fine.box(sill, s * 21.814, y, 0.058, 0.149, 0.128, 16.13)
  }
  site.finish()
  trim(fine, 204)
}

function friendship(site, fine, field) {
  const base = 4.29
  clear(bellFrame, -1.88, 1.88, 0, 13.943)
  const bronze = 0x6e8075,
    blue = 0x486461,
    dark = 0x4a3835
  const warm = 0xc4b19b
  drum(site, 0, 0, 3.012, 3.973, base, 0xac947c, 0.987, 32, 0xd6c6b1, 3)
  const course = (color, front, back, a, b) => {
    const draw = (p) => [
      [p[0], p[1] + base, front],
      [p[2], p[1] + base, front],
      [p[2], p[1] + base, back],
      [p[0], p[1] + base, back],
    ]
    site.loft(color, [draw(a), draw(b)], 1, 0.117, 3)
  }
  for (const s of both) {
    const strip = [
      [0.527, 0, 1.462],
      [0.475, 1.564, 1.344],
      [0.451, 1.771, 1.314],
      [0.329, 1.93, 1.296],
      [0.185, 2.044, 1.289],
      [0, 2.084, 1.274],
      [0, 3.146, 1.171],
      [0, 3.528, 1.015],
      [0, 3.796, 0.919],
      [0, 3.966, 0.795],
    ].map(([inner, y, outer]) => [s * inner, y, s * outer])
    for (let j = 1; j < strip.length; j++) {
      course(warm, -0.554, 0.554, strip[j - 1], strip[j])
    }
    for (const f of both) {
      const skin = [
        [0.531, 0, 1.001],
        [0.476, 1.564, 0.839],
        [0.443, 1.789, 0.82],
        [0.33, 1.944, 0.81],
        [0.185, 2.035, 0.811],
        [0, 2.091, 0.797],
        [0, 2.541, 0.773],
        [0, 2.758, 0.736],
        [0, 3.076, 0.612],
        [0, 3.295, 0.397],
        [0, 3.398, 0],
      ].map(([i, v, o]) => [s * i, v, s * o])
      for (let k = 1; k < skin.length; k++) {
        course(k > 6 ? blue : bronze, f * 0.554, f * 0.636, skin[k - 1], skin[k])
        const p = ([a, v, o]) => [o, base + v, f * 0.672]
        fine.beam(dark, p(skin[k - 1]), p(skin[k]), 0.053, 0.073)
      }
      for (const y of [0.364, 1.518, 2.636])
        for (let k = -1; k <= 1; k++) {
          fine.box(0x826055, s * (1.003 - 0.088 * y), base + y + k * 0.049, f * 0.667, 0.211, 0.027, 0.134)
        }
      for (let j = 1; j < 21; j++) {
        const y = j * 0.117
        fine.box(
          j % 3 === 0 ? 0x456764 : 0x749793,
          s * (0.758 - 0.06 * y),
          base + y,
          f * 0.64,
          0.182,
          0.012,
          0.011,
        )
      }
      for (let j = 0; j < 10; j++) {
        const p = (a, r) => [s * r * Math.sin(a), base + 2.582 + r * Math.cos(a), f * 0.651]
        const phi = (j * Math.PI) / 20
        fine.beam(0x86605b, p(phi, 0.611), p(phi + 0.132, 0.611), 0.039)
        fine.beam(0x916f54, p(phi, 0.671), p(phi, 0.737), 0.025)
      }
    }
  }
  for (const f of both) {
    const face = plane(0, 0.655 * f, 0, f)
    site.panel(
      0xb8895a,
      [
        [0, base + 2.949],
        [0.154, base + 2.784],
        [0, base + 2.613],
        [-0.154, base + 2.784],
      ]
        .reverse()
        .map(([x, y]) => face(x, y)),
    )
    fine.box(0x564137, 0, base + 2.524, f * 0.813, 1.491, 0.069, 0.462)
    fine.box(ink, 0, base + 2.274, f * 0.818, 0.019, 0.534, 0.019)
  }
  const { forward } = project(bellFrame)
  for (const s of both)
    for (let j = 0; j < 23; j++) {
      const a = j * 0.104 - 1.118
      const [x, z] = forward(s * 3.92 * Math.cos(a), 3.92 * Math.sin(a))
      field.plantings.push([x, 4.163, z, 0.492 + Math.sin(2.36 * j) * 0.083, 0.789, true])
      field.dab(x, z, 1.781, 0.522)
      const u = s * 3.302 * Math.cos(a),
        v = 3.302 * Math.sin(a)
      for (let d = -1; d <= 1; d++) {
        const q = base + 0.613 + 0.177 * Math.sin(j * 7.341 + d * 2.71)
        const b = [u + 0.117 * d, q, v + 0.054 * d]
        fine.beam(0x587934, [u, base - 0.081, v], b, 0.015)
        fine.beam(
          j % 2 ? 0xb85217 : 0xd78b25,
          [b[0] - 0.029, b[1] - 0.057, b[2]],
          [b[0] + 0.048, b[1] + 0.031, b[2] + 0.042],
          0.048,
          0.051,
          1.148,
        )
        fine.box(j % 3 === 0 ? 0xe69628 : 0xffc459, ...b, 0.067, 0.047, 0.063, 1.021)
        fine.beam(0x62823f, [u, base, v], [u + 0.118 * d, base + 0.311, v + 0.138], 0.057, 0.022)
      }
    }
  for (const x of both) light(bellFrame, field, x * 1.394, 0, 0.446)
  field.dab(173.8, -66.7, 3.122, 0.451)
}
const teal = 0x107684,
  faded = 0x17778b,
  overcast = 0x2c8799,
  trimBlue = 0x315259
function shade(site, fine, x, y, z, w) {
  const r = w / 2
  site.beam(overcast, [x, y, z], [x, y - 0.317, z + 0.661], w, 0.061, 1.057, 0.067)
  site.box(teal, x, y - 0.411, z + 0.639, w, 0.19, 0.074, 0.94, 0.077)
  for (const s of both) {
    fine.beam(trimBlue, [x + r * s, y - 0.601, z], [x + r * s, y - 0.355, z + 0.646], 0.033)
    site.panel(
      teal,
      [
        [x + r * s, y, z],
        [x + r * s, y - 0.421, z],
        [x + r * s, y - 0.416, z + 0.638],
      ],
      0.926,
      0.051,
    )
  }
}
function innName(signs, site) {
  if (!signs) return
  const print = signFrame(...hotelFrame)
  const name = signs.stamp('Nicollet Inn', 532, 96, (ctx, w, h) => {
    ctx.font = 'italic bold 60px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.scale(514 / ctx.measureText('Nicollet Island Inn').width, 1)
    const mid = ((w / 2) * ctx.measureText('Nicollet Island Inn').width) / 514
    ctx.fillStyle = '#203939'
    ctx.fillText('Nicollet Island Inn', mid + 2, 58)
    ctx.fillStyle = '#19afa4'
    ctx.fillText('Nicollet Island Inn', mid, 54)
  })
  const caption = signs.stamp('Inn restaurant', 352, 42, (ctx, w, h) =>
    paint(ctx, 'H O T E L   &   R E S T A U R A N T', w * 0.5, h * 0.51, w * 0.93, 25, '#fbefcf'),
  )
  print(name, [-8.857, 15.37, 9.853], 13.612, 1.76, 0, 1, 0.246)
  site.box(iron, -8.866, 14.922, 9.727, 10.126, 0.58, 0.121)
  print(caption, [-8.861, 14.946, 9.812], 9.814, 0.578, 0, 1, 0.237)
}
function awning(site, fine, signs) {
  const x = 1.137
  for (const s of both) {
    const end = x + s * 1.262
    for (let j = 0; j < 4; j++) site.box(ink, end, 4.817, 9.771 + j * 2.243, 0.064, 2.903, 0.066)
    site.box(teal, end, 6.249, 13.127, 0.117, 0.414, 7.165, 0.985, 0.083)
    fine.box(cream, end, 6.091, 13.129, 0.129, 0.056, 7.174)
  }
  const mid = [x, 6.354, 16.708]
  let prior
  for (let i = 0; i <= 14; i++) {
    const a = (i * Math.PI) / 14
    const u = x + 1.316 * Math.cos(a),
      y = 6.351 + 0.748 * Math.sin(a)
    const front = [u, y, 16.716],
      rear = [u, y, 9.527]
    if (i) {
      site.panel(i % 3 ? teal : overcast, [front, rear, prior[1], prior[0]], 0.971, 0.072)
      site.panel(teal, [prior[0], front, mid], 1, 0.082)
      fine.beam(cream, front, prior[0], 0.021)
    }
    prior = [front, rear]
  }
  site.box(teal, x, 6.239, 16.671, 2.664, 0.303, 0.087, 1, 0.086)
  for (let j = 0; j < 5; j++)
    site.box(0xffdfa9, x, 6.348, 9.911 + 1.499 * j, 0.102, 0.093, 0.104, 1.156, 2.027)
  if (signs) {
    const entrance = signs.stamp('Hotel tent', 242, 56, (ctx, w, h) =>
      paint(ctx, 'Nicollet Island Inn', w * 0.5, h * 0.52, w * 0.936, 32, '#fff5d9'),
    )
    signFrame(...hotelFrame)(entrance, [x, 6.484, 16.731], 2.073, 0.412, 0, 1, 0.46)
  }
}
function umbrellas(site, fine, field) {
  const red = 0xb53924
  for (const [x, z] of [
    [-14.62, 13.7],
    [-9.47, 12.987],
    [-4.151, 13.611],
    [14.211, -10.728],
  ]) {
    const y = z > 0 ? 3.527 : 2.351
    site.box(iron, x, y + 1.344, z, 0.063, 2.738, 0.064)
    drum(site, x, z, 0.566, y + 0.714, y + 0.774, 0x413931, 0.944, 10)
    const point = (i) => [
      x + 1.426 * Math.cos((i * Math.PI) / 4),
      y + 2.158,
      z + 1.426 * Math.sin((i * Math.PI) / 4),
    ]
    for (let j = 0; j < 8; j++) {
      const a = point(j),
        b = point(j + 1)
      site.panel(j % 2 ? red : 0xcc4832, [[x, y + 2.702, z], b, a], 1.044, 0.029)
      site.panel(0x882d1f, [[x, y + 2.694, z], a, b], 0.761, 0.052)
      fine.beam(red, a, b, 0.067, 0.096)
      fine.beam(0x703431, [x, y + 2.614, z], a, 0.032)
    }
    drum(site, x, z, 0.251, y + 2.624, y + 2.686, red, 1, 8)
    for (let k = 0; k < 4; k++) {
      const u = Math.cos((k * Math.PI) / 2),
        v = Math.sin((k * Math.PI) / 2)
      const p = (r, s, a) => [x + r * u + s * v, y + a, z + r * v - s * u]
      fine.box(iron, ...p(0.843, 0, 0.436), 0.419, 0.085, 0.431)
      fine.beam(iron, p(1.063, -0.209, 0.683), p(1.063, 0.209, 0.683), 0.066, 0.31)
      for (const s of both)
        for (const a of [0.705, 1.068]) fine.box(iron, ...p(a, 0.173 * s, 0.211), 0.028, 0.45, 0.028)
    }
    const [a, b] = project(hotelFrame).forward(x, z)
    field.dab(a, b, 3.112, 0.824)
  }
}
function inn(site, fine, field, signs) {
  const { block, cap } = architecture(site, fine, 201)
  const limestone = 0xbaa993
  clear(hotelFrame, -16, 15, 1, 17.22)
  block(-17.98, 12.837, -8.134, 9.644, 0.69, 16.242, limestone, 0.2387)
  block(2.999, 13.419, 8.61, 13.257, 1.036, 16.267, limestone, 0.2387)
  block(-18.164, 15.393, -12.729, -7.884, 0.488, 6.536, trimBlue, 0)
  block(12.42, 17.583, -8.714, 12.421, 0.488, 6.536, trimBlue, 0)
  cap(-18.003, 12.859, -8.151, 9.645, 16.239, 0x726e66, 0xcabb9f)
  cap(3.003, 13.421, 8.71, 13.261, 16.29, 0x726e66, 0xcabb9f)
  for (const s of both) {
    const x = s < 0 ? -17.98 : 12.837
    const cast = plane(x, 0, s, 0)
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 2; k++)
        opening(
          site,
          fine,
          cast,
          -6.466 + j * 2.613,
          9.106 + 4.342 * k,
          1.223,
          1.943,
          trimBlue,
          0.079 + ((j + 3 * k) % 4) * 0.116,
        )
  }
  const frontage = (a, b, z, n, first) => {
    const face = plane(0, z, 0, 1)
    const w = (b - a) / n
    for (let j = 0; j < n; j++) {
      const x = a + (j + 0.5) * w
      for (let k = first; k < 3; k++) {
        const y = 5.023 + k * 4.149
        const end = n === 7 && j === 6
        const entrance = end && k === 0
        const width = end ? 2.288 : 1.266
        const glow = (j * 3 + k) % 5 === 0 ? 0.79 : 0.064
        opening(
          site,
          fine,
          face,
          x,
          y,
          width,
          entrance ? 2.954 : 2.027,
          trimBlue,
          entrance ? 1 : glow,
          entrance,
        )
        if (!entrance) shade(site, fine, x, y + 1.131, z + 0.071, width + 0.23)
      }
    }
  }
  frontage(-17.401, 2.473, 9.644, 7, 0)
  frontage(3.312, 13.143, 13.257, 4, 0)
  const rear = plane(0, -8.134, 0, -1)
  for (let j = 0; j < 12; j++)
    for (const y of [9.062, 13.375])
      opening(
        site,
        fine,
        rear,
        j * 2.541 - 11.765,
        y,
        1.226,
        1.931,
        trimBlue,
        (j + Math.round(y)) % 3 ? 0.047 : 0.575,
      )
  function veranda(x, z, nx, nz, n, width) {
    const map = plane(x, z, nx, nz)
    const w = width / n
    for (let i = 0; i < n; i++) {
      const a = w * (i + 0.5) - width / 2
      clipped(site, map, a, 4.923, w - 0.199, 2.294, trimBlue, 0.953, -6)
      site.beam(teal, map(a - w / 2, 2.296, 0.12), map(a - w / 2, 6.547, 0.12), 0.213, 0.217)
    }
    for (const [cy, rise, extent] of [
      [3.486, 0.252, 0.459],
      [6.267, 0.371, 0.461],
      [6.569, 0.244, 0.992],
    ])
      site.beam(cy > 6.5 ? ink : faded, map(-width / 2, cy, 0.124), map(width / 2, cy, 0.124), extent, rise)
  }
  veranda(-1.388, -12.74, 0, -1, 14, 33.348)
  veranda(15.401, -10.716, 1, 0, 2, 4.073)
  veranda(17.596, 1.878, 1, 0, 9, 20.958)
  veranda(15.479, 12.444, 0, 1, 2, 4.152)
  veranda(-18.166, -1.514, -1, 0, 9, 22.413)
  block(-18.01, 15.742, -13.026, -8.092, 6.504, 6.788, 0x454744, 0)
  block(13.316, 17.963, -9.173, 12.917, 6.54, 6.848, 0x53504a, 0)
  for (const x of [-14.3, -7.254, 9.576])
    block(x - 1.2, x + 1.243, -3.42, -1.171, 16.144, 17.231, 0x989083, 0)
  drum(site, 3.641, 13.65, 0.289, 2.419, 19.513, 0xb79984, 0.93, 10)
  for (const y of [8.33, 13.248, 18.889]) drum(site, 3.641, 13.65, 0.315, y, y + 0.134, 0x7e685b, 0.86, 10)
  for (let i = 0; i <= 44; i++) {
    const x = -17.86 + i * 0.375
    const h = i % 6 === 0 ? 1.132 : 0.889
    fine.box(iron, x, 3.463 + h / 2, 16.767, 0.044, h, 0.046)
    if (i % 6 === 0) {
      const [a, b] = project(hotelFrame).forward(x, 17.569)
      field.plantings.push([a, 3.427, b, 0.974, 0.938, true])
    }
  }
  site.box(ink, -9.573, 4.357, 16.769, 16.627, 0.073, 0.071)
  innName(signs, site)
  awning(site, fine, signs)
  umbrellas(site, fine, field)
  for (const x of [-14.517, -7.488, 1.124, 9.745]) light(hotelFrame, field, x, x > 3 ? 15.931 : 13.472, 0.697)
}
function marquee(site, fine, field) {
  const canvas = 0xede7d7
  const roof = 0xc9c4b8
  const length = 20.234
  const z = 23.124
  site.box(0x9e907b, 0, 2.751, z, 15.387, 0.933, length + 0.52, 1, 0.062, 3)
  for (const s of both) {
    site.beam(canvas, [0, 8.37, z], [s * 7.856, 6.463, z], length + 0.28, 0.149, 0.983, 0.152)
    site.box(roof, s * 7.653, 6.214, z, 0.152, 0.617, length + 0.23, 0.972, 0.252)
    site.panel(
      canvas,
      [
        [0, 8.389, z + s * length * 0.5],
        [7.631 * s, 6.448, z + s * length * 0.5],
        [-7.631 * s, 6.448, z + s * length * 0.5],
      ],
      0.868,
      0.37,
    )
    const map = plane(s * 7.574, z, s, 0)
    const end = plane(0, z + s * length * 0.5, 0, s)
    for (let i = 0; i < 8; i++) {
      const a = ((i - 3.5) * length) / 8
      site.box(canvas, s * 7.53, 4.627, z + a - 1.17, 0.226, 3.072, 0.323, 0.932, 0.372)
      clipped(site, map, a, 4.708, 2.313, 2.786, 0x494544, 1.179, -9.781)
      fine.beam(cream, map(a, 3.41, 0.014), map(a, 5.979, 0.014), 0.043)
      for (const y of [4.273, 5.093])
        fine.beam(canvas, map(a - 1.143, y, 0.079), map(a + 1.151, y, 0.079), 0.042)
    }
    for (let j = 0; j < 6; j++) {
      const a = (j - 2.5) * 2.545
      if (s === 1) {
        site.box(canvas, a - 1.186, 4.793, z + length * 0.5, 0.257, 3.266, 0.165, 1, 0.274)
        clipped(site, end, a, 4.76, 2.381, 2.936, 0x534737, 1.363, -9.76)
        for (const dy of [-0.5, 0.381])
          fine.beam(canvas, end(a - 1.158, 4.76 + dy, 0.084), end(a + 1.168, 4.76 + dy, 0.084), 0.055)
      }
    }
    for (let i = 0; i <= 8; i++) {
      const v = z + (i / 8 - 0.5) * length
      fine.beam(canvas, [0, 8.424, v], [s * 7.889, 6.536, v], 0.073, 0.073)
      fine.box(0xffdea8, s * 7.779, 5.939, v, 0.137, 0.149, 0.136, 1, 2.717)
    }
    for (const j of [14, 21.6, 29.7]) {
      light(pavilionFrame, field, 8.528 * s, j, 0.834)
    }
  }
  site.box(canvas, 0, 6.256, 33.339, 15.627, 0.56, 0.183, 0.998, 0.363)
  site.box(canvas, 0, 8.398, z, 0.133, 0.11, length + 0.311)
}
function pavilion(site, fine, field) {
  const { block } = architecture(site, fine, 312)
  const sand = 0xb79a73,
    ochre = 0xa5896a,
    wood = 0x46403b,
    tin = 0x303b44
  clear(pavilionFrame, -22.238, 38.914, -5.992, 11.982)
  clear(pavilionFrame, -19.273, 19.281, 6, 12.667)
  clear(pavilionFrame, -7.442, 7.421, 24.54, 11.165)
  const x0 = -21.542,
    x1 = 40.089
  block(x0, x1, -12.58, 0.361, 0.11, 9.451, sand, 0.153)
  block(x0, 21.702, 0.299, 11.943, 0.123, 8.773, ochre, 0.166)
  const peak = -5.522
  for (const s of both) {
    const x = s < 0 ? x0 : x1
    site.panel(
      sand,
      [
        [x, 9.364, peak + s * 6.61],
        [x, 9.364, peak - s * 7.427],
        [x, 12.853, peak],
      ],
      0.975,
      0.047,
      2.155,
    )
    site.beam(wood, [9.251, 12.91, peak], [9.251, 9.393, peak + 7.69 * s], 62.155, 0.268, 0.876, 0.047, 3)
    const end = plane(x, peak, s, 0)
    for (const u of [-4.119, -0.323, 3.637]) {
      opening(site, fine, end, u, 6.06, 1.351, 3.654, wood, 0.196)
      round(site, fine, end, u, 7.916, 0.666, sill, 0.162)
    }
    round(site, fine, end, 0, 10.28, 0.746, ink, 0.289)
    for (const u of [-6.728, -2.276, 2.259, 6.718]) {
      site.box(ochre, x + s * 0.073, 6.19, peak + u, 0.362, 6.467, 0.464, 0.894, 0, 2.165)
    }
  }
  for (const s of both) {
    const x = s < 0 ? x0 : 21.702
    site.panel(
      ochre,
      [
        [x, 8.623, 12.084],
        [x, 8.624, 0.186],
        [x, 11.865, 0.186],
      ],
      0.925,
      0.037,
      2.159,
    )
    for (let i = 0; i < 3; i++) {
      const d = (i - 1) * 3.749
      const view = plane(x, 6.452, s, 0)
      opening(site, fine, view, d, 6.021, 1.794, 3.179, wood, 0.341)
      round(site, fine, view, d, 7.544, 0.872, sill, 0.35)
    }
  }
  site.beam(0x645448, [0.075, 11.868, -0.54], [0.075, 8.683, 12.417], 43.742, 0.297, 0.92, 0.033, 3)
  for (let j = 0; j < 19; j++) {
    const u = x0 + 1.66 + j * 3.232
    if (Math.abs(u) > 3.852) {
      const a = plane(0, -12.58, 0, -1),
        b = plane(0, u > 21.81 ? 0.361 : 11.943, 0, 1)
      for (const [map, x] of [
        [a, -u],
        [b, u],
      ]) {
        clipped(site, map, x, 5.774, 2.14, 3.973, 0x614d38, 0.732 + (j % 4) * 0.139, -9.693)
        fine.beam(sill, map(x, 3.914, 0.146), map(x, 7.68, 0.146), 0.073, 0.066)
        for (const y of [4.864, 6.432])
          fine.beam(sill, map(x - 1.014, y, 0.117), map(x + 1.014, y, 0.117), 0.087, 0.067)
      }
    }
    site.box(ochre, u - 1.654, 6.117, -12.753, 0.486, 6.636, 0.443, 1, 0.021, 2.183)
    fine.beam(0x806e5b, [u, 12.981, peak], [u, 9.448, peak - 7.652], 0.048, 0.033)
    fine.beam(0x806e5b, [u, 12.981, peak], [u, 9.448, peak + 7.652], 0.048, 0.033)
  }
  block(-3.742, 3.806, -12.824, 2.327, 3.146, 18.799, tin, 0, 0.948)
  for (const s of both) {
    const end = plane(s < 0 ? -3.761 : 3.827, -5.276, s, 0)
    site.panel(tin, [end(-7.56, 18.623), end(7.56, 18.623), end(0, 20.521)], 1, 0.057)
    site.beam(tin, [0.022, 20.522, -5.276], [0.022, 18.73, -5.276 + s * 7.983], 8.068, 0.245)
    for (const [word, y, w] of [
      ['NICOLLET', 18.051, 10.077],
      ['ISLAND', 16.658, 7.925],
      ['PAVILION', 15.155, 9.991],
    ]) {
      lettering(site, end, word, y - 0.51, w, 1.094, 0xf6f0da, 0.254, 0.111)
    }
    for (const y of [10.93, 14.371, 17.811])
      for (const x of [-2.146, 2.146])
        clipped(site, plane(0, s < 0 ? -12.824 : 2.327, 0, s), x, y, 1.171, 1.259, 0x393633, 0.177)
  }
  for (const x of [-1.62, 1.62]) {
    opening(site, fine, plane(0, -12.824, 0, -1), x, 5.118, 2.765, 3.682, iron, 0.876, true)
    for (const k of both) fine.box(0xaa8e61, x + 0.159 * k, 4.569, -13.11, 0.045, 0.571, 0.06)
    light(pavilionFrame, field, x, -14.517)
  }
  site.box(0x373a36, 0, 7.126, -13.672, 7.813, 0.237, 2.066)
  site.box(0xe8d5ad, 0, 6.982, -14.57, 7.49, 0.06, 0.091, 0.987, 0.719)
  for (let j = 0; j < 3; j++) {
    const x = -35.51 + j * 5.315,
      z = 7.246 + Math.cos(j) * 5.693
    const seat = (a, b) => ground(...project(pavilionFrame).forward(a, b))
    const y = seat(x, z)
    for (const s of both) {
      fine.box(wood, x, y + 0.415, z + s * 0.613, 2.027, 0.103, 0.297)
      for (const k of both)
        fine.beam(
          iron,
          [x + s * 0.681, y + 0.807, z],
          [x + s * 0.681, seat(x + s * 0.681, z + k * 0.591) - 0.116, z + k * 0.591],
          0.121,
        )
      fine.box(iron, x + s * 0.681, y + 0.353, z, 0.098, 0.106, 1.672)
    }
    site.box(0x81593a, x, y + 0.799, z, 2.128, 0.128, 0.793)
    field.dab(...project(pavilionFrame).forward(x, z), 2.712, 0.584)
  }
  marquee(site, fine, field)
}

export function islandTip(works, field, signs) {
  brownstone(works, field)
  const site = works.site('Nicollet Island · south park', 171, -117)
  const fine = works.site('Nicollet Island · lodge trim', 171, -117)
  const at = (item, [x, z, ...direction]) => orient(item, x - 171, z + 117, ...direction)
  for (const [frame, make] of [
    [hotelFrame, inn],
    [bellFrame, friendship],
    [pavilionFrame, pavilion],
  ])
    make(at(site, frame), at(fine, frame), field, signs)
  site.finish()
  trim(fine, 235)
}

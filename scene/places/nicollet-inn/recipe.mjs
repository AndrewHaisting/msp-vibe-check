import { definePlace } from '../define.mjs'
import { hotelFrame } from '../../geography/island-yards.js'
import { project } from '../../geography/alignment.js'
import { drum, plane } from '../../library/profiles.js'
import { fitText, signFrame, lettering as paint } from '../../library/ink.js'
import { architecture } from '../../library/architecture.js'
import { facade, both, iron, ink, cream, clear, light, clipped, opening, round } from '../../library/terrace.js'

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
    fitText(ctx, 'Nicollet Island Inn', w / 2, 514, 1, [[2, 58, '#203939'], [0, 54, '#19afa4']])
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
function umbrellas(site, fine, landscape) {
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
    landscape.shade(a, b, 3.112, 0.824)
  }
}
function inn({ make, landscape, signs }) {
  const site = facade(make, hotelFrame)
  const fine = facade(make, hotelFrame, 235)
  const { block, cap } = architecture(site, fine, 201)
  const limestone = 0xbaa993
  clear(landscape, hotelFrame, -16, 15, 1, 17.22)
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
      landscape.tree(a, 3.427, b, 0.974, 0.938, true)
    }
  }
  site.box(ink, -9.573, 4.357, 16.769, 16.627, 0.073, 0.071)
  innName(signs, site)
  awning(site, fine, signs)
  umbrellas(site, fine, landscape)
  for (const x of [-14.517, -7.488, 1.124, 9.745]) light(hotelFrame, landscape, x, x > 3 ? 15.931 : 13.472, 0.697)
}

export const site = definePlace({
  plantingOrder: 8,
  id: 'nicollet-inn', origin: hotelFrame.slice(0, 2), heading: Math.atan2(hotelFrame[2], hotelFrame[3]), floor: 3.42,
}, { skin: inn })

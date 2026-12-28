import { ground } from '../geography/ground.js'
import { edges, guard, ring, shell, trim } from '../library/craft.js'

const cream = 0xede9d8,
  brick = 0x945c41,
  bronze = 0x38433f,
  iron = 0x24443d,
  soot = 0x312f30
const sides = [-1, 1]

function beacon(works, field) {
  const x = -1002,
    z = 156.5
  const site = works.site('Hall’s Island · lighthouse', x, z)
  const detail = works.site('Hall’s Island · lantern rail', x, z)
  const plan = ring(6, 1, 1, 0.37)
  const course = shell(site, plan)
  course(0x89705b, -0.72, 3.01, 6.53, 6.25, 0.83, 0.32)
  course(0xc1ac8b, 2.29, 0.21, 6.34)
  guard(detail, plan, 2.5, 6.12, iron)
  course(0x8e7a65, 2.49, 2.91, 1.8, 1.67, 1, 0.267)
  course(cream, 5.39, 0.16, 1.8)
  course(cream, 5.55, 2.78, 1.55, 1.397)
  course(0x155584, 8.33, 1.31, 1.397, 1.325)
  course(cream, 9.64, 2.11, 1.325, 1.208)
  course(cream, 11.75, 0.23, 1.55)
  course(soot, 11.98, 0.16, 1.62)
  guard(detail, plan, 12.14, 1.53, soot, 0.127)
  edges(plan, ([a, b], [c, d], i) => {
    const u = (a + c) * 0.5,
      v = (b + d) * 0.5
    site.box(bronze, a * 1.24, 13.07, b * 1.24, 0.097, 1.98, 0.097)
    site.box(cream, a * 1.29, 11.59, b * 1.29, 0.192, 0.42, 0.192)
    if (i === 5) {
      const lintel = (k, h) => [u * 1.8 + (c - a) * k, h, v * 1.8 + (d - b) * k]
      detail.beam(soot, lintel(-0.38, 3.5), lintel(0.38, 3.5), 0.105, 2.05)
      for (let j = -4; j <= 4; j++)
        detail.box(soot, ...lintel(0.083 * j, 4.45), 0.12, 0.13 + 0.53 * Math.sqrt(1 - (j / 4.5) ** 2), 0.12)
    }
    const badge = (angle, r, offset) => [
      u * offset + (c - a) * r * Math.cos(angle),
      8.985 + r * Math.sin(angle),
      v * offset + (d - b) * r * Math.cos(angle),
    ]
    for (let j = 0; j < 16; j++) {
      const theta = (j * Math.PI) / 8
      detail.beam(cream, badge(theta, 0.398, 1.396), badge(theta + 0.395, 0.398, 1.396), 0.051)
      if (j % 2 === 0) detail.beam(iron, badge(theta, 0.145, 1.41), badge(theta, 0.31, 1.41), 0.128)
    }
    detail.beam(cream, badge(0, 0.334, 1.45), badge(Math.PI, 0.334, 1.45), 0.046, 0.074)
  })
  course(soot, 13.98, 0.18, 1.64)
  course(0x49635b, 14.16, 0.46, 1.65, 0.155)
  site.box(bronze, 0, 14.68, 0, 0.102, 0.38, 0.102)
  site.box(0xffefbb, 0, 13.57, 0, 0.34, 0.79, 0.34, 1, 13)
  site.box(soot, 0, 13.09, 0, 0.43, 0.17, 0.43)
  for (let i = 0; i < 23; i++) field.dab(x + i * 0.53, z - i * 0.94, 2.46, 0.53)
  field.dab(x, z, 6.6, 0.94)
  site.finish()
  trim(detail)
}

const pavilion = [
  [-2.16, -6.04],
  [2.16, -6.04],
  [4.51, -2.26],
  [4.51, 2.26],
  [2.16, 6.04],
  [-2.16, 6.04],
  [-4.51, 2.26],
  [-4.51, -2.26],
]
function shelter(works, field, x, z, angle, house = false) {
  const y = ground(x, z)
  const site = works.site(
    house ? 'Boom Island · comfort station' : 'Boom Island · picnic shelter',
    x,
    z,
    Math.sin(angle),
    Math.cos(angle),
  )
  const detail = works.site('Boom Island · timber framing', x, z, Math.sin(angle), Math.cos(angle))
  const course = shell(site, pavilion)
  course(0xb4ab9a, y - 0.52, 0.62, 1.08, 1.08, 0.55)
  if (house) {
    course(brick, y + 0.1, 2.9, 1, 1, 0.92, 0.101)
    for (const side of sides) {
      site.box(iron, side * 4.53, y + 1.21, 0, 0.11, 2.31, 1.34)
      site.box(cream, side * 4.62, y + 2.49, 0, 0.21, 0.23, 1.83)
    }
  } else {
    site.box(brick, 0, y + 3.42, 0, 1.74, 6.78, 1.67, 0.92, 0, 0.097)
    site.box(0xb6957c, 0, y + 6.85, 0, 1.89, 0.17, 1.81)
    site.box(soot, 0, y + 6.46, 0, 1.78, 0.285, 1.71)
    for (const s of sides) {
      detail.box(soot, 0.878 * s, y + 1.29, 0, 0.06, 0.87, 1.18)
      detail.box(soot, 0, y + 1.29, 0.85 * s, 1.21, 0.87, 0.05)
    }
  }
  edges(pavilion, ([a, b], [c, d]) => {
    site.box(brick, a * 0.94, y + 1.54, b * 0.94, 0.61, 3.02, 0.61, 0.97, 0, 0.105)
    detail.box(0xc6ae90, a * 0.94, y + 0.245, b * 0.94, 0.677, 0.32, 0.677)
    detail.beam(0x453327, [a * 0.94, y + 2.96, b * 0.94], [c * 0.94, y + 2.96, d * 0.94], 0.21, 0.24)
    detail.beam(0x825337, [a * 0.96, y + 2.99, b * 0.96], [0, y + 5.22, 0], 0.217, 0.2)
    detail.beam(0x594432, [a * 1.12, y + 3.31, b * 1.12], [a * 0.12, y + 5.53, b * 0.12], 0.101)
    for (let i = 1; i < 6; i++) {
      const u = a + ((c - a) * i) / 6,
        v = b + ((d - b) * i) / 6
      detail.beam(0x6d4731, [u * 1.116, y + 3.1, v * 1.116], [u * 0.79, y + 3.79, v * 0.79], 0.083, 0.147)
    }
  })
  course(0x493428, y + 3.06, 0.15, 1.116)
  course(0xbda786, y + 3.21, 0.09, 1.121)
  course(0x645442, y + 3.3, 2.23, 1.135, 0.11)
  for (let j = 0; j < 12; j++) {
    const k = j / 12
    edges(pavilion, ([a, b], [c, d]) => {
      const r = 1.14 - 1.024 * k,
        h = y + 3.3 + 2.23 * k
      detail.beam(0x4e4338, [a * r, h, b * r], [c * r, h, d * r], 0.056, 0.031)
    })
  }
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      field.dab(x + 3.6 + i, z - 6.3 + j, 1.86, 0.41)
    }
  field.dab(x, z, 8.3, 1)
  field.dab(x + 2.85, z - 4.7, 8.2, 0.91)
  site.finish()
  trim(detail, 142)
}

function docks(works, field) {
  const site = works.site('Boom Island · landings', 0, 0)
  const detail = works.site('Boom Island · dock fittings', 0, 0)
  function finger(x, z, u, v, w, head = 0.68, end = 0.68, hand = false) {
    const n = Math.ceil(Math.hypot(u - x, v - z) / 0.23)
    const point = (t, h = 0) => [x + (u - x) * t, head + (end - head) * t + h, z + (v - z) * t]
    site.beam(0x766450, point(0, -0.17), point(1, -0.17), w, 0.29)
    for (let j = 0; j < n; j++)
      detail.beam(j % 3 ? 0xb6a287 : 0xab9479, point(j / n), point((j + 0.956) / n), w + 0.044, 0.065)
    const l = Math.hypot(u - x, v - z)
    for (const side of sides) {
      const edge = (t, h) => {
        const a = point(t, h)
        a[0] += ((v - z) / l) * side * w * 0.5
        a[2] -= ((u - x) / l) * side * w * 0.5
        return a
      }
      site.beam(0xadb1ae, edge(0, -0.081), edge(1, -0.081), 0.094, 0.216)
      const count = Math.ceil(l / (hand ? 1.82 : 5.7))
      for (let j = 0; j <= count; j++) {
        const t = j / count
        if (hand) detail.beam(iron, edge(t, 0), edge(t, 1.04), 0.053)
        else {
          site.beam(0x62594b, edge(t, -1.47), edge(t, 0.62), 0.215)
          detail.beam(cream, edge(t, 0.57), edge(t, 0.69), 0.229)
        }
      }
      if (hand) for (const h of [0.5, 1.03]) site.beam(iron, edge(0, h), edge(1, h), 0.058)
    }
  }
  finger(-927.5, 110, -932.5, 125.4, 2.12, 1.93, 0.68, true)
  finger(-932.5, 125.4, -934, 129.7, 2.11)
  finger(-934, 129.7, -925.2, 132.5, 1.84)
  finger(-932.5, 125.4, -923.6, 128.3, 1.69)
  finger(-960, 32, -965, 64, 1.83)
  finger(-956, 38, -961.2, 38, 1.75, 1.91, 0.68, true)
  for (let j = 0; j < 5; j++) finger(-960 - j * 1.25, 32 + j * 8, -968 - j * 1.25, 30.75 + j * 8, 1.26)
  finger(-955, 91, -963, 89, 2.1, 1.93, 0.68, true)
  finger(-963, 89, -969, 108, 2.25)
  site.beam(0xb5ad9e, [-990.3, 1.11, 11], [-983.6, -0.46, 32.2], 5.8, 0.47)
  field.dab(-955, 91, 2, 0.64)
  site.finish()
  trim(detail, 151)
}

function playground(works, field) {
  const site = works.site('Boom Island · playground', 0, 0)
  for (const [x, z] of [
    [-660, -23],
    [-646, -12],
  ]) {
    const y = ground(x, z)
    const timber = 0x887a64,
      metal = 0xb1b4b1
    for (const i of [-1, 0, 1]) {
      for (const s of sides) {
        site.box(timber, x + i * 2, y + 1.51, z + s * 0.88, 0.187, 3.34, 0.19)
        site.box(0x54493e, x + i * 2, y + 3.17, z + s * 0.88, 0.19, 0.11, 0.19)
        for (const h of [1.42, 2.47, 2.94])
          site.box(timber, x + i * 2, y + h, z + s * 0.884, 1.97, 0.158, 0.136)
      }
      for (let j = 0; j < 5; j++) site.box(timber, x + i * 2 - 0.8 + 0.4 * j, y + 1.51, z, 0.385, 0.071, 1.72)
    }
    for (let j = 0; j < 6; j++) site.box(metal, x - 2, y + 0.27 + j * 0.233, z, 0.073, 0.063, 1.77)
    for (const s of sides)
      site.beam(timber, [x + 2, y + 1.57, z + 0.5 * s], [x + 5.1, y + 0.31, z + 0.5 * s], 0.087, 0.24)
    site.beam(metal, [x + 2, y + 1.58, z], [x + 5.1, y + 0.29, z], 0.94, 0.084)
    site.box(metal, x + 5.39, y + 0.29, z, 0.7, 0.11, 1.03)
    field.dab(x + 1, z - 1.8, 5.8, 0.94)
  }
  site.finish()
}

export function boom(works, field) {
  beacon(works, field)
  shelter(works, field, -849.7, 52.2, -0.132)
  shelter(works, field, -864.4, 10.5, -0.112)
  shelter(works, field, -804.2, -40.2, 1.454)
  shelter(works, field, -902, 3.66, 1.31, true)
  docks(works, field)
  playground(works, field)
}

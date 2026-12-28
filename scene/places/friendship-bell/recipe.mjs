import { definePlace } from '../define.mjs'
import { bellFrame } from '../../geography/island-yards.js'
import { project } from '../../geography/alignment.js'
import { drum, plane } from '../../library/profiles.js'
import { facade, both, ink, clear, light } from '../../library/terrace.js'

function friendship({ make, landscape }) {
  const site = facade(make, bellFrame)
  const fine = facade(make, bellFrame, 235)
  const base = 4.29
  clear(landscape, bellFrame, -1.88, 1.88, 0, 13.943)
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
      landscape.tree(x, 4.163, z, 0.492 + Math.sin(2.36 * j) * 0.083, 0.789, true)
      landscape.shade(x, z, 1.781, 0.522)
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
  for (const x of both) light(bellFrame, landscape, x * 1.394, 0, 0.446)
  landscape.shade(173.8, -66.7, 3.122, 0.451)
}

export const site = definePlace({
  plantingOrder: 9,
  id: 'friendship-bell', origin: bellFrame.slice(0, 2), heading: Math.atan2(bellFrame[2], bellFrame[3]), floor: 4.29,
}, { skin: friendship })

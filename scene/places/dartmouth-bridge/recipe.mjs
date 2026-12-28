import { definePlace } from '../define.mjs'
import { roadway, pale, slate } from '../../library/gorge.mjs'
import { sides, signals } from '../../library/spans.js'
import { sections, shaft, web } from '../../library/webs.js'

function dartmouth({ make }) {
  const site = make.sections()
  const { loft, box, water, beam } = site
  const h = (t) => 4.18 + 0.0128 * t - 0.000008 * t * t
  const a = -112,
    b = 193,
    x = -2.8
  const flare = (t) => 4.41 * Math.max(0, (-t - 62) / 51) ** 2
  roadway(site, a, b, h, 42.17, {
    walk: 0,
    offset: x,
    pair: false,
    lamps: 44,
    lanes: 10,
    bulb: 0xdef3ff,
    flare,
  })
  const piers = [-57, 46.63, 116.5, 155]
  const depth = (t) =>
    2.25 + 2.05 * Math.max(0, 1 - Math.min(...piers.slice(0, 2).map((p) => Math.abs(p - t))) / 36) ** 2
  for (let j = 0; j < 14; j++) {
    const u = (t) => x + (j / 13 - 0.5) * (39.9 + flare(t) * 2)
    const edge = j === 0 || j === 13
    for (const flange of [false, true])
      loft(
        edge ? 0x7a9092 : slate,
        sections(a, b, 64, (t) =>
          web(
            t,
            u(t),
            h(t) - depth(t) - (flange ? 0.17 : 0),
            h(t) - (flange ? depth(t) : 0.51),
            flange ? 0.71 : 0.203,
          ),
        ),
        edge ? 0.96 : 0.59,
      )
    if (edge)
      for (let t = a + 1; t < b; t += 6.31)
        box(0x67797b, u(t), h(t) - 0.28 - depth(t) * 0.5, t, 0.36, depth(t) - 0.48, 0.106, 0.72)
  }
  for (let t = a + 3; t < b; t += 6.31) {
    const top = h(t) - 0.71,
      base = h(t) - depth(t) + 0.19,
      w = 40.33 + 2 * flare(t)
    box(slate, x, base, t, w, 0.22, 0.285, 0.4)
    for (let j = 0; j < 7; j++) {
      const u = x + (j / 7 - 0.5) * w
      beam(slate, [u, base, t], [u + w / 7, top, t], 0.155, 0.2, 0.38)
      beam(slate, [u, top, t], [u + w / 7, base, t], 0.155, 0.2, 0.38)
    }
  }
  for (const t of piers) {
    const top = h(t) - depth(t) - 0.49
    loft(
      0xc6beaa,
      [
        shaft(top - 3.61, x, t, 37.72, 3.09),
        shaft(top - 1.16, x, t, 43.51, 3.82),
        shaft(top, x, t, 43.42, 3.76),
      ],
      0.81,
    )
    for (let j = 0; j < 14; j++) box(0x393934, x + (j / 13 - 0.5) * 39.9, top + 0.28, t, 1.08, 0.56, 1.62)
    box(0x998c79, x, water + 1.42, t, 29.14, 5.49, 6.49, 0.73)
    for (const s of sides) {
      const u = x + s * 10.98
      loft(
        0xbab4a5,
        [
          shaft(water - 1.32, u, t, 10.5, 6.4),
          shaft(water + 3.82, u, t, 9.5, 5.9),
          shaft(water + 4.6, u, t, 6.65, 4.21),
          shaft(top - 4.08, u, t, 6.65, 4.08),
          shaft(top - 2.12, u, t, 13.24, 4.46),
        ],
        0.77,
      )
      box(0xd2c7b1, u + s * 3.21, (water + top) / 2, t, 0.67, top - water - 7.04, 2.91)
    }
  }
  for (const s of sides)
    for (const t of piers.slice(0, 2)) {
      const u = x + s * 21.43
      box(slate, u, h(t) - 2.34, t, 1.66, 5.42, 1.76)
      box(pale, u, h(t) - 5.04, t, 2.52, 0.18, 3.47)
      box(slate, u + s * 1.09, h(t) - 4.46, t, 0.113, 1.11, 3.41)
    }
  signals(site, (t) => h(t) - 1.61, 40.12, -5, 51.81, x)
}

export const site = definePlace({
  id: 'dartmouth-bridge', origin: [3438, -1384], heading: Math.atan2(0.032, 0.999), floor: 4.18,
}, { skin: dartmouth })

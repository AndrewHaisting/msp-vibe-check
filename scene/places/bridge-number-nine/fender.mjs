import { letters } from '../../library/stroke-letters.mjs'
import { sides } from '../../library/spans.js'

export function fender(site, t) {
  const { box, beam, lamp, water } = site
  const timbers = [0x665341, 0x88715d, 0x957961, 0xa08a6f, 0x69584c]
  const top = water + 3.11
  box(0x4c4030, 0, water + 0.86, t, 22, 4.34, 12.36, 0.65)
  box(0x958578, 0, top, t, 22.16, 0.29, 12.44)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const h = water + 0.39 + i * 0.56
      for (let j = -10.5; j < 10; j += 4.2)
        box(timbers[(i + Math.round(j + 11)) % 5], j + 2.1, h, t + s * 6.34, 4.16, 0.438, 0.28)
      const end = (j) => [
        s * (10.5 + 6.33 * Math.sin((Math.PI * j) / 12)),
        h,
        t + 6.33 * Math.cos((Math.PI * j) / 12),
      ]
      for (let j = 0; j < 12; j++) {
        beam(timbers[(i + j) % 5], end(j), end(j + 1), 0.31, 0.441)
        if (!i) {
          const [u, , v] = end(j)
          box(0x524235, u, water + 1.47, v, 0.29, 3.9, 0.29)
          box(
            0x6d5d4c,
            s * (10.5 + 2.94 * Math.sin((Math.PI * j) / 12)),
            water + 1.04,
            t + 5.98 * Math.cos((Math.PI * j) / 12),
            0.2 + 5.91 * Math.sin((Math.PI * j) / 12),
            3.95,
            1.62,
            0.74,
          )
        }
      }
    }
    for (let j = -10; j < 11; j += 1.1) {
      box(0x654937, j, water + 1.18, t + s * 6.09, 0.29, 3.61, 0.32)
      box(0x8a7767, j, top + 0.26, t + s * 4.73, 0.36, 0.26, 2.86)
    }
    box(0xc3ae94, 0, top + 0.37, t + s * 3.57, 20.91, 0.24, 0.44)
    const u = s * 17.06
    box(0xe5dfcc, u, water + 1.77, t, 0.141, 1.85, 1.39)
    box(0x272724, u + s * 0.083, water + 1.321, t, 0.05, 0.83, 1.33)
    box(0xa32116, u, water + 2.27, t + s * 1.07, 0.18, 0.67, 0.67)
    for (const [label, h] of [
      ['SPEED', 2.454],
      ['LIMIT', 2.196],
      ['40 MPH', 1.915],
      ['NIGHT', 1.519],
      ['20 MPH', 1.187],
    ])
      letters(site, label, u + s * 0.13, water + h, t, 0.188, h > 1.8 ? 0x242621 : 0xf6f5dd, s, 0, 0.16)
    lamp(s * 5.02, water + 16.97, t, 0xff3821, 0.28, 12)
  }
}

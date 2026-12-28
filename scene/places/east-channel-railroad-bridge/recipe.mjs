import { definePlace } from '../define.mjs'
import { islandRail, railHeight as grade } from '../../geography/rail-bed.js'
import { seat, abutment, track, plate, walk } from '../../library/island-rail.mjs'

function tags({ beam }, start) {
  const hands = [
    [0, 1, 6, 9, 4, 6, 4, 3, 9, 8, 7, 1, 2, 3, 10, 0],
    [0, 0, 4, 8, 2, 8, 8, 9, 9, 5, 5, 6, 2, 3, 8, 1, 10, 4],
    [0, 2, 8, 8, 4, 9, 1, 7, 6, 6, 9, 3, 3, 0, 2, 4, 8, 1],
    [0, 1, 5, 8, 1, 6, 9, 8, 6, 1, 5, 6, 2, 2, 9, 3],
    [0, 1, 4, 9, 1, 5, 9, 7, 4, 0, 7, 4, 10, 0],
    [0, 4, 7, 8, 4, 9, 2, 6, 5, 1, 8, 6, 9, 2, 3, 3, 9, 0],
  ]
  for (const [d, n, wide, ink, wash, slant] of [
    [1, 5, 1.52, 0x20202c, 0x70929c, 0.26],
    [9, 6, 1.92, 0x28232b, 0xbabcc2, 0.076],
    [21, 4, 1.36, 0x92b2b6, 0x291f2c, 0.27],
    [27, 4, 2.35, 0x1c2e3d, 0xaad0d9, -0.07],
    [37, 3, 1.56, 0x7b3536, 0xbbb4a7, 0.45],
    [46.7, 6, 1.69, 0x24323c, 0x8a867e, 0.18],
    [57.2, 5, 1.79, 0x2e2c37, 0xbfcad2, -0.17],
  ]) {
    for (let i = 0; i < n; i++) {
      const line = hands[(Math.floor(d) + i * 5) % hands.length]
      const phase = d + i * 2.3
      const scale = 0.114 + 0.011 * Math.cos(phase)
      const thick = 0.326 + 0.104 * Math.sin(phase * 5)
      const point = (j, offset, layer) => {
        const h = line[j + 1] * scale - 0.52
        const t = start + d + (i + line[j] * 0.113 + slant * h) * wide + offset + 0.071 * Math.sin(j + phase)
        return [-3.754 - layer * 0.016, grade(t) - 1.39 + h + 0.061 * Math.cos(phase + j * 0.5) + offset, t]
      }
      for (const [layer, tint, shift, w] of [
        [0, ink, 0, thick + 0.215],
        [1, wash, 0.061, thick],
        [2, 0xdbd9ca, 0.152, 0.046],
      ]) {
        for (let j = 0; j + 2 < line.length; j += 2) {
          if (layer === 2 && (i + j) % 3) continue
          beam(tint, point(j, shift, layer), point(j + 2, shift, layer), 0.014, w, 1.16)
        }
      }
    }
  }
}

function eastChannel({ make }) {
  const site = make.sections({ riveted: true })
  const { box, beam, shadow } = site
  const start = -365.7,
    end = start + 3 * 22.86
  abutment(site, start, -1, 11.4)
  abutment(site, end, 1, 11.4)
  track(site, start, end, false)
  walk(site, start, end, 4.71)
  for (let j = 0; j < 3; j++) {
    const t = start + j * 22.86,
      b = t + 22.86
    if (j) seat(site, t, grade(t) - 2.32, 11.43, true)
    for (const u of [-3.67, -3.23, -1.18, -0.74]) plate(site, t + 0.09, b - 0.09, u, 1.758, 0.328, 0x523e35)
    const line = (u, y) => (z) => [u, grade(z) + y, z]
    for (const u of [0.51, 1.62, 2.73, 3.84]) {
      const g = line(u, -1.34)
      beam(0xb1a18c, g(t), g(b), 1.04, 1.79, 0.73)
    }
    box(0x86796f, 2.17, grade(t + 11.43) - 0.31, t + 11.43, 4.54, 0.27, 22.86)
  }
  tags(site, start)
  shadow(10, 5.63)
}

export const site = definePlace({
  id: 'east-channel-railroad-bridge', origin: islandRail.slice(0, 2),
  heading: Math.atan2(islandRail[2], islandRail[3]), floor: grade(-331.41),
}, { skin: eastChannel })

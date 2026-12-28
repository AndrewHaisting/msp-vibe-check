import { islandSpan } from './island-trusses.js'
import { ground } from '../geography/ground.js'
import { strips } from '../geography/lines.js'
import { nearDetail } from '../detail.js'

export function trailBridges(works, shade) {
  strips((kind, half, line, bankSpan) => {
    if (!bankSpan) return
    const start = line[0]
    if (kind === 8 || kind === 0) return islandSpan(works, start, line.at(-1), kind === 8, shade)
    const { beam, finish } = works.site('Parkway crossing', start.x, start.z)
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      const length = b.station - a.station
      const dx = (b.x - a.x) / length,
        dz = (b.z - a.z) / length
      const point = (s, u, h) => [
        a.x - start.x + dx * s - dz * u,
        a.y + (s * (b.y - a.y)) / length + h,
        a.z - start.z + dz * s + dx * u,
      ]
      const steel = 0x586263
      const along = (color, u, h, w, d) => beam(color, point(0, u, h), point(length, u, h), w, d)
      along(0xaaa08e, 0, -0.18, half * 2 + 0.08, 0.33)
      for (const side of [-1, 1]) {
        const u = side * (half - 0.065)
        along(steel, u * 0.79, -0.44, 0.18, 0.61)
        along(steel, u * 0.79, -0.74, 0.31, 0.056)
        along(steel, u, 1.21, 0.093, 0.071)
        along(steel, u, 0.58, 0.056, 0.056)
        along(0xb5ad9a, u, 0.06, 0.17, 0.13)
        const panels = Math.ceil(length / 2.4)
        for (let j = 0; j <= panels; j++) {
          const s = (length * j) / panels
          beam(steel, point(s, u, 0.07), point(s, u, 1.21), 0.075, 0.075)
        }
      }
    }
    finish()
  })
}

export function olson(works) {
  const x0 = -2228.5,
    z0 = -231.8
  const { beam, box, lamp, finish } = works.site('Ole Olson trail', x0, z0)
  const steel = 0x3c4039
  strips((kind, half, line) => {
    const start = line[0]
    const distances = {
      '-2339.1': [72, 101],
      '-2228.5': [43, 72, 101, 130, 159],
      '-2106.6': [14, 43, 72, 101, 130, 159],
    }[start.x]
    if (kind !== 4 || !distances) return
    let slot = 0
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      const length = b.station - a.station
      const dx = (b.x - a.x) / length,
        dz = (b.z - a.z) / length
      while (distances[slot] < b.station) {
        const next = distances[slot++]
        const x = a.x + dx * (next - a.station) + dz * (half + 0.88)
        const z = a.z + dz * (next - a.station) - dx * (half + 0.88)
        const y = ground(x, z)
        const p = (u, h) => [x - x0 - u * dz, y + h, z - z0 + u * dx]
        box(0x9e998d, ...p(0, -0.16), 0.4, 0.49, 0.4, 0.64)
        box(steel, ...p(0, 0.3), 0.22, 0.47, 0.22)
        beam(steel, p(0, 0.12), p(0, 4.47), 0.099)
        beam(steel, p(0, 4.41), p(0.15, 4.78), 0.09)
        beam(steel, p(0.15, 4.78), p(0.42, 4.97), 0.09)
        beam(steel, p(0.42, 4.97), p(0.95, 5.03), 0.09)
        beam(steel, p(0.74, 4.94), p(1.44, 4.94), 0.34, 0.143)
        beam(0xffe6b6, p(0.83, 4.855), p(1.39, 4.855), 0.26, 0.046, 1, 2.5)
        lamp(...p(1.12, 4.78), 0xffcd89, 0.24, 6)
      }
    }
  })
  const obj = finish()
  if (obj.count) nearDetail(obj.geometry, 420)
}

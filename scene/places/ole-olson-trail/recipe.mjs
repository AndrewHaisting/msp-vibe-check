import { definePlace } from '../define.mjs'
import { terrainHeight } from '../../geography/heights.mjs'
import { strips } from '../../geography/lines.js'

const origin = [-2228.5, -231.8]

function olson({ make }) {
  const [x0, z0] = origin
  const { beam, box, lamp } = make.sections({ range: 420 })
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
        const y = terrainHeight(x, z)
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
}

export const site = definePlace({
  id: 'ole-olson-trail', origin, floor: terrainHeight(...origin),
}, { skin: olson })

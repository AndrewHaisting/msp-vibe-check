import { plazaLocal } from './columbia.js'
import { ground } from '../river/ground.js'
import { surfaceLevel } from '../river/course.js'
import { seedRandom } from '../model.js'
import { onStrip, strips } from './lines.js'
import { inPark } from '../parkway/grade.js'

export function meadow(field, record) {
  const random = seedRandom(2639)
  strips((type, half, line) => {
    if (type === 6 || type === 16 || line[0].y !== null) return
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      if (a.x < -1160 || a.x > 2310 || a.z < -1540 || a.z > 510) continue
      const length = b.station - a.station
      const dx = (b.x - a.x) / length,
        dz = (b.z - a.z) / length
      for (const side of [-1, 1]) {
        for (let t = random() * 0.3; t < length; t += 0.14 + random() * 0.23) {
          const wide = random() ** 3
          const width = (a.half ?? half) * (1 - t / length) + (b.half ?? half) * t / length
          const offset = side * (width + 0.025 + wide * 2.46)
          const x = a.x + t * dx - dz * offset,
            z = a.z + t * dz + dx * offset
          if (x > 561 && x < 618 && z > 51 && z < 91) {
            const [u,v]=plazaLocal(x,z)
            if (u > -29 && u < 25 && v > (u<5 ? -6.62 : -4.22) && v < 12) continue
          }
          if (inPark(x, z) || onStrip(x, z, 0.935)) continue
          const y = ground(x, z)
          if (y < surfaceLevel(x, z) + 0.07) continue
          const tuft = Math.sin(x * 0.52 + z * 0.17) + Math.cos(z * 0.41 - x * 0.16)
          const tall = type >= 3 && wide > 0.12 && tuft > 0.67
          const height = (tall ? 0.19 + 0.25 * random() : 0.049 + 0.067 * random()) * (0.86 + 0.14 * tuft)
          record({ x, y, z, height, tall })
        }
      }
    }
  })
  for (const [x, z, height] of field.grasses) {
    record({ x, y: ground(x, z), z, height, tall: true })
  }
}

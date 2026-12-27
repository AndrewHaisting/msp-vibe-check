import { onStrip } from '../trails/lines.js'
import { inPark } from '../parkway/grade.js'
import { seedRandom } from '../model.js'
import { FloatRows } from '../records.js'
import { compact } from '../quality.js'
import { level } from './course.js'
import { cell } from './ground.js'

const { sqrt, floor, min, max, sin, cos } = Math
const stride = 12, cellSize = 128
export function deposits(geo) {
  const p = geo.attributes.position.array
  const field = geo.attributes.strata.array
  const ix = geo.index.array
  const rng = seedRandom(3717)
  const cells = new Map()
  function lay(x, y, z, w, h, d, angle, shelf) {
    if (onStrip(x, z)) return
    const key = cell(floor(x / cellSize), floor(z / cellSize))
    if (!cells.has(key))
      cells.set(key, {
        x: (floor(x / cellSize) + 0.5) * cellSize,
        z: (floor(z / cellSize) + 0.5) * cellSize,
        ledges: new FloatRows(stride, 64),
        stones: new FloatRows(stride, 64),
        radius: 0,
      })
    const c = cells.get(key)
    const range = min(495, 38 + w * (shelf ? 103 : 169))
    c.radius = max(c.radius, range)
    const row = shelf ? c.ledges : c.stones
    const i = row.next(), data = row.block
    data[i] = x
    data[i + 1] = y
    data[i + 2] = z
    data[i + 3] = level(x, z)
    data[i + 4] = w
    data[i + 5] = h
    data[i + 6] = d
    data[i + 7] = range
    data[i + 8] = cos(angle)
    data[i + 9] = sin(angle)
    data[i + 10] = rng()
    data[i + 11] = shelf ? 1 : 0
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2]
    const x = p[3 * a],
      y = p[3 * a + 1],
      z = p[3 * a + 2]
    if (inPark(x, z, 9)) continue
    if (x < -5660 || x > 9800 || (x > -345 && x < 230 && z > -70 && z < 154)) continue
    if (x > -393 && x < -168 && z > 139 && z < 191) continue
    const inland = min(field[a * 4 + 1], field[b * 4 + 1], field[c * 4 + 1])
    if (inland > 62) continue
    const bed = max(field[a * 4 + 3], field[b * 4 + 3], field[c * 4 + 3])
    const sand = (field[a * 4 + 2] + field[b * 4 + 2] + field[c * 4 + 2]) / 3
    const dx = p[3 * b] - x,
      dy = p[3 * b + 1] - y,
      dz = p[3 * b + 2] - z
    const ex = p[3 * c] - x,
      ey = p[3 * c + 1] - y,
      ez = p[3 * c + 2] - z
    const nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez,
      nz = dx * ey - dy * ex
    const area = sqrt(nx * nx + ny * ny + nz * nz) * 0.5
    if (area < 0.27) continue
    const steep = 1 - ny / (2 * area)
    const angle = Math.atan2(nx, -nz)
    if (inland === 0) {
      const wet =
        field[a * 4] < 0 && field[b * 4] < 0
          ? [a, b, c]
          : field[b * 4] < 0 && field[c * 4] < 0
            ? [b, c, a]
            : field[c * 4] < 0 && field[a * 4] < 0
              ? [c, a, b]
              : null
      if (wet) {
        const [l, r, s] = wet.map((k) => k * 3)
        const span = Math.hypot(p[l] - p[r], p[l + 2] - p[r + 2])
        const depth = (area * 2) / max(span, 0.1)
        const patch = 0.74 + 0.3 * sin(0.061 * x + 0.083 * z) + 0.25 * cos(0.52 * x - 0.38 * z)
        const density = (sand > 0.25 ? 0.13 : 1.11 + patch) * span
        for (let k = 0; k < density; k++) {
          const f = rng(),
            q = rng() ** 2
          const u = min(0.68, (q * min(3.5, patch * 3.2)) / depth)
          const v = (1 - u) * f,
            t = 1 - u - v
          const scale = (sand > 0.25 ? 0.48 : 1) * (0.096 + rng() ** 1.86 * 0.49) * (0.6 + 0.62 * patch)
          lay(
            t * p[l] + v * p[r] + u * p[s],
            t * p[l + 1] + v * p[r + 1] + u * p[s + 1] + 0.28 * scale,
            t * p[l + 2] + v * p[r + 2] + u * p[s + 2],
            scale * (1 + rng()),
            scale * (0.71 + 0.61 * rng()),
            scale * (1 + rng()),
            rng() * 6.28,
            false,
          )
        }
      }
    }
    if (sand > 0.33 || steep < 0.116 || (!bed && inland > 17)) continue
    const density = bed ? 0.22 : steep > 0.25 ? 0.145 : 0.056
    const number = min(236, floor(area * density + rng()))
    for (let j = 0; j < number; j++) {
      const k = sqrt(rng()),
        v = k * rng(),
        u = k - v
      const radius = 0.28 + rng() ** 1.26 * (bed ? 1.97 : 1.31)
      lay(
        x + dx * u + ex * v,
        y + dy * u + ey * v,
        z + dz * u + ez * v,
        radius * (1.11 + 1.63 * rng()),
        radius * (0.086 + 0.23 * rng()),
        radius * (0.117 + 0.29 * rng()),
        angle + 0.28 * (rng() - 0.5),
        true,
      )
    }
  }
  for (const c of cells.values()) {
    c.ledges = c.ledges.pack()
    c.stones = c.stones.pack()
  }
  return Array.from(cells.values())
}

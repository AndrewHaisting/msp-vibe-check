import { refine } from './refine.js'
import { grades } from '../geography/grades.js'
import { subgrade } from '../geography/parkway-grade.js'
import { avenueCut } from '../geography/hennepin-approaches.js'
import { trackBed } from '../geography/rail-bed.js'
import data from './terrain.json' with { type: 'json' }
import { level } from './course.js'
import { shore } from './shore.js'
import { readSurvey } from './fans.js'

export function relief() {
  const { samples: [xs, zs, ys, dist, surface], indices: [a, b, c] } = readSurvey(data)
  const Index = xs.length > 65535 ? Uint32Array : Uint16Array
  const original = new Float64Array(xs.length * 3),
    soil = new Float32Array(xs.length * 4),
    triangles = new Index(a.length * 3)
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] / 4,
      z = zs[i] / 4,
      d = dist[i]
    const water = level(x, z)
    let y = d === 0 ? water - 0.38 : ys[i] / 5
    if (d && d < 670) y = Math.max(water + 0.28, y)
    if (d && d < 670 && ((x > 220 && x < 1550) || (x > 9060 && x < 9500))) {
      const reach = Math.min(35, 3 + d * 1.5)
      y = Math.max(y, level(x - reach, z - reach) + 0.32, level(x - reach, z + reach) + 0.32)
    }
    if (x >= -348 && x <= 236 && z > shore(x) - 13 && z < 80) y = Math.min(y, 1.25, (shore(x) - z - 1) * 0.28)
    if (x > -405 && x < 430 && z > 82 && z < 230 && (x >= -75.8 || z < 159))
      y = Math.min(y, 3)
    y = avenueCut(x, z, subgrade(x, z, y))
    original[i * 3] = x
    original[i * 3 + 1] = trackBed(x, z, y)
    original[i * 3 + 2] = z
    const kind = surface[i]
    soil[i * 4] = y - water
    soil[i * 4 + 1] = d
    soil[i * 4 + 2] = kind === 1 ? 1 : kind === 3 ? 1.35 : 0
    soil[i * 4 + 3] = kind === 2 ? 1 : 0
  }
  for (let i = 0; i < a.length; i++) {
    triangles[i * 3] = a[i]
    triangles[i * 3 + 1] = a[i] + c[i]
    triangles[i * 3 + 2] = a[i] + b[i]
  }
  return { ...refine(original, soil, triangles, grades()), surface, dist }
}

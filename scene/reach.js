import { first, last, edgeZ } from './parkway/profile.js'
import { parkFloor } from './parkway/grade.js'
import { overlays } from './river/ground.js'
import * as T from 'three'
import plan from './plan.json'
import { batch, surface, seedRandom } from './model.js'

const west = [
  [-1420, 319],
  [-1240, 361],
  [-1040, 349],
  [-918, 341],
  [-830, 318],
  [-763, 292],
  [-692, 258],
  [-614, 229],
  [-555, 196],
  [-482, 154],
  [-431, 145],
  ...plan.west,
  [315, 103],
  [380, 98],
  [428, 93],
  [466, 86],
  [512, 70],
  [568, 46],
  [620, 32],
  [656, 12],
  [690, -11],
  [745, -76],
  [882, -137],
  [1050, -187],
]

export function wall(x) {
  if (x >= first && x <= last) return edgeZ(x) - 0.25
  let i = 1
  while (i < west.length - 1 && west[i][0] < x) i++
  const [a, z] = west[i - 1],
    [b, v] = west[i]
  return T.MathUtils.lerp(z, v, (x - a) / (b - a))
}

function riverwalk(scene, m, lamps) {
  // Lift over the coping in the last few metres of the approach.
  overlays.push(parkFloor)
  overlays.push((x, z) => {
    if (x < -392 || x >= first || z < 50 || z > 238) return -Infinity
    const d = z - wall(x)
    // The path drops down under the railroad behind this wall.
    return 3.245 - Math.max(0, -d - 0.96, d - 0.58) * 1.07
  })
  const { box, finish } = batch(scene)
  const random = seedRandom(802)
  const rail = surface(0x364540)
  for (let j = 1; j < west.length; j++) {
    const [x, z] = west[j - 1],
      [u, v] = west[j]
    if (x < -400 || x >= first) continue
    const width = Math.hypot(v - z, u - x)
    if (width < 0.5) continue
    const angle = Math.atan2(z - v, u - x),
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    function part(mat, t, depth, y, w, h, d, tint) {
      box(mat, x + t * (u - x) + dx * depth, y, z + t * (v - z) + dz * depth, w, h, d, tint, angle)
    }
    part(m.mortar, 0.5, -0.12, 1.46, width + 0.1, 3.34, 0.71, 0x766e5f)
    part(m.stone, 0.5, -0.27, 3.15, width + 0.16, 0.19, 0.93, 0xbcb5a6)
    part(m.stone, 0.5, -0.34, 0.24, width + 0.18, 0.69, 0.64, 0x4c4a41)
    for (let level = 0; level < 4; level++) {
      const n = Math.max(1, Math.floor(width / (1.56 + 0.23 * (level % 2))))
      for (let i = 0; i < n; i++) {
        const tint = new T.Color(0xa79c88).multiplyScalar(0.65 + random() * 0.37)
        part(
          m.stone,
          (i + 0.5) / n,
          -0.42,
          0.89 + level * 0.614,
          width / n - 0.023,
          0.6,
          0.396 + 0.064 * random(),
          tint,
        )
      }
    }
    for (const y of [3.45, 4.21]) part(rail, 0.5, 0.11, y, width + 0.08, 0.08, 0.068)
    for (let i = 0; i < width; i += 1.72) part(rail, i / width, 0.11, 3.74, 0.073, 1.04, 0.073)
    for (let i = 11; i < width; i += 25) {
      part(rail, i / width, 2.43, 5.39, 0.15, 4.91, 0.15)
      part(lamps, i / width, 2.43, 7.99, 0.45, 0.63, 0.45)
      part(rail, i / width, 2.43, 8.36, 0.68, 0.15, 0.68)
    }
  }
  finish()
}

export function crossings(scene, m) {
  const lamps = surface(0xbaad87)
  riverwalk(scene, m, lamps)
  return (night) => lamps.emissive.set(night ? 0xffdc98 : 0).multiplyScalar(3.6)
}

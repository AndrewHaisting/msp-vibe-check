import { MathUtils, Vector3 } from 'three'
import { offsets, roadway } from './road.js'

// Metres. Local +Z points through the windscreen. The axle stations
// locate both the wheel wells and the two contact points used for pitch.
export const fleet = {
  sedan:   { length: 4.74, width: 1.83, height: 1.46, radius: .321, back: -1.33, front: 1.47 },
  utility: { length: 4.53, width: 1.86, height: 1.69, radius: .354, back: -1.37, front: 1.36 },
  pickup:  { length: 5.77, width: 2.01, height: 1.94, radius: .391, back: -1.59, front: 1.98 },
  van:     { length: 5.68, width: 2.02, height: 2.53, radius: .36,  back: -1.62, front: 1.89 },
  bus:     { length: 12.19, width: 2.59, height: 3.32, radius: .511, back: -2.89, front: 3.24 },
}

const lanes = [
  // Direction, lane from median, free speed, positions in the first frame.
  // Stagger the groups arriving from either end. Wider gaps behind the bus.
  [ 1, 0, 13.15, [-330, -178, -133, 14, 85, 248, 288, 377, 433]],
  [ 1, 1, 12.26, [-282, -251, -120, -72, 47, 127, 271, 346, 404]],
  [ 1, 2, 11.28, [-328, -197, -98, 26, 73, 181, 348, 434]],
  [-1, 0, 13.01, [-324, -285, -88, -5, 141, 197, 242, 357, 456]],
  [-1, 1, 12.39, [-363, -267, -226, -145, -34, 38, 65, 214, 312, 442]],
  [-1, 2, 11.46, [-349, -188, -69, 93, 168, 278, 406]],
]

const colors = [
  0xd5d7dc, 0x808884, 0x303537, 0x101724, 0x22385a, 0x9b1919, 0x2e3437,
  0xb9c1c6, 0x242831, 0xf2f0ec, 0x537778, 0x8f979b, 0xe8e4de, 0x191b20,
  0x797477, 0xb7aaa1, 0x434b50, 0x174571, 0xefece4, 0x672332, 0x171719,
  0xb94b18, 0x223048, 0xdcdadd, 0x383d43, 0x79838d, 0x6b737a, 0xf7f6f3,
]
const styles = [
  'sedan', 'utility', 'sedan', 'pickup', 'utility', 'utility', 'sedan', 'sedan',
  'utility', 'pickup', 'sedan', 'utility', 'pickup', 'sedan', 'utility',
]

// Tabulate arc length, so speed through the two bends and the rate of
// rotation at the hubs both follow actual distance along the pavement.
function track(side, lane) {
  const start = side < 0 ? -390 : 504
  const offset = offsets[lane]
  const distance = new Float32Array(895)
  const prev = roadway(side, start, undefined, offset), next = new Vector3()
  for (let i = 1; i < distance.length; i++) {
    roadway(side, start - side * i, next, offset)
    distance[i] = distance[i - 1] + prev.distanceTo(next)
    prev.copy(next)
  }
  const length = distance.at(-1)
  function along(d, out) {
    let lo = 0, hi = distance.length - 1
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1
      if (distance[mid] > d) hi = mid
      else lo = mid
    }
    const step = lo + (d - distance[lo]) / (distance[hi] - distance[lo])
    return roadway(side, start - side * step, out, offset)
  }
  return { along, length, at: z => distance[(start - z) * side] }
}

export function trafficPlan() {
  const list = []
  let n = 0
  for (const [side, lane, speed, stations] of lanes) {
    const path = track(side, lane)
    for (const z of stations) {
      let style = styles[n % styles.length]
      if (lane === 2) {
        if (side < 0 && z === -188) style = 'bus'
        if (z === 26 || z === 406) style = 'van'
      }
      let tint = colors[(n * 13 + 5) % colors.length]
      if (z === 73) tint = 0xb2211d
      if (style === 'van') tint = z === 26 ? 0xe4e4e4 : 0x245283
      list.push({
        path, side, lane, style, tint, speed, distance: path.at(z),
        phase: n++ * 3.8197, shape: fleet[style],
      })
    }
  }
  return list
}

const front = new Vector3(), back = new Vector3()
// All poses are functions of time alone. Pausing, warming shaders and
// taking a reflection never advance the simulation an extra step.
export function follow(car, time, position, forward) {
  const { path, phase, speed, shape } = car
  const travel = car.distance + speed * time + 2.4 * Math.sin(.29 * time + phase)
  const d = MathUtils.euclideanModulo(travel, path.length)
  path.along(d + shape.front, front)
  path.along(d + shape.back, back)
  position.lerpVectors(back, front, -shape.back / (shape.front - shape.back))
  forward.subVectors(front, back).normalize()
  car.turn = travel / shape.radius
  car.opacity = MathUtils.smoothstep(Math.min(d, path.length - d), 6, 74)
}

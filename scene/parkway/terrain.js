import { MathUtils } from 'three'
import { verge } from './verge.js'
import { railing } from './railing.js'
import { spillLight } from './lighting.js'
import {
  first, last, edgeZ, bankZ, corners, inlandZ, walkY, wallStart, wallEnd, landY, trailWest,
  trailEast, trailZ, trailY, roadZ, roadHalf, roadY,
} from './profile.js'
import { strips, stations } from './strips.js'
import { paving, sidewalk, asphalt, stone, lawn, revetment, trail } from './pavement.js'

const { lerp } = MathUtils

// Add the two sloping corners independently, for a crisp line of light
// on the top and a shadow in the reveal under it.
function seat(parent, map, lit) {
  const seat = strips(parent, lit(paving(map, stone, 0xbcbcb3)), true)
  const line = stations(wallStart, wallEnd, 0.18, inlandZ)
  const shape = [
    [0.02, -0.055], [0.02, 0.047], [0.012, 0.052], [0.012, 0.37],
    [0, 0.376], [0, 0.455], [0.019, 0.474], [0.502, 0.474],
    [0.52, 0.456], [0.52, -0.04],
  ]
  const part = ({ x, z, s }, [d, h]) => [x, walkY(x) + h, z + d, s, h + d, h]
  for (let j = 1; j < shape.length; j++) {
    seat.add(line.map(row => [part(row, shape[j - 1]), part(row, shape[j])]))
  }
  for (const end of [line[0], line.at(-1)]) {
    const cap = [0, 0.518].map(d => [
      part(end, [d, 0]), part(end, [d, 0.459]),
    ])
    seat.add(end === line[0] ? cap.reverse() : cap)
  }
  seat.finish().castShadow = true
}

// The diagonal path bends toward the stairs. Sample both edges and the
// middle so the paving follows the rise of the ground underneath.
function connectors(path) {
  const crossings = []
  function link(points, halfWidth, lift = 0.018) {
    const rows = []
    let station = 0
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i]
      const dx = bx - ax, dz = bz - az
      crossings.push({ ax, az, dx, dz, radius: halfWidth + 0.018 })
      const len = Math.hypot(dx, dz)
      const count = Math.ceil(len / 0.36)
      for (let j = i === 1 ? 0 : 1; j <= count; j++) {
        const s = j / count
        const row = []
        for (let k = -3; k <= 3; k++) {
          const d = halfWidth * k / 3
          const x = ax + s * dx - dz * d / len
          const z = az + s * dz + dx * d / len
          row.push([x, landY(x, z) + lift, z, station + len * s, d + halfWidth, halfWidth - d, halfWidth + d])
        }
        rows.push(row)
      }
      station += len
    }
    path.add(rows)
  }
  link([[13.3, 177.3], [16.1, 180.2], [19.4, 182.9], [24.5, 184.9], [32.8, 186.5],
    [42.5, 185.2], [46.2, 184.3], [83.2, 160.3], [89.8, 159.6], [94.9, 160.3],
    [99.9, 162.7], [104.5, 166], [106.5, 168.4], [108.1, 171.7], [108.8, 174.8]], 1.43)
  link([[82.95, 157.65], [83.2, 160.5]], 1.41, 0.027)
  link([[104.5, 166], [106.8, 165.7], [111.4, 166.2], [122.2, 164.1]], 1.03, 0.026)
  for (const x of [158.2, 220.9, 283.6]) {
    link([[x, inlandZ(x) - 0.31], [x + 1.3, trailWest(x + 1.3) + 0.1]], 1.21)
    link([[x + 2.06, trailEast(x + 2.06) - 0.1], [x + 2.97, roadZ(x + 2.97) - roadHalf(x + 2.97)]], 1.09)
  }
  return crossings
}

export function parkway(parent, m) {
  const map = m.stone.map
  const { lit, set } = spillLight()
  const walk = strips(parent, lit(paving(map, sidewalk)))
  const grass = strips(parent, lit(lawn(map, m.grass, m.chips)))
  const river = strips(parent, paving(map, revetment), true)
  const coping = strips(parent, paving(map, stone, 0xb6ae9e), true)
  const bike = strips(parent, paving(map, trail))
  const street = strips(parent, paving(map, asphalt))
  const bank = stations(first, last, 0.51, bankZ, corners)

  function top(target, section) {
    target.add(bank.map(({ x, s }) => section(x, edgeZ(x), s, walkY(x))))
  }
  top(river, (x, z, s, y) => [
    [x, -1.5, z - 0.249, s, -1.5], [x, y - 0.206, z - 0.249, s, y - 0.206],
  ])
  top(coping, (x, z, s, y) => [
    [x, y - 0.22, z - 0.308, s, -0.22], [x, y, z - 0.308, s, 0],
  ])
  top(walk, (x, z, s, y) => {
    const w = inlandZ(x) - z
    const outset = z - bankZ(x)
    return [[x, y, z - 0.308, s, outset - 0.308, 0, w + 0.308],
      [x, y, z + w, s, w + outset, w + 0.308, 0]]
  })
  top(grass, (x, z, s) => {
    const start = inlandZ(x), end = trailWest(x), w = end - start
    return [0, Math.min(0.21, w * 0.09), Math.min(0.46, w * 0.17), w * 0.29, w * 0.57,
      w * 0.79, w].map(d => [x, landY(x, start + d), start + d, s, d, d, w - d])
  })
  top(bike, (x, z, s) => {
    const left = trailWest(x), right = trailEast(x), w = right - left
    return [
      [x, landY(x, left), left, s, left - trailZ(x), 0, w],
      [x, trailY(x), right, s, right - trailZ(x), w, 0],
    ]
  })
  top(grass, (x, z, s) => {
    const left = trailEast(x), right = roadZ(x) - roadHalf(x) - 0.14
    return [
      [x, trailY(x), left, s, 0, 4, right - left],
      [x, roadY(x) + 0.11, right, s, right - left, right - left + 4, 0],
    ]
  })
  for (const side of [-1, 1]) {
    top(coping, (x, z, s) => {
      const at = roadZ(x) + side * roadHalf(x)
      const height = roadY(x)
      const row = [
        [x, height, at, s, 0, 0], [x, height + 0.093, at, s, 0.093, 0.09],
        [x, height + 0.11, at + side * 0.02, s, 0.12, 0.12],
        [x, height + 0.11, at + side * 0.14, s, 0.24, 0.24],
      ]
      return side < 0 ? row.reverse() : row
    })
  }
  top(street, (x, z, s) => {
    const w = roadHalf(x), y = roadY(x), center = roadZ(x)
    return [[x, y, center - w, s, -w, 0, 2 * w], [x, y + 0.065, center, s, 0, w, w],
      [x, y, center + w, s, w, 2 * w, 0]]
  })
  top(coping, (x, z, s) => {
    const curb = roadZ(x) + roadHalf(x) + 0.14, y = roadY(x)
    return [[x, y + 0.11, curb, s, 0], [x, y + 0.22, curb + 5, s, 5]]
  })
  top(grass, (x, z, s) => {
    const back = roadZ(x) + roadHalf(x) + 5.14
    return [[x, roadY(x) + 0.22, back, s, 0, 9], [x, 3.1, back + 46, s, 46, 9],
      [x, 3.1, 327, s, 100, 9]]
  })
  const tick = verge(parent, lit, connectors(walk))
  for (const strip of [river, coping, walk, grass, bike, street]) strip.finish()
  seat(parent, map, lit)
  const lamps = railing(parent, lit, m.rail.map)
  let phase
  return (night, elapsed) => {
    tick(elapsed)
    if (phase === night) return
    phase = night
    set(night)
    lamps(night)
  }
}

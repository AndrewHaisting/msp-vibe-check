import { MathUtils } from 'three'
import { ironwork } from './iron.js'
import { dig, footings } from './footings.js'
import { paths, cutPaths } from './links.js'
import { verge } from './verge.js'
import { railing } from './railing.js'
import { underpass } from './underpass.js'
import { spillLight } from './lighting.js'
import {
  first, last, edgeZ, bankZ, corners, inlandZ, walkY, wallStart, wallEnd, landY, trailWest,
  trailEast, roadZ, roadHalf, roadY,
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

export function parkway(parent, m) {
  const map = m.stone.map
  const { lit, set, night: afterDark } = spillLight()
  const floor = underpass(afterDark)
  const walk = strips(parent, lit(paving(map, sidewalk)))
  const grass = strips(parent, lit(lawn(map, m.grass, m.chips, m.gravel)))
  const river = strips(parent, paving(map, revetment), true)
  const coping = strips(parent, paving(map, stone, 0xb6ae9e))
  const bike = strips(parent, paving(map, trail))
  const street = strips(parent, paving(map, asphalt))
  for (const strip of [walk, grass, bike, street, coping]) floor(strip.material)
  const bank = stations(first, last, 0.51, bankZ, corners)

  const { park, street: crossings } = paths()
  function top(target, section, cuts) {
    target.add(bank.map(({ x, s }) => section(x, edgeZ(x), s, walkY(x))), cuts)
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
  const surface = (detailed) => ({ x, s }) => {
    const start = inlandZ(x), end = trailWest(x), w = end - start
    const at = (distance, fraction) => Math.min(distance, w * fraction)
    const row = [0, at(0.21, 0.06), at(0.46, 0.13), at(0.86, 0.18), at(2, 0.25), at(4, 0.34), at(6, 0.4),
      at(8, 0.47), at(12, 0.58), at(16, 0.68), at(21, 0.78), at(26, 0.86), w * 0.94, w]
    if (detailed) row.push(w - 2.35, w - 1.18, w - .6, w - 3.15, w - 5.5, w - 7.25, w - 10)
    return row.sort((a, b) => a - b)
      .map(d => [x, landY(x, start + d), start + d, s, d, d, w - d])
  }
  const clip = cutPaths([...dig(), ...park], grass, walk)
  const from = bank.findIndex(p => p.x > 34), to = bank.findIndex(p => p.x > 92)
  grass.add(bank.slice(0, from + 1).map(surface(false)), clip)
  grass.add(bank.slice(from, to + 1).map(surface(true)), clip)
  grass.add(bank.slice(to).map(surface(false)), clip)
  top(bike, (x, z, s) => {
    const left = trailWest(x), right = trailEast(x), w = right - left
    return [
      [x, landY(x, left), left, s, -w * 0.5, 0, w],
      [x, landY(x, right), right, s, w * 0.5, w, 0],
    ]
  })
  top(grass, (x, z, s) => {
    const left = trailEast(x), right = roadZ(x) - roadHalf(x) - 0.14
    return [
      [x, landY(x, left), left, s, 0, 4, right - left],
      [x, roadY(x) + 0.11, right, s, right - left, right - left + 4, 0],
    ]
  }, cutPaths(crossings, grass, walk))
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
    const west = MathUtils.smoothstep(x, 8, 39) * (1 - MathUtils.smoothstep(x, 85, 119))
    return [[x, roadY(x) + 0.22, back, s, 0, 9],
      [x, lerp(roadY(x) + .18, 4.4, west), back + 4, s, 4, 9],
      [x, lerp(roadY(x) + .12, 4.15, west), back + 20, s, 20, 9],
      [x, 3.1, back + 46, s, 46, 9],
      [x, 3.1, 327, s, 100, 9]]
  })
  const tick = verge(parent, lit, park)
  for (const strip of [river, coping, walk, grass, bike, street]) strip.finish()
  seat(parent, map, lit)
  const guards = footings(parent, m, floor)
  ironwork(parent, m, floor)
  const lamps = railing(parent, lit, m.rail.map, guards)
  let phase
  return (night, elapsed) => {
    tick(elapsed)
    if (phase === night) return
    phase = night
    set(night)
    lamps(night)
  }
}

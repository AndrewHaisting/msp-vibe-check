import { underWashington } from '../geography/campus.js'
import { litSeat, byOverlook } from '../geography/gold-medal.js'
import { station, offset } from '../geography/raceway.js'
import sites from '../geography/features.json' with { type: 'json' }
import { terrainHeight as ground } from '../geography/heights.mjs'
import { surfaceLevel } from '../river/course.js'
import { pavedGround } from '../geography/paving.js'
import { inPark } from '../geography/parkway-grade.js'
import { seedRandom } from '../library/random.js'
import { strips } from '../geography/lines.js'

const sides = [-1, 1]

function inventory(add) {
  for (const side of sides) {
    add('pool', 60.73 + side * 12.5, -31, 1.4)
    add('pool', 60.73 + side * 25.2, -37.9, .95)
  }
  const random = seedRandom(1612)
  const nearby = []
  const lamps = new Set()
  function lamp(x, z, road = false) {
    if (underWashington(x, z)) return
    if (inPark(x, z, 1) || ground(x, z) < surfaceLevel(x, z) + 0.24 || pavedGround(x, z, 0.69)) return
    const key = Math.floor(x / 14) * 1024 + Math.floor(z / 14)
    if (lamps.has(key)) return
    lamps.add(key)
    add(road ? 'roadLamp' : 'lamp', x, z)
  }
  for (const [x, z] of sites.street_lamp) lamp(x, z)
  for (const s of sides) {
    for (const x of [-363, -332, -305, -277, -251, -185, -156])
      lamp(x, -103 + s * (x > -200 ? 7.22 : 8.83))
    for (const x of [-227, -200.6]) add('pool', x, -102.56 + s * 5.81, 1.32)
  }
  strips((type, half, line, bridge, extra) => {
    if (bridge || line[0].y !== null || type === 6) return
    let next = 9 + random() * 18
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1],
        b = line[j]
      if (a.x < -1170 || a.x > 2290 || a.z < -1560 || a.z > 510) continue
      const len = b.station - a.station
      const dx = (b.x - a.x) / len,
        dz = (b.z - a.z) / len
      nearby.push([a.x, a.z, dx, dz, len])
      if (extra || type === 5 || type === 7 || half < 1.21) continue
      while (next < b.station) {
        const t = Math.max(0, next - a.station)
        const off = (a.z > 100 || (a.x > 990 && a.z > -960) ? 1 : -1) * (half + 1.06)
        const x = a.x + dx * t - dz * off,
          z = a.z + dz * t + dx * off
        if (!pavedGround(x, z, 0.54)) lamp(x, z, type < 3)
        next += type < 3 ? 43 : 36
      }
    }
  })
  function orientation(x, z) {
    let distance = Infinity,
      angle = 0
    for (const [u, v, dx, dz, length] of nearby) {
      const t = Math.max(0, Math.min(length, (x - u) * dx + (z - v) * dz))
      const a = u + t * dx - x,
        b = v + t * dz - z
      const d = a * a + b * b
      if (d < distance) {
        distance = d
        angle = Math.atan2(dz, dx) + (b * dx - a * dz < 0 ? Math.PI : 0)
      }
    }
    return angle
  }
  for (const [kind, list] of Object.entries(sites)) {
    if (['sand', 'street_lamp', 'tree', 'hedge', 'wall', 'fence', 'parking', 'retaining_wall'].includes(kind))
      continue
    for (let [x, z] of list) {
      if (kind === 'bollard' && x === 986.6 && z === -561.7) {
        x = 987.909
        z = -561.544
      }
      if (kind === 'bollard' && x === 698.8 && z === -12.4) {
        x = 698.21
        z = -10.39
      }
      if (underWashington(x, z)) continue
      if (kind === 'bench' && litSeat(x, z)) continue
      if (inPark(x, z, 1) || ground(x, z) < surfaceLevel(x, z) + 0.1) continue
      const angle = orientation(x, z)
      if (pavedGround(x, z, 0.72) && kind !== 'bollard') {
        let clear = false
        for (const offset of [-0.68, 0.68, -1.2, 1.2, -1.84, 1.84, -2.4, 2.4]) {
          const u = x - Math.sin(angle) * offset,
            v = z + Math.cos(angle) * offset
          if (pavedGround(u, v, 0.48) || Math.abs(ground(x, z) - ground(u, v)) > 0.51) continue
          x = u
          z = v
          clear = true
          break
        }
        if (!clear) continue
      }
      add(kind, x, z, angle)
    }
  }
  for (const kind of ['wall', 'retaining_wall', 'fence'])
    for (const line of sites[kind]) {
      if (line[0][0] === 591.6 && line[0][1] === 71.5) continue
      const rail = kind === 'fence'
      if (rail && ((line[0][0] === 981.9 && line[0][1] === -561.7) || (line[0][0] === 700.5 && line[0][1] === -8.4))) continue
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          [u, v] = line[i]
        if (kind === 'retaining_wall' && line[0][0] === 1709.7 && line[0][1] === -1403 && i >= line.length - 4) continue
        const s = station(x, z),
          d = offset(x, z)
        if (underWashington(x, z)) continue
        if (rail && byOverlook(x, z)) continue
        if (!rail && s > -28 && s < 70 && d > 3 && d < 57) continue
        if (inPark(x, z, 1) || Math.hypot(x - u, z - v) > 120) continue
        add(rail ? 'fence' : 'wall', x, z, u, v)
      }
    }
}

const spots = []
inventory((...args) => spots.push(args))
console.log(JSON.stringify(spots))

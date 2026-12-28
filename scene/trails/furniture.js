import { underWashington } from '../geography/campus.js'
import { litSeat } from './medal.js'
import { byOverlook } from './garden.js'
import { station, offset } from '../geography/raceway.js'
import sites from '../geography/features.json' with { type: 'json' }
import { ground } from '../geography/ground.js'
import { surfaceLevel } from '../river/course.js'
import { nearDetail } from '../detail.js'
import { inPark } from '../geography/parkway-grade.js'
import { seedRandom } from '../model.js'
import { strips, onStrip } from '../geography/lines.js'

const green = 0x21483f,
  iron = 0x363938,
  oak = 0xba9062,
  silver = 0x989994,
  stone = 0xaaa28e
const sides = [-1, 1]

export function furniture(works, field) {
  for(const side of sides) {
    field.pool(60.73+side*12.5,-31,1.4)
    field.pool(60.73+side*25.2,-37.9,.95)
  }
  const batches = new Map(),
    random = seedRandom(1612)
  function tile(x, z, range = 235) {
    const key = [Math.floor(x / 256), Math.floor(z / 256), range].join()
    if (!batches.has(key)) batches.set(key, { site: works.site('Riverfront furniture', 0, 0), range })
    return batches.get(key).site
  }
  function frame(x, z, angle, range) {
    const y = ground(x, z),
      c = Math.cos(angle),
      s = Math.sin(angle)
    const { box, beam } = tile(x, z, range)
    const pt = (u, h, v) => [x + c * u - s * v, y + h, z + s * u + c * v]
    function plank(color, u, h, v, w, d, b, light = 1, glow = 0) {
      beam(color, pt(u - w / 2, h, v), pt(u + w / 2, h, v), b, d, light, glow)
    }
    function bar(color, a, b, w, h = w) {
      beam(color, pt(...a), pt(...b), w, h)
    }
    function post(color, u, v, top, w, base = -0.19) {
      box(color, ...pt(u, (base + top) / 2, v), w, top - base, w)
    }
    return { plank, bar, post }
  }
  function bench(x, z, angle, table) {
    const { plank, post, bar } = frame(x, z, angle)
    if (table) {
      for (let i = -2; i <= 2; i++) plank(oak, 0, 0.78, i * 0.155, 1.89, 0.061, 0.148)
      for (const side of sides) {
        plank(oak, 0, 0.464, side * 0.737, 1.91, 0.064, 0.287)
        plank(green, 0, 0.405, side * 0.737, 1.47, 0.063, 0.074)
        for (const i of sides)
          bar(green, [i * 0.69, 0.75, 0.29 * side], [i * 0.69, -0.12, 0.62 * side], 0.075)
        bar(green, [0.69 * side, 0.385, -0.84], [0.69 * side, 0.385, 0.84], 0.082)
      }
    } else {
      for (let j = 0; j < 5; j++) {
        plank(0xb6aa91, 0, 0.46, 0.1 * j - 0.21, 1.88, 0.054, 0.089)
        plank(0xc3b697, 0, 0.587 + j * 0.086, -0.213 - j * 0.019, 1.88, 0.075, 0.038)
      }
      for (const i of sides) {
        const u = i * 0.73
        post(green, u, 0, 0.44, 0.087)
        bar(green, [u, 0.39, -0.24], [u, 1, -0.35], 0.048)
        bar(green, [u, 0.4, -0.24], [u, 0.4, 0.24], 0.063)
        bar(green, [u, 0.68, -0.25], [u, 0.68, 0.175], 0.04)
        post(green, u, 0.16, 0.68, 0.042, 0.45)
        bar(green, [u, 0.044, -0.28], [u, 0.044, 0.28], 0.062)
      }
    }
    field.dab(x, z, 1.64, 0.85)
    field.dab(x + 0.4, z - 0.64, 1.29, 0.55)
  }
  const nearby = []
  const lamps = new Set()
  function lamp(x, z, road = false) {
    if (underWashington(x,z))return
    if (inPark(x, z, 1) || ground(x, z) < surfaceLevel(x, z) + 0.24 || onStrip(x, z, 0.69)) return
    const key = Math.floor(x / 14) * 1024 + Math.floor(z / 14)
    if (lamps.has(key)) return
    lamps.add(key)
    const y = ground(x, z),
      { box } = tile(x, z, 365)
    const h = road ? 6.26 : 4.26
    for (const [a, b, w] of [
      [-0.31, 0.17, 0.41],
      [0.17, 0.82, 0.243],
      [0.82, 0.93, 0.278],
      [0.91, h, 0.107],
      [h - 0.24, h - 0.075, 0.153],
      [h - 0.08, h + 0.046, 0.39],
      [h + 0.48, h + 0.57, 0.51],
      [h + 0.57, h + 0.66, 0.34],
      [h + 0.66, h + 0.815, 0.114],
    ])
      box(green, x, y + (a + b) * 0.5, z, w, b - a, w)
    box(0xffe3a1, x, y + h + 0.26, z, 0.312, 0.443, 0.312, 1, 6.4)
    for (const i of sides)
      for (const j of sides) box(iron, x + 0.163 * i, y + h + 0.26, z + 0.163 * j, 0.027, 0.46, 0.027)
    field.pool(x, z, h / 4.26)
  }
  for (const [x, z] of sites.street_lamp) lamp(x, z)
  for (const s of sides) {
    for (const x of [-363,-332,-305,-277,-251,-185,-156])
      lamp(x, -103 + s * (x > -200 ? 7.22 : 8.83))
    for (const x of [-227,-200.6]) field.pool(x,-102.56+s*5.81,1.32)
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
        if (!onStrip(x, z, 0.54)) lamp(x, z, type < 3)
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
      if(kind === 'bollard' && x === 986.6 && z === -561.7) {
        x=987.909
        z=-561.544
      }
      if (kind === 'bollard' && x === 698.8 && z === -12.4) {
        x=698.21
        z=-10.39
      }
      if (underWashington(x,z))continue
      if (kind === 'bench' && litSeat(x,z)) continue
      if (inPark(x, z, 1) || ground(x, z) < surfaceLevel(x, z) + 0.1) continue
      const angle = orientation(x, z)
      if (onStrip(x, z, 0.72) && kind !== 'bollard') {
        let clear = false
        for (const offset of [-0.68, 0.68, -1.2, 1.2, -1.84, 1.84, -2.4, 2.4]) {
          const u = x - Math.sin(angle) * offset,
            v = z + Math.cos(angle) * offset
          if (onStrip(u, v, 0.48) || Math.abs(ground(x, z) - ground(u, v)) > 0.51) continue
          x = u
          z = v
          clear = true
          break
        }
        if (!clear) continue
      }
      if (kind === 'bench' || kind === 'picnic_table') {
        bench(x, z, angle, kind === 'picnic_table')
        continue
      }
      const { plank, post, bar } = frame(x, z, angle)
      field.dab(x, z, 1.07, 0.6)
      if (kind === 'bicycle_parking') {
        for (let j = -1; j <= 1; j++) {
          const u = j * 0.79
          for (const s of sides) {
            post(green, u, s * 0.33, 0.73, 0.055)
            bar(green, [u, 0.73, s * 0.33], [u, 0.85, s * 0.219], 0.053)
          }
          bar(green, [u, 0.85, -0.22], [u, 0.85, 0.22], 0.052)
        }
      } else if (kind === 'waste_basket' || kind === 'recycling') {
        const color = kind === 'recycling' ? 0x235587 : green
        post(color, 0, 0, 0.91, 0.57)
        for (const h of [0.11, 0.85, 0.984]) plank(iron, 0, h, 0, 0.645, 0.074, 0.645)
        plank(0x131618, 0, 1.027, 0, 0.36, 0.024, 0.29)
        plank(0xd1cec2, 0, 0.64, 0.29, 0.23, 0.14, 0.013)
      } else if (kind === 'bollard') {
        post(green, 0, 0, 0.91, 0.135)
        post(0xe1d593, 0, 0, 0.88, 0.149, 0.77)
      } else if (kind === 'drinking_water') {
        post(green, 0, 0, 0.94, 0.184)
        plank(silver, 0, 0.962, 0, 0.358, 0.09, 0.33)
        plank(green, 0.19, 0.67, 0, 0.49, 0.09, 0.275)
      } else if (kind === 'flagpole') {
        post(silver, 0, 0, 9, 0.092)
      } else if (kind === 'traffic_signals') {
        post(iron, 0, 0, 4.12, 0.138)
        plank(0xe3a030, 0, 3.52, 0.14, 0.344, 1.14, 0.27)
        plank(iron, 0, 3.52, 0.28, 0.297, 1.09, 0.023)
        for (let i = 0; i < 3; i++)
          plank(
            [0xdc3221, 0x372911, 0x113422][i],
            0,
            3.87 - i * 0.35,
            0.31,
            0.18,
            0.18,
            0.04,
            1,
            i === 0 ? 1 : 0,
          )
      } else {
        const info = kind === 'information'
        post(green, 0, 0, info ? 1.8 : 2.47, 0.076)
        plank(
          info ? green : kind === 'stop' ? 0xb63422 : 0x176488,
          0,
          info ? 1.42 : 2.27,
          0.07,
          info ? 0.93 : 0.48,
          info ? 0.89 : 0.52,
          0.065,
        )
        plank(0xe5dfbe, 0, info ? 1.4 : 2.27, 0.109, info ? 0.785 : 0.35, info ? 0.64 : 0.075, 0.01)
      }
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
        if (underWashington(x,z)) continue
        if (rail && byOverlook(x,z)) continue
        if (!rail && s > -28 && s < 70 && d > 3 && d < 57) continue
        if (inPark(x, z, 1) || Math.hypot(x - u, z - v) > 120) continue
        const { beam, box } = tile(x, z)
        const count = Math.ceil(Math.hypot(x - u, z - v) / (rail ? 2.67 : 4.1))
        let a = [x, ground(x, z), z]
        for (let j = 1; j <= count; j++) {
          const xx = x + ((u - x) * j) / count,
            zz = z + ((v - z) * j) / count
          const b = [xx, ground(xx, zz), zz]
          if (rail) {
            box(iron, xx, b[1] + 0.56, zz, 0.083, 1.49, 0.083)
            for (const h of [0.28, 0.86, 1.25]) beam(green, [a[0], a[1] + h, a[2]], [xx, b[1] + h, zz], 0.061)
          } else {
            beam(stone, [a[0], a[1] - 0.34, a[2]], [xx, b[1] - 0.34, zz], 0.46, 2.06, 0.8, 0, 0.34)
            beam(0xc8bca7, [a[0], a[1] + 0.705, a[2]], [xx, b[1] + 0.705, zz], 0.56, 0.134)
          }
          field.dab(xx, zz, 1.68, 0.44)
          a = b
        }
      }
    }
  for (const { site, range } of batches.values()) {
    const mesh = site.finish()
    nearDetail(mesh.geometry, range)
  }
}

import crowns from '../trails/crowns.json' with { type: 'json' }
import { onStrip } from '../trails/lines.js'
import { inPark } from '../parkway/grade.js'
import { avenueVerge } from '../avenue/road.js'
import { seedRandom } from '../model.js'
import { railOffset, roadside } from './rail-bed.js'
import { unpack } from './encoding.js'
import { ground } from './ground.js'
import { surfaceLevel } from './course.js'
import trees from './wood.json' with { type: 'json' }

const { sin, cos, floor, sqrt } = Math

export function woodland(field, record) {
  const rng = seedRandom(46420)
  function plant(x, y, z, h, w, exposure, low, planted = false) {
    if (inPark(x, z, 6) && !(planted && x > 500 && z < 128)) return
    const original = z
    const u = railOffset(x, z)
    if (Math.abs(u) < 9) {
      x += (u < 0 ? -1 : 1) * (9 - Math.abs(u)) * 0.98
      z += (u < 0 ? -1 : 1) * (9 - Math.abs(u)) * 0.204
    }
    z = roadside(x, z)
    const clear = avenueVerge(x, z)
    if (z !== original || x !== clear) y = ground(clear, z)
    x = clear
    const terrace = (x+1002)**2+(z-156.5)**2 < 57
    const gangway = x > -935 && x < -924 && z > 105 && z < 132
    if (terrace || gangway || (!planted && onStrip(x, z))) {
      for (let i = 0; i < (low ? 4 : 5); i++) rng()
      return
    }
    record({ x, y, z, height: h, spread: w, low, form: planted ? 'planted' : 'wood' })
  }
  const [xs, zs, heights, colors] = trees.map((t) => unpack(t))
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] * 0.5,
      z = zs[i] * 0.5,
      h = heights[i]
    const y = ground(x, z)
    if (y < surfaceLevel(x, z) - 0.23) continue
    const shore = colors[i] > 7,
      light = (colors[i] & 7) / 7
    plant(x, y, z, h, (0.76 + 0.56 * rng()) * (h < 8 ? 1.27 : 1), light, false)
    const number = shore ? rng() * 3.9 : x > 1300 ? rng() * 1.56 : rng() * 1.11
    for (let n = 1; n < number; n++) {
      const a = rng() * 6.28,
        r = 1 + rng() * 4.5
      const u = x + r * cos(a),
        v = z + r * sin(a),
        g = ground(u, v)
      if (g < surfaceLevel(u, v) + 0.23 || Math.abs(g - y) > 4.9) continue
      plant(
        u,
        g,
        v,
        1.53 + rng() * Math.min(6, h * 0.51),
        1.36 + rng() * 1.18,
        light * 0.53 + rng() * 0.13,
        true,
      )
    }
  }
  const shore = seedRandom(7527)
  function thicket(ford, n, along, across, du, dt, height, low = true) {
    for (let i = 0; i < n; i++) {
      const angle = shore() * 6.28,
        r = sqrt(shore())
      const u = along + du * r * cos(angle),
        t = across + dt * r * sin(angle)
      const x = ford ? 9263 + 0.915 * u - 0.404 * t : 611.4 + 0.849 * u + 0.529 * t
      const z = ford ? -126 + 0.404 * u + 0.915 * t : -153.7 - 0.529 * u + 0.849 * t
      const y = ground(x, z)
      if (y < surfaceLevel(x, z) + 0.03) continue
      plant(
        x,
        y,
        z,
        height * (0.52 + 0.61 * shore()),
        (low ? 1.44 : 0.87) + 0.74 * shore(),
        0.46 + 0.52 * shore(),
        low,
      )
    }
  }
  for (const [u, t, h] of [
    [246, 8, 13],
    [268, 29, 11],
    [285, 23, 16],
    [308, 34, 17],
    [323, 29, 11],
    [351, 33, 7],
    [219, 48, 5],
    [98, 89, 9],
  ]) {
    thicket(true, 8, u, t, 9, 7, h, false)
    thicket(true, 27, u, t, 15, 11, h * 0.34)
  }
  thicket(true, 91, 57, -159, 126, 8, 15, false)
  thicket(true, 158, 70, -152, 127, 12, 5)
  thicket(true, 52, 168, -131, 103, 6, 5)
  thicket(false, 143, 87, -87, 68, 15, 5)
  thicket(false, 61, 109, -107, 45, 8, 4.1)
  thicket(false, 64, 132, -77, 21, 12, 8.7, false)
  for (const [x, z, h] of crowns) {
    const y = ground(x, z)
    if (y > surfaceLevel(x, z) + .16) plant(x, y, z, h, .87 + shore() * .28, .67 + shore() * .33, false)
  }
  for (const [x, z, h, w] of field.gardens)
    plant(x, ground(x, z), z, h, w, .72, true)
  for (const [x, y, z, h, w, shrub] of field.plantings)
    plant(x, y, z, h, w, .81, shrub, true)
}

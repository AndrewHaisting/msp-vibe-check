import { Soup, mason } from './soup.js'
import { radiate } from './glow.js'
import { writer } from './letters.js'
import { workshop } from './crafts.js'
import { Color, ShapeUtils, Vector2 } from 'three'

const triangulate = path => ShapeUtils.triangulateShape(path.map(([x, z]) => new Vector2(x, z)), [])

const linear = tint => new Color(tint).toArray()

export function city({ type, species }) {
  const soups = [], lamps = [], instances = [], landmarks = [], crafts = []
  function place(name, { origin = [0, 0], heading = 0 } = {}) {
    const soup = new Soup({ origin, heading })
    const { cos, sin } = soup
    const world = ([x, y, z]) => [origin[0] + x * cos + z * sin, y, origin[1] + z * cos - x * sin]
    const turn = ([x, y, z]) => [x * cos + z * sin, y, z * cos - x * sin]
    soups.push({ name, soup })
    function lamp(spot, tint, power, reach, aim = [0, -1, 0], spread = -.2, to = spot) {
      const l = Math.hypot(...aim) || 1
      const start = world(spot), end = world(to)
      lamps.push({ spot: start, light: linear(tint).map(v => v * power), reach, aim: turn(aim).map(v => v / l), spread, along: end.map((v, k) => v - start[k]) })
    }
    function halo(spot, light, size) {
      lamps.push({ spot: world(spot), light, reach: 0, aim: [0, -1, 0], spread: -2, along: [0, 0, 0], halo: size })
    }
    function grow(kind, x, y, z, height, { spread = 1, yaw = 0, tone = .5, observed = false } = {}) {
      if (!species.has(kind)) throw Error('Unknown species ' + kind)
      const [u, v, w] = world([x, y, z])
      instances.push({ kind, x: u, y: v, z: w, height, spread, yaw: yaw + heading, tone, observed })
    }
    return {
      soup, lamp, halo, grow, workshop: workshop(crafts), make: mason(soup), light: { lamp }, letters: { write: writer(soup, type) }, shapes: { triangulate },
      emphasize(x, z, radius, weight) {
        const [u, , w] = world([x, 0, z])
        landmarks.push({ x: u, z: w, radius, weight })
      },
      radiate(options) { radiate(soup, lamps, options) },
    }
  }
  return { place, soups, lamps, instances, landmarks, crafts }
}

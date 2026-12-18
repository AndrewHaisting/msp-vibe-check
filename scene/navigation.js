import { MathUtils, Vector3 } from 'three'
import { bend, grade, origin, outer, skew } from './alignment.js'
import { edgeZ, eyeHeight, inlandZ, start, walkY, walkZ, last } from './parkway/profile.js'

const { clamp, degToRad, lerp, smoothstep } = MathUtils
const cos = Math.cos(skew)
const sin = Math.sin(skew)
const sideLimit = outer + 0.9
const islandLimit = x => clamp(6 + (origin - sideLimit - x), 6, 53)
const station = ({ x, z }) => (x - origin) * sin + z * cos
const offset = p => (p.x - origin) * cos - p.z * sin - bend(station(p))
const deck = p => grade(station(p))

export function constrain(position, previous) {
  position.x = clamp(position.x, -16, last - 3)
  position.z = clamp(position.z, islandLimit(position.x), 226)
  position.y = clamp(position.y, 1, 100)

  const x = offset(position)
  const height = deck(position)
  const below = height - 3.4
  const above = height + 1.74
  if (Math.abs(x) >= sideLimit || position.y <= below || position.y >= above) return

  const from = offset(previous)
  if (Math.abs(from) >= sideLimit - 1e-8) {
    position.x += (Math.sign(from) * sideLimit - x) / cos
  } else {
    position.y = previous.y < deck(previous) ? below : above
  }
}

export function nearPlane(position) {
  const gap = Math.max(Math.abs(offset(position)) - outer, deck(position) - 2.64 - position.y)
  const { x, y, z } = position
  const distance = Math.max(edgeZ(x) - z, z - inlandZ(x), y - walkY(x) - 3)
  return lerp(0.085, lerp(0.18, 0.64, smoothstep(gap, 1, 4)), smoothstep(distance, 0.6, 5))
}

export const camera = {
  position: new Vector3(start, walkY(start) + eyeHeight, walkZ(start)),
  up: new Vector3(0, 1, 0),
  frame(aspect) {
    const portrait = smoothstep(1.5 - aspect, 0, 1)
    const bearing = degToRad(lerp(75, 78.5, portrait))
    const pitch = degToRad(lerp(-4, -5.5, portrait))
    const direction = new Vector3(Math.sin(bearing), Math.tan(pitch), -Math.cos(bearing))
    return { target: direction.add(this.position), fov: lerp(57, 77, portrait) }
  },
}

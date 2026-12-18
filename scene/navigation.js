import { climb, fieldOfView, framing, views } from './ascent.js'
import { MathUtils, Vector3 } from 'three'
import { floorHeight } from './river/ground.js'
import { surfaceLevel, pointAt, station } from './river/course.js'
import { edgeZ, inlandZ, walkY, first, last, eyeHeight } from './parkway/profile.js'
import { bend, grade, origin, outer, skew, start, end } from './alignment.js'

const { clamp } = MathUtils
const cos = Math.cos(skew)
const sin = Math.sin(skew)
const sideLimit = outer + 0.9
const axis = new Vector3()
const offset = ({ x, z }) => (x - origin) * cos - z * sin - bend((x - origin) * sin + z * cos)
const deck = ({ x, z }) => grade((x - origin) * sin + z * cos)

export function flightFloor(x, z) {
  return Math.max(surfaceLevel(x, z) + 1, floorHeight(x, z) + eyeHeight)
}

// The three shafts at each end of Hennepin stand in the near bank.
// Slide along the faces, preserving a way through the two arches.
function posts(position) {
  const along = (position.x - origin) * sin + position.z * cos
  const z = along - (along < 74 ? start : end)
  if (Math.abs(z) > 3.5 || position.y > 9) return
  const x = offset(position)
  const u = Math.abs(x) > 10.865 ? x - Math.sign(x) * 21.73 : x
  const correction = 3.42 - Math.max(Math.abs(u), Math.abs(z))
  if (correction <= 0) return
  const side = Math.abs(u) > Math.abs(z)
  const dir = Math.sign((side ? u : z) || 1)
  position.x += (side ? cos : sin) * dir * correction
  position.z += (side ? -sin : cos) * dir * correction
  position.y = Math.max(position.y, flightFloor(position.x, position.z))
}

export function constrain(position, previous) {
  pointAt(station(position.x, position.z), axis)
  const dx = position.x - axis.x,
    dz = position.z - axis.z
  const distance = Math.hypot(dx, dz)
  // Above the city the path from a distant launch to the common flight
  // column can cross several meanders. Let the visitor take over there
  // without snapping back to the nearest bend.
  const radius = 460 + 2600 * MathUtils.smoothstep(position.y, 155, 1750)
  if (distance > radius) {
    position.x = axis.x + (radius * dx) / distance
    position.z = axis.z + (radius * dz) / distance
  }
  position.y = Math.max(position.y, flightFloor(position.x, position.z))
  if (position.z < -45 || position.z > 255) return

  posts(position)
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
  if (position.y > 36) {
    const clearance = position.y - 36
    return 0.64 + 0.1 * clearance * clearance / (clearance + 180)
  }
  if (position.z < -46 || position.z > 264) return 0.64
  const gap = Math.max(Math.abs(offset(position)) - outer, deck(position) - 2.64 - position.y)
  const near = MathUtils.lerp(0.18, 0.64, MathUtils.smoothstep(gap, 1, 4))
  const { x, y, z } = position
  const distance = Math.max(first - x, x - last, edgeZ(x) - z, z - inlandZ(x), y - walkY(x) - 3)
  return MathUtils.lerp(0.085, near, MathUtils.smoothstep(distance, 0.6, 5))
}

export const earthRadius = 6371008.8

export function farPlane(height) {
  const y = Math.max(0, height)
  return Math.max(18000, Math.sqrt(y * (2 * earthRadius + y)) + 1500)
}

export const camera = {
  climb, views,
  position: new Vector3(13.2, 1.85, 141),
  up: new Vector3(0, 1, 0),
  frame(aspect, eye = this.position) {
    const pan = clamp((1.68 - aspect) / (1.68 - 1.08), 0, 1)
    const tall = clamp((0.79 - aspect) / 0.27, 0, 1)
    const bearing = 0.094 - pan * 0.036
    const pitch = 0.052 - tall * 0.028
    if (eye.y > this.position.y) return framing(aspect, eye.y, [0, bearing, pitch, 29.2])
    const direction = new Vector3(Math.sin(bearing), Math.tan(pitch), -Math.cos(bearing))
    return { target: direction.add(this.position), fov: fieldOfView(aspect, 29.2) }
  },
}

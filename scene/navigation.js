import { MathUtils, Vector3 } from 'three'
import { climb, framing, views } from './ascent.js'
import { grade, origin, outer, skew } from './alignment.js'

const { clamp, degToRad, radToDeg } = MathUtils
const cos = Math.cos(skew)
const sin = Math.sin(skew)
const sideLimit = outer + 0.9
const islandLimit = x => clamp(6 + (origin - sideLimit - x), 6, 53)
const offset = ({ x, z }) => (x - origin) * cos - z * sin
const deck = ({ x, z }) => grade((x - origin) * sin + z * cos)

export function constrain(position, previous) {
  position.x = clamp(position.x, -16, 88)
  position.z = clamp(position.z, islandLimit(position.x), 144)
  position.y = Math.max(position.y, 1)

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
  const gap = Math.max(Math.abs(offset(position)) - outer, deck(position) - 2.64 - position.y)
  return MathUtils.lerp(0.18, 0.64, MathUtils.smoothstep(gap, 1, 4))
}

export const earthRadius = 6371008.8

// Distance to the geometric horizon from the tangent plane at the sign.
// Leave room for the tops of distant buildings just beyond the horizon.
export function farPlane(height) {
  return Math.max(18000, Math.sqrt(height * (2 * earthRadius + height)) + 1500)
}

// Rejoin the starting column after optional free flight. Clear the full
// depth of the girder before crossing it, including from the far sidewalk.
function returnPath(eye) {
  const home=camera.position
  if(eye.x===home.x && eye.z===home.z)return []
  const level=offset(eye)<-sideLimit?eye.y
    : eye.y>deck(eye)?Math.max(eye.y,15.25):Math.min(eye.y,7.85)
  return [eye.clone().setY(level),home.clone().setY(level)]
}

export const camera = {
  climb, views, returnPath,
  position: new Vector3(13.2, 1.85, 141),
  up: new Vector3(0, 1, 0),
  frame(aspect, eye = this.position) {
    const pan = clamp((1.68 - aspect) / (1.68 - 1.08), 0, 1)
    const tall = clamp((0.79 - aspect) / 0.27, 0, 1)
    const bearing = 0.094 - pan * 0.036
    const pitch = 0.052 - tall * 0.028
    if (eye.y > this.position.y) return framing(aspect, eye.y, [0, bearing, pitch, 29.2])
    const slope = Math.tan(degToRad(29.2 * 0.5)) * Math.max(1, 1.08 / aspect)
    const direction = new Vector3(Math.sin(bearing), Math.tan(pitch), -Math.cos(bearing))
    return { target: direction.add(this.position), fov: radToDeg(2 * Math.atan(slope)) }
  },
}

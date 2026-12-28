import { crossingHeight, closeDeck } from './geography/floors.js'
import { climb, fieldOfView } from './ascent.js'
import { cityEdge, earthRadius, launch, range, travelGlobe } from './globe.js'
import { MathUtils, Vector3 } from 'three'
import { floorHeight } from './geography/ground.js'
import { surfaceLevel } from './river/course.js'
import data from './river/terrain.json' with { type: 'json' }
import { edgeZ, inlandZ, walkY, first, last, eyeHeight } from './geography/parkway.js'
import { clearChannel, sidewalkHeight, structureGap } from './geography/hennepin.js'

const { clamp } = MathUtils
export function flightFloor(x, z) {
  const edges = data.envelope
  const first = edges[0][0]
  const last = edges.at(-1)[0]
  if (x < first || x > last || Math.abs(z) > 4800)
    return Math.max(eyeHeight, floorHeight(x, z) + eyeHeight)
  const segment = Math.min(edges.length - 2, Math.floor((edges.length - 1) * (x - first) / (last - first)))
  const [a, low, high] = edges[segment], [b, l, h] = edges[segment + 1]
  const t = (x - a) / (b - a)
  const gap = Math.max(MathUtils.lerp(low, l, t) - z, z - MathUtils.lerp(high, h, t))
  const water = MathUtils.lerp(surfaceLevel(x, z) + 1, eyeHeight, MathUtils.smoothstep(gap, 0, 200))
  return Math.max(water, floorHeight(x, z) + eyeHeight)
}

function support(point, above, floors) {
  const { x, y, z } = point
  const bridge = crossingHeight(x, z, y)
  const outdoor = flightFloor(x, z) - eyeHeight
  const height = floors.support(x, z, above - eyeHeight, outdoor)
  return Math.max(sidewalkHeight(point, bridge), height) + eyeHeight
}

function follow(position, previous, floors) {
  const dx = position.x - previous.x, dz = position.z - previous.z
  const length = Math.hypot(dx, dz)
  if (length > .24 && length <= 2) {
    const steps = Math.ceil(length / .24)
    const dy = (position.y - previous.y) / steps
    const start = previous.clone()
    for (let i = 1; i <= steps; i++) {
      position.set(previous.x + dx * i / steps, start.y + dy, previous.z + dz * i / steps)
      follow(position, start, floors)
      start.copy(position)
    }
    return
  }
  const h = support(position, Math.max(previous.y, position.y), floors)
  if (length && Math.abs(position.y - previous.y) < .01 && Math.abs(h - previous.y) <= .36 &&
      Math.abs(previous.y - support(previous, previous.y, floors)) < .02) position.y = h
  else position.y = Math.max(position.y, h)
}

export function constrain(position, previous, floors) {
  if (range(position) > cityEdge) {
    position.y = Math.max(position.y, eyeHeight)
    return
  }
  if (floors && (floors.near(position.x, position.z) || floors.near(previous.x, previous.z))) {
    follow(position, previous, floors)
  } else {
    const bridge = crossingHeight(position.x, position.z, position.y)
    position.y = Math.max(position.y, flightFloor(position.x, position.z), bridge + eyeHeight)
  }
  clearChannel(position, previous, flightFloor)
}

export function nearPlane(position) {
  if (position.y > 36) {
    const clearance = position.y - 36
    return 0.64 + 0.1 * clearance * clearance / (clearance + 180)
  }
  const clearance = position.y - floorHeight(position.x, position.z)
  const clip = MathUtils.lerp(.045, .64, MathUtils.smoothstep(clearance, .14, 1.1))
  return Math.min(clip, structureNear(position))
}

function structureNear(position) {
  const gapToDeck = position.y - closeDeck(position.x, position.z, position.y)
  if (gapToDeck < 5) return MathUtils.lerp(.185,.64,MathUtils.smoothstep(gapToDeck,2.2,5))
  if (position.z < -46 || position.z > 264) return 0.64
  const gap = structureGap(position)
  const near = MathUtils.lerp(0.18, 0.64, MathUtils.smoothstep(gap, 1, 4))
  const { x, y, z } = position
  const distance = Math.max(first - x, x - last, edgeZ(x) - z, z - inlandZ(x), y - walkY(x) - 3)
  return MathUtils.lerp(0.085, near, MathUtils.smoothstep(distance, 0.6, 5))
}

export { earthRadius }

export function farPlane(height) {
  const y = Math.max(0, height)
  return Math.max(18000, Math.sqrt(y * (2 * earthRadius + y)) + 1500)
}

export const camera = {
  climb, travelGlobe,
  position: launch,
  up: new Vector3(0, 1, 0),
  frame(aspect) {
    const pan = clamp((1.68 - aspect) / (1.68 - 1.08), 0, 1)
    const tall = clamp((0.79 - aspect) / 0.27, 0, 1)
    const bearing = 0.094 - pan * 0.036
    const pitch = 0.052 - tall * 0.028
    const direction = new Vector3(Math.sin(bearing), Math.tan(pitch), -Math.cos(bearing))
    return { target: direction.add(this.position), fov: fieldOfView(aspect) }
  },
}

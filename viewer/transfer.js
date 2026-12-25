import { MathUtils, Vector3 } from 'three'
import { flightFloor } from '../scene/navigation.js'
import { lights } from '../scene/parkway/lighting.js'
import { column, solid } from './airspace.js'
import { arc, exit } from './pilot.js'
import { cityEdge, range } from '../scene/globe.js'
import { crossEarth } from './geodesic.js'

const { smoothstep } = MathUtils

function clear(p) {
  if (p.y < flightFloor(p.x, p.z) - 0.001 || solid(column(p.x, p.z), p.y, 0.41)) return false
  for (const { x, y, z, height } of lights) {
    if (p.y < y + height + 0.45 && (x - p.x) ** 2 + (z - p.z) ** 2 < 0.55 ** 2) return false
  }
  return true
}

// The short flight from the sign passes under the west end of the deck
// and just above the park fence. Try the low arches first, in either
// direction, before planning an exit from the shadow of a crossing.
function lowPass(a, b) {
  const distance = a.distanceTo(b)
  if (distance > 142) return
  const duration = 0.86 + distance / 17
  const p = new Vector3()
  const steps = Math.max(8, Math.ceil(distance / 0.24))
  for (const lift of [Math.min(1.5, distance / 18), 0, 3.4, 7]) {
    function place(pos, u) {
      if (u === 0) return pos.copy(a)
      if (u === 1) return pos.copy(b)
      pos.lerpVectors(a, b, u)
      pos.y += Math.sin(Math.PI * u) * lift
    }
    let free = true
    for (let i = 1; i < steps && free; ++i) {
      place(p, i / steps)
      free = clear(p)
    }
    if (free) return { duration, at: (pos, t) => place(pos, smoothstep(t, 0, duration)) }
  }
}

// Use the same escape test at both ends. A final straight descent onto
// the path would pass through Hennepin or Third Avenue in two places.
export function departure(start, toward, runout) {
  if (range(start) > cityEdge) return {
    duration: 0, out: start,
    at(p) { p.copy(start) },
  }
  const { lower, out } = exit(start, toward, runout)
  const dip = lower === start ? 0 : Math.max(0.56, (start.y - lower.y) / 7)
  const duration = dip + (lower === out ? 0 : Math.max(0.86, lower.distanceTo(out) / 11))
  return {
    duration, out,
    at(p, t) {
      if (t <= 0) p.copy(start)
      else if (t < dip) p.lerpVectors(start, lower, smoothstep(t, 0, dip))
      else if (t < duration) p.lerpVectors(lower, out, smoothstep(t, dip, duration))
      else p.copy(out)
      p.y = Math.max(p.y, flightFloor(p.x, p.z))
    },
  }
}

export function transfer(from, to, speed = 92, camera, target) {
  const a = from.clone(), b = to.clone()
  const distant = range(a) > cityEdge || range(b) > cityEdge
  const low = !distant && lowPass(a, b)
  if (low) return low
  const leave = departure(a, b)
  const land = departure(b, a)
  const pass = distant
    ? crossEarth(camera, leave.out, land.out, target)
    : arc(leave.out, land.out, speed)
  const duration = leave.duration + pass.duration + land.duration
  const view = { yaw: 0, pitch: 0 }
  return {
    duration, distant,
    at(p, t) {
      if (t < leave.duration) leave.at(p, t)
      else if (t > duration - land.duration) land.at(p, duration - t)
      else pass.adjust(p, t - leave.duration, view)
      if (t <= 0) p.copy(a)
      if (t >= duration) p.copy(b)
    },
  }
}

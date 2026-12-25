import { MathUtils } from 'three'
import { start, junction, walkY, walkZ, bankZ, overlooks, inlandZ, eyeHeight } from './profile.js'

const { clamp, lerp } = MathUtils

// Use metres along the pavement as the travel coordinate. Keep distance
// independent of frame time, travel direction, grade and the lens pitch.
const steps = Math.ceil((junction - start) * 4)
const xs = new Float64Array(steps + 1)
const lengths = new Float64Array(steps + 1)
xs[0] = start
for (let i = 1; i <= steps; i++) {
  const a = xs[i - 1], b = xs[i] = lerp(start, junction, i / steps)
  lengths[i] = lengths[i - 1] + Math.hypot(b - a, walkZ(b) - walkZ(a), walkY(b) - walkY(a))
}

const length = lengths[steps]
function abscissa(distance) {
  if (distance <= 0) return start
  if (distance >= length) return junction
  let lo = 0, hi = steps
  while (lo + 1 < hi) {
    const i = (lo + hi) >> 1
    if (lengths[i] < distance) lo = i
    else hi = i
  }
  return lerp(xs[lo], xs[hi], (distance - lengths[lo]) / (lengths[hi] - lengths[lo]))
}

// Return from flight to the closest point on the footway in plan.
function nearest({ x, z }) {
  let best = Infinity, distance = 0
  let za = walkZ(start)
  for (let i = 1; i <= steps; i++) {
    const a = xs[i - 1], b = xs[i], zb = walkZ(b)
    const dx = b - a, dz = zb - za
    const t = clamp(((x - a) * dx + (z - za) * dz) / (dx * dx + dz * dz), 0, 1)
    const d2 = (x - a - t * dx) ** 2 + (z - za - t * dz) ** 2
    if (d2 < best) {
      distance = lerp(lengths[i - 1], lengths[i], t)
      best = d2
    }
    za = zb
  }
  return distance
}

function place(position, distance, offset) {
  const x = abscissa(distance), z = walkZ(x)
  // Start moving back inside the line of the bank a few steps before
  // the short returns. A literal clamp to the ironwork here would lurch.
  let outer = bankZ(x)
  for (const [a, b, d] of overlooks) {
    outer -= d * MathUtils.smoothstep(Math.min(x - a, b - x), 0.48, 5.6)
  }
  const side = clamp(offset, outer + 0.47 - z, inlandZ(x) - 0.49 - z)
  position.set(x, walkY(x) + eyeHeight, z + side)
  return side
}

// Average over a few strides so the sightline takes wider turns than
// the feet. In particular, avoid steering at individual rail returns.
function bearing(distance) {
  const a = abscissa(distance - 8), b = abscissa(distance + 8)
  return Math.atan2(b - a, walkZ(a) - walkZ(b))
}

export const path = {
  length, nearest, place, bearing,
  from: 'Hennepin Avenue Bridge',
  to: 'Water Works trail junction',
}

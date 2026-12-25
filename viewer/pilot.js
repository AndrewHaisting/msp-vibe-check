import { column, top, solid } from './airspace.js'
import { Vector3, MathUtils } from 'three'
import { flightFloor } from '../scene/navigation.js'
import { climb } from '../scene/ascent.js'
import { length, pointAt, station, falls, lower as gate, ford, surfaceLevel } from '../scene/river/course.js'

const { clamp, smoothstep, lerp } = MathUtils
// Unwrap relative to the previous course heading. The shortest way
// around from the *starting* heading can flip midway through a turn.
export function turnFrom(start) {
  let heading = start
  return (next, mix) => {
    const delta = next - heading
    heading += Math.atan2(Math.sin(delta), Math.cos(delta))
    return lerp(start, heading, mix)
  }
}
const target = new Vector3(),
  previous = new Vector3()
export const upper = station(611, -154),
  lower = station(1300, -667),
  dam = station(9263, -126)
export function pilot(s, dir, p) {
  pointAt(s, p)
  // Climb for the lip, carry the eye over the drop, then settle.
  // Subtract the sharp water profile at the lip. Spread each descent over
  // the stilling basin so the return trip has room to climb above the gates.
  const glide = (d, h, drop, profile) =>
    h * smoothstep(d, -126, -9) * (1 - smoothstep(d, 11, 139)) + drop * (profile - smoothstep(d, 0, 121))
  p.y += 3.65
  // Straddle the upper pools in one descent. Cancel the pitch step
  // too, as the point we are aiming at passes over the flashboards.
  const overRolls = (d) => -3.9 * smoothstep(d, -314, -146)
  if (s > upper - 342 && s < upper + 165) p.y = 3.65 + overRolls(s - upper) + glide(s - upper, 3.9, 12.03, 0)
  if (Math.abs(s - lower) < 165) p.y += glide(s - lower, 10.8, 5.1, smoothstep(gate(p.x, p.z), -2, 15))
  if (Math.abs(s - dam) < 165) p.y += glide(s - dam, 4.8, 8.5, smoothstep(ford(p.x, p.z), 0, 13))
  const ahead = s + dir * 110
  pointAt(ahead, target)
  if (ahead > upper - 341 && ahead < upper + 100)
    target.y = overRolls(ahead - upper) - 12.03 * smoothstep(falls(target.x, target.z), -2, 36)
  pointAt(s - dir * 46, previous)
  const yaw = Math.atan2(target.x - previous.x, previous.z - target.z)
  const pitch = 0.016 + Math.atan2(target.y + 3 - p.y, 115) * 0.82
  return { yaw, pitch }
}

// Over clear water the camera can start moving right away. Farther
// afield, first cross the rim of the valley and descend to the route.
// Sample the straight crossing once and keep the same floor as free
// flight on every frame, even at the steep edge of a lock chamber.
export function approach(origin, anchor, speed) {
  const offset = origin.clone().sub(anchor)
  const span = Math.hypot(offset.x, offset.z)
  let peak = -Infinity,
    blocked = false,
    bank = false
  const n = Math.ceil(span / 2)
  for (let i = 0; i < n; i++) {
    const t = i / n
    const x = lerp(origin.x, anchor.x, t),
      z = lerp(origin.z, anchor.z, t)
    const h = flightFloor(x, z)
    peak = Math.max(peak, h)
    if (h > lerp(origin.y, anchor.y, t) + 0.02) blocked = true
    if (h > surfaceLevel(x, z) + 1.15) bank = true
  }
  const high = Math.min(100, Math.max(origin.y, anchor.y, peak + (bank ? 16 : 2.5)))
  const crossing = span > 82 || blocked || offset.y > 30 || offset.y < -6
  const duration = crossing
    ? Math.max(2.2, (2.1 * span) / Math.max(88, speed), (high - origin.y) / 7, (high - anchor.y) / 9)
    : 0
  const inward = turnFrom(Math.atan2(-offset.x, offset.z))
  return {
    duration,
    adjust(p, time, mix, view) {
      if (time < duration) {
        const u = time / duration
        const slide = smoothstep(u, 0.14, 0.86)
        p.lerpVectors(origin, anchor, slide)
        p.y = lerp(origin.y, high, smoothstep(u, 0, 0.28)) - (high - anchor.y) * smoothstep(u, 0.65, 1)
        if (view && span > 95) {
          const down = Math.atan2(anchor.y - p.y, 83 + span * (1 - slide))
          view.pitch = lerp(down, view.pitch, smoothstep(u, 0.73, 1))
          view.yaw = inward(view.yaw, smoothstep(u, 0.42, 1))
        }
      } else if (!duration) p.addScaledVector(offset, 1 - mix)
      p.y = Math.max(p.y, flightFloor(p.x, p.z))
    },
  }
}

// Leave the shadow of the deck before climbing. Cast shorter paths
// first, starting toward the water and trying the two sides in turn.
export function exit(origin, anchor, runout = 2.5) {
  const direct = escapeAt(origin, anchor, runout)
  if (direct) return { out: direct, lower: origin }
  // Under an arch, seek more headroom before moving sideways.
  const id = column(origin.x, origin.z)
  const low = flightFloor(origin.x, origin.z) + 0.061
  for (const delta of [2, 6, 15, 30]) {
    if (origin.y - low < 0.17) break
    const lower = origin.clone()
    lower.y = Math.max(low, origin.y - delta)
    if (solid(id, lower.y, 0.32)) continue
    const out = escapeAt(lower, anchor, runout)
    if (out) return { out, lower }
    if (lower.y === low) break
  }
  return runout > 2.5 ? exit(origin, anchor) : { out: origin, lower: origin }
}
function escapeAt(origin, anchor, runout) {
  const { x, y, z } = origin
  const initial = column(x, z)
  if (top(initial) < y - 0.68) return origin
  const heading = Math.atan2(anchor.z - z, anchor.x - x)
  let best = Infinity,
    result = null
  const n = 32
  for (let i = 0; i < n; i++) {
    const theta = heading + (Math.ceil(i * 0.5) * (i % 2 ? 1 : -1) * Math.PI * 2) / n
    const dx = Math.cos(theta),
      dz = Math.sin(theta)
    let clear = 0,
      inside = 0,
      found = !solid(initial, y, 0.42)
    let height = y
    for (let d = 0.328; d < Math.min(81, best); d += 0.328) {
      const px = x + dx * d,
        pz = z + dz * d
      const h = flightFloor(px, pz)
      if (h > height + 0.62) break
      height = Math.max(height, h)
      const id = column(px, pz)
      if (solid(id, height, 0.42)) {
        if (found || d > 4.6) break
        inside = d
      } else found = true
      clear = top(id) < height - 0.8 ? clear + 0.328 : 0
      if (clear >= runout) {
        const cost = d * (1 + 0.014 * i) + inside * 6
        if (cost < best) {
          best = cost
          result = new Vector3(px, height, pz)
        }
        break
      }
    }
  }
  return result
}

// Locate a stretch of open water near the foot of the crossing. Prefer
// the approach side of the bridge so it is in view after the descent.
function openStation(s, dir) {
  const check = new Vector3()
  const open = (d) => {
    pilot(d, dir, check)
    return top(column(check.x, check.z)) < check.y - 0.94
  }
  for (let i = 0; i <= 105; i++) {
    const d = s + dir * Math.ceil(0.5 * i) * (i % 2 ? -2 : 2)
    if (d < 0 || d > length) continue
    if (open(d) && open(d - 2) && open(d + 2)) return d
  }
  return s
}

// Check the launch curve before accelerating. An ordinary turn in
// midstream stays on the path and needs no new planning.
function clear(origin, anchor, s, dir, speed, join) {
  if (origin.distanceToSquared(anchor) < 0.2) return true
  const p = new Vector3()
  const duration = join.duration || 1.55
  // A long cross-valley path can cross the corner of a building
  // between two animation frames. Sample it by length.
  const steps = join.duration ? Math.max(160, Math.ceil(origin.distanceTo(anchor) * 4)) : 160
  const dt = duration / steps
  let d = s
  for (let i = 1; i <= steps; i++) {
    const time = dt * i
    if (!join.duration) d += dir * dt * rateAt(d, speed) * smoothstep(time - dt * 0.5, 0, 1.55)
    if (join.duration) p.copy(anchor)
    else pilot(d, dir, p)
    // Keep this preview from advancing the real camera pan.
    join.adjust(p, time, smoothstep(time, 0, 1.55))
    if (solid(column(p.x, p.z), p.y)) return false
  }
  return true
}
// Overlap the climb and descent with horizontal motion as much
// as the steel will allow. Invert smoothstep at each point of the
// chord to find the earliest clear departure and descent.
const easeTime = (t) => 0.5 + Math.sin(Math.asin(clamp(2 * t - 1, -1, 1)) / 3)

// A cross-town trip or a descent from space needs the same speed curve
// as Fly up. Only translate once both banks and the towers between them
// are below the eye. At very high altitudes this is mostly a descent.
function overflight(out, anchor, distance, clearance) {
  const high = Math.max(out.y, anchor.y, clearance + 12, 0.62 * distance)
  const summit = climb.seconds(high)
  const rise = summit - climb.seconds(out.y)
  const fall = summit - climb.seconds(anchor.y)
  const margin = summit - climb.seconds(clearance)
  const up = rise * 0.84
  const down = fall * 0.86
  const across = distance / Math.max(26, high * 0.32)
  const start = rise > margin ? easeTime(1 - margin / rise) * up : 0
  const finish = fall > margin ? easeTime(margin / fall) * down : down
  const descend = Math.max(up, start + across - finish)
  const duration = descend + down
  const facing = turnFrom(Math.atan2(anchor.x - out.x, out.z - anchor.z))
  return {
    duration,
    adjust(p, t, view) {
      if (t < 0) return
      if (t >= duration) return void p.copy(anchor)
      const u = smoothstep(t, start, descend + finish)
      p.lerpVectors(out, anchor, u)
      const elapsed = t < up ? rise * (1 - smoothstep(t, 0, up)) : fall * smoothstep(t, descend, duration)
      p.y = climb.height(summit - elapsed)
      const into = smoothstep(t, descend + 0.3 * down, duration)
      const angle = Math.atan2(anchor.y - p.y, 76 + distance * (1 - u))
      view.pitch = lerp(angle, view.pitch, into)
      if (distance > 29) view.yaw = facing(view.yaw, into)
    },
  }
}

export function arc(out, anchor, speed) {
  const dx = anchor.x - out.x,
    dz = anchor.z - out.z
  const distance = Math.hypot(dx, dz)
  // Long chords can leave the narrow clearance atlas. Clear even the
  // top of the downtown skyline before crossing its edge.
  if (distance > 600) return overflight(out, anchor, distance, 320)
  let peak = Math.max(out.y, anchor.y)
  let clearance = 0
  const n = Math.max(1, Math.ceil(distance / 0.35))
  const required = new Float32Array(n + 1)
  for (let i = 0; i <= n; i++) {
    const x = out.x + (dx * i) / n,
      z = out.z + (dz * i) / n
    required[i] = Math.max(flightFloor(x, z) + 0.5, top(column(x, z)) + 1.12)
    peak = Math.max(peak, required[i])
    clearance = Math.max(clearance, required[i])
  }
  if (peak > 94) return overflight(out, anchor, distance, clearance + 3)
  peak = Math.min(100, peak + 5.6)
  const climb = peak - out.y,
    drop = peak - anchor.y
  const speedLimit = clamp(speed * 0.61, 26, 64)
  const riseTime = Math.max(0.62, climb / 15)
  const across = Math.max(0.88, (1.77 * distance) / speedLimit)
  const fallTime = Math.max(0.91, drop / 13)
  let depart = 0.085 * riseTime,
    descent = 0.39 * across
  for (let i = 0; i <= n; i++) {
    const h = required[i]
    if (h > out.y && climb > 0)
      depart = Math.max(depart, easeTime((h - out.y) / climb) * riseTime - easeTime((i - 1) / n) * across)
    if (h > anchor.y && drop > 0)
      descent = Math.max(descent, easeTime((i + 1) / n) * across - easeTime((peak - h) / drop) * fallTime)
  }
  descent = Math.max(riseTime, depart + descent, depart + across - 0.77 * fallTime)
  const duration = descent + fallTime
  const facing = turnFrom(Math.atan2(dx, -dz))
  return {
    duration,
    adjust(p, t, view) {
      if (t >= 0) {
        p.lerpVectors(out, anchor, smoothstep(t, depart, depart + across))
        p.y = out.y + climb * smoothstep(t, 0, riseTime) - drop * smoothstep(t, descent, duration)
      }
      const into = smoothstep(t, depart + 0.21 * across, duration)
      if (distance > 29) {
        view.pitch = lerp(
          Math.atan2(anchor.y - p.y, 54 + Math.hypot(anchor.x - p.x, anchor.z - p.z)),
          view.pitch,
          into,
        )
        view.yaw = facing(view.yaw, into)
      }
    },
  }
}

export function passage(origin, s, dir, speed, anchor) {
  pilot(s, dir, anchor)
  if (origin.y <= 94 && origin.distanceToSquared(anchor) < 600 ** 2) {
    const standard = approach(origin, anchor, speed)
    if (clear(origin, anchor, s, dir, speed, standard)) return { s, ...standard }
  }
  const { out, lower } = exit(origin, anchor)
  const leave = out.distanceTo(origin)
  s = openStation(s, dir)
  pilot(s, dir, anchor)
  const crossing = arc(out, anchor, speed)
  const dip = lower === origin ? 0 : Math.max(0.56, (origin.y - lower.y) / 7)
  const delay = leave > 0.1 ? dip + Math.max(0.87, leave / 15) : 0
  const duration = delay + crossing.duration
  return {
    s,
    duration,
    adjust(p, time, mix, view) {
      if (time >= duration) return
      if (time < dip) p.lerpVectors(origin, lower, smoothstep(time, 0, dip))
      else if (time < delay) p.lerpVectors(lower, out, smoothstep(time, dip, delay))
      crossing.adjust(p, time - delay, view)
      p.y = Math.max(p.y, flightFloor(p.x, p.z))
    },
  }
}
export function rateAt(s, speed) {
  const nearFalls = Math.min(Math.abs(s - upper), Math.abs(s - lower), Math.abs(s - dam))
  return speed * lerp(0.45, 1, smoothstep(nearFalls, 0, 190))
}

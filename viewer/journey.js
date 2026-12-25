import { MathUtils } from 'three'
import { departure, transfer } from './transfer.js'
import { pointAt, station } from '../scene/river/course.js'
import { basis, cityEdge, range, setBasis } from '../scene/globe.js'

const { smoothstep } = MathUtils

// Integrate a trapezoidal velocity profile on the 004 flight clock.
function leg(length, visit) {
  const ramp = Math.min(0.85, length)
  const duration = length + ramp
  const lead = (t) => (t * t) / (2 * ramp)
  function advance(t) {
    if (t >= duration) visit(length, true)
    else if (t < ramp) visit(lead(t))
    else if (duration - t < ramp) visit(length - lead(duration - t))
    else visit(t - ramp / 2)
  }
  return { duration, advance }
}

// The negative part of the clock runs from the launch point to a clear
// column. Above the roofs, ease into the common view over Nicollet Island.
// Keep this parameterization for the descent, even after a pause mid-arch.
function track(start, { position: home, climb }) {
  // Give the deck room to stay in the picture as the camera rises.
  const leave = departure(start, home, 12)
  const { out } = leave
  const distance = Math.hypot(out.x - home.x, out.z - home.z)
  const bottom = -leave.duration
  const zero = climb.seconds(out.y)
  const time = y => climb.seconds(y) - zero
  const clear = Math.max(out.y + 40, distance > 210 ? 310 : 75, distance * .056)
  const merge = time(clear)
  const aligned = time(Math.max(clear * 2.35, distance * 2))
  // Keep the water in frame along the bends. A straight chord between
  // Ford and the island loses the river above the first few hundred metres.
  const far = distance > 650
  const from = far && station(out.x, out.z)
  const to = far && station(home.x, home.z)
  const a = far && pointAt(from).sub(out)
  const b = far && pointAt(to).sub(home)
  function place(p, s, height) {
    if (s <= bottom) p.copy(start)
    else if (s < 0) leave.at(p, s - bottom)
    else {
      const u = smoothstep(s, merge, aligned)
      if (u === 1) p.copy(home)
      else if (far && u > 0) {
        pointAt(MathUtils.lerp(from, to, u), p)
        p.addScaledVector(a, u - 1).addScaledVector(b, -u)
      } else p.lerpVectors(out, home, u)
      p.y = height ?? climb.height(s + zero)
    }
  }
  return { bottom, time, place, merge, aligned, distance, start }
}

// Outside the valley, lift off over the visitor's own location. The
// direction carried around the globe is part of the saved launch.
function vertical(camera, start, { climb }) {
  const frame = basis(camera)
  const zero = climb.seconds(start.y)
  const time = y => climb.seconds(y) - zero
  function place(p, t, height) {
    p.copy(start)
    p.y = height ?? (t === 0 ? start.y : climb.height(zero + t))
    if (p === camera.position) setBasis(camera, frame)
  }
  return { start, frame, bottom: 0, time, place, remote: true }
}

export function journey(camera, { camera: opening }) {
  const p = camera.position
  const river = opening.position.y
  let path, at, elapsed = 0, paused = false
  const legs = []

  function cancel() {
    legs.length = 0
    elapsed = 0
    paused = false
  }
  function launch(start = opening.position) {
    cancel()
    path = range(start) > cityEdge ? vertical(camera, start.clone(), opening) : track(start.clone(), opening)
    at = path.bottom
  }
  launch()

  function go(to) {
    cancel()
    const arrive = to === river
    const heightTime = y => path.remote ? path.time(y) : Math.max(0, path.time(y))
    const end = arrive ? path.bottom : heightTime(to)
    // After free flight the visitor may no longer be on the curve.
    // Rejoin at this altitude, or go straight home on a low approach.
    const foot = p.clone()
    path.place(foot, at)
    if (p.distanceToSquared(foot) > 1e-12) {
      at = arrive && (p.y < 100 || range(p) > cityEdge || path.remote) ? path.bottom : heightTime(p.y)
      path.place(foot, at)
      if (p.distanceToSquared(foot) > 1e-12) {
        const join = transfer(p, foot, p.distanceTo(foot) < 200 ? 39 : 92, camera, path.frame)
        legs.push({ duration: join.duration, advance: t => join.at(p, t) })
      }
    }
    if (at === end) return
    const from = at
    const speed = end > from ? 0.78 : -1
    const duration = (end - from) / speed
    legs.push(leg(duration, (t, done) => {
      at = done ? end : from + t * speed
      path.place(p, at, done && !arrive ? to : undefined)
    }))
  }

  function advance(dt) {
    if (!legs.length || paused) return false
    elapsed += dt
    while (legs.length) {
      const next = legs[0]
      next.advance(elapsed)
      if (elapsed < next.duration) break
      elapsed -= legs.shift().duration
    }
    return true
  }
  return {
    launch, go, advance, cancel, river,
    height: () => p.y,
    get path() { return path },
    get time() { return at },
    get active() { return !!legs.length && !paused },
    get paused() { return paused },
    pause() { paused = !!legs.length },
    resume() { paused = false },
  }
}

// At most six digits for the interactive readout. Keep the exact 1.85 m
// landing distinguishable even at a crawl under the bridge.
const format = new Intl.NumberFormat('en-US')
export function elevation(metres) {
  if (metres < 10) return metres.toFixed(2) + ' m'
  if (metres < 999.5) return Math.round(metres) + ' m'
  const km = metres / 1000
  if (km < 100) return format.format(Math.round(km * 10) / 10) + ' km'
  if (km >= 1e6) return format.format(Math.round(km / 10000) / 100) + 'M km'
  return format.format(Math.round(km)) + ' km'
}

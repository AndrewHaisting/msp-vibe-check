// Integrate a trapezoidal velocity profile. The clock measures distance
// along climb.seconds, so easing is independent of the display refresh rate.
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

export function journey(camera, { camera: opening, metersPerUnit: scale }) {
  const { climb, position: home } = opening
  const p = camera.position
  const height = () => p.dot(camera.up) * scale
  const river = home.dot(camera.up) * scale
  let legs = [],
    elapsed = 0,
    paused = false
  function go(to) {
    cancel()
    // If a visitor explored sideways, approach the flight column at a
    // safe level first. The normal trip has only the vertical leg.
    let from = p.clone()
    for (const next of opening.returnPath?.(p) ?? []) {
      const start = from
      const length = (start.distanceTo(next) * scale) / 24
      if (length > 0)
        legs.push(
          leg(length, (t, done) => (done ? p.copy(next) : p.lerpVectors(start, next, t / length))),
        )
      from = next
    }
    const h = from.dot(camera.up) * scale
    if (h === to) return
    const start = climb.seconds(h)
    const speed = to > h ? 0.78 : -1
    const duration = (climb.seconds(to) - start) / speed
    const reference = from.clone().addScaledVector(camera.up, -h / scale)
    legs.push(
      leg(duration, (t, done) => {
        if (done && to === river) p.copy(home)
        else
          p.copy(reference).addScaledVector(
            camera.up,
            (done ? to : climb.height(start + t * speed)) / scale,
          )
      }),
    )
  }
  function cancel() {
    legs.length = 0
    elapsed = 0
    paused = false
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
    go,
    advance,
    cancel,
    height,
    river,
    get active() {
      return !!legs.length && !paused
    },
    get paused() {
      return paused
    },
    pause() {
      paused = !!legs.length
    },
    resume() {
      paused = false
    },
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

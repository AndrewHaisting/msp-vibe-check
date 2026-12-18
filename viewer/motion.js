import { MathUtils } from 'three'
import { createFlight, axes } from './flight.js'

// Follow a path in either direction. Latch the heading for each move so
// turning to watch the river never reverses a held key or stick.
export function createMotion(camera, world, aim, feedback) {
  const flight = createFlight(camera, world.constrain, world.metersPerUnit, world.camera, aim)
  const path = world.path
  let walking = false
  let distance = 0, side = 0, facing = 0
  let limit = ''
  const direction = () => Math.cos(aim.yaw - path.bearing(distance)) >= 0 ? 1 : -1

  function report(place = '') {
    if (limit === place) return
    limit = place
    feedback(walking, limit)
  }

  function setWalk(on, station, offset = 0) {
    if (!path || walking === on) return
    walking = on
    if (on) {
      distance = station ?? path.nearest(camera.position)
      side = path.place(camera.position, distance, offset)
    }
    facing = 0
    limit = ''
    feedback(walking, limit)
  }

  function turnAround() {
    if (!walking) return
    const yaw = path.bearing(distance) + (direction() > 0 ? Math.PI : 0)
    aim.look(yaw, -0.073)
    facing = 0
    report()
  }

  function walk(forward, right, sign) {
    const before = path.bearing(distance)
    const dest = distance + sign * forward
    distance = MathUtils.clamp(dest, 0, path.length)
    side = path.place(camera.position, distance, side + sign * right)
    // Follow broad bends while looking ahead. Leave an independent
    // sidelong view alone, even during a continuous touch gesture.
    if (Math.abs(Math.cos(aim.yaw - before)) > 0.89) {
      aim.look(aim.yaw + path.bearing(distance) - before, aim.pitch)
    }
    report(dest < 0 ? path.from : dest > path.length ? path.to : '')
    return true
  }

  function move(keys, dt) {
    if (!walking) return flight.fly(keys, dt)
    const input = camera.userData.input
    const { forward, right, rise } = axes(keys, input)
    if (rise > 0 || keys.has('q') || input?.rise < 0) {
      setWalk(false)
      return flight.fly(keys, dt)
    }
    if (!forward && !right) {
      facing = 0
      return false
    }
    const speed = keys.has('z') ? 0.72 : keys.has('shift') || input?.sprint ? 5.8 : 1.85
    const step = speed * Math.min(dt, 0.08) / Math.max(1, Math.hypot(forward, right))
    facing ||= direction()
    return walk(forward * step, right * step, facing)
  }

  function slide(forward, right) {
    if (walking) walk(forward * 10, right * 3, direction())
    else flight.travel(forward * 24, right * 24)
  }
  return {
    move, slide, setWalk, turnAround,
    get walking() { return walking },
    get location() { return walking ? { distance, side } : null },
  }
}

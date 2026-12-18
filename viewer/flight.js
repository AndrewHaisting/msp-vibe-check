import { Vector3 } from 'three'

export function axes(keys, input) {
  const axis = (plus, minus) => Number(keys.has(plus)) - Number(keys.has(minus))
  const clamp = value => Math.max(-1, Math.min(1, value))
  const forward = clamp(axis('w', 's') + (input?.forward ?? 0))
  const right = clamp(axis('d', 'a') + (input?.right ?? 0))
  const rise = clamp(Number(keys.has(' ') || keys.has('e')) - Number(keys.has('shift') || keys.has('q')) + (input?.rise ?? 0))
  return { forward, right, rise }
}

export function createFlight(camera, constrain, metersPerUnit = 1) {
  const velocity = new Vector3()
  const previous = new Vector3()

  // Keys: W/S/A/D travel, Space or E rise, Shift or Q descend, Z for precision.
  // controls.js publishes analog stick, button and sprint state on camera.userData.input.
  const walk = 12, sprint = 30, precise = 2
  function fly(keys, dt) {
    const input = camera.userData.input
    const { forward, right, rise } = axes(keys, input)
    if (!forward && !right && !rise) return false
    const slow = keys.has('z')
    const speed = slow ? precise : keys.has('f') ? 110 : input?.sprint && forward > 0 ? sprint : walk
    const seconds = Math.min(dt, 0.08)
    const run = speed * seconds / Math.max(1, Math.hypot(forward, right))
    // Vertical speed is independent, so climbing never slows horizontal flight.
    travel(forward * run, right * run, rise * (slow ? precise : walk) * seconds)
    return true
  }

  // Both keyboard and two-finger travel use the live camera orientation.
  function travel(forward, right, up = 0) {
    velocity.set(right, 0, -forward).applyQuaternion(camera.quaternion)
    velocity.addScaledVector(camera.up, up)
    const steps = Math.ceil(velocity.length() / 0.96)
    velocity.divideScalar(metersPerUnit)
    const p = camera.position
    for (let i = 0; i < steps; i++) {
      previous.copy(p)
      p.addScaledVector(velocity, 1 / steps)
      constrain(p, previous)
    }
  }

  return { fly, travel }
}

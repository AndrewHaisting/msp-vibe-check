import { MathUtils, Vector3 } from 'three'
import { earthRadius } from '../scene/globe.js'

export function axes(keys, input) {
  const axis = (plus, minus) => Number(keys.has(plus)) - Number(keys.has(minus))
  const clamp = value => Math.max(-1, Math.min(1, value))
  const forward = clamp(axis('w', 's') + (input?.forward ?? 0))
  const right = clamp(axis('d', 'a') + (input?.right ?? 0))
  const rise = clamp(Number(keys.has(' ') || keys.has('e')) - Number(keys.has('shift') || keys.has('q')) + (input?.rise ?? 0))
  return { forward, right, rise }
}

export function createFlight(camera, constrain, metersPerUnit = 1, opening, aim) {
  const climb = opening?.climb
  const globe = opening?.travelGlobe
  const home = opening?.position
  let landed = false
  const velocity = new Vector3()
  const previous = new Vector3()
  const rightAxis = new Vector3()
  const flat = new Vector3()

  // Keys: W/S/A/D travel, Space or E rise, Shift or Q descend, Z for precision.
  // controls.js publishes analog stick, button and sprint state on camera.userData.input.
  const walk = 12, sprint = 30, precise = 2
  function fly(keys, dt) {
    const input = camera.userData.input
    const { forward, right, rise } = axes(keys, input)
    if (rise >= 0 || forward || right) landed = false
    if (!forward && !right && (!rise || landed)) return false
    const slow = keys.has('z')
    const speed = slow ? precise : keys.has('f') ? 110 : input?.sprint && forward > 0 ? sprint : walk
    const seconds = Math.min(dt, 0.08)
    const run = speed * seconds / Math.max(1, Math.hypot(forward, right))
    // Vertical speed is independent, so climbing never slows horizontal flight.
    let up = rise * (slow ? precise : walk) * seconds
    if (climb && rise) {
      const p = camera.position
      const h = p.dot(camera.up) * metersPerUnit
      const boost = globe && keys.has('f') && !slow ? 1 + 2 * MathUtils.smoothstep(h, 32, 250) : 1
      up = climb.height(climb.seconds(h) + up / walk * boost) - h
      // Catch the starting ripple on a single uninterrupted descent. A
      // second press can still dip below it when inspecting the water.
      const landing = home.dot(camera.up) * metersPerUnit
      if (!forward && !right && h > landing && h + up <= landing + 1e-9) {
        previous.copy(p).addScaledVector(camera.up, (landing - h) / metersPerUnit)
        if (previous.distanceToSquared(home) < 1e-14) {
          p.copy(home)
          landed = true
          return true
        }
      }
    }
    travel(forward * run, right * run, up, seconds)
    return true
  }

  // Both keyboard and two-finger travel use the live camera orientation.
  function travel(forward, right, up = 0, seconds = 1) {
    velocity.set(right, 0, -forward).applyQuaternion(camera.quaternion)
    const altitude = camera.position.dot(camera.up) * metersPerUnit
    if (globe && altitude > 36 && (forward || right)) {
      // Fly along the lens in the gorge. From above the city hold a
      // constant height even while looking straight down. One stick
      // length now crosses a similar fraction of the screen at any scale.
      rightAxis.set(1, 0, 0).applyQuaternion(camera.quaternion)
      const high = altitude - 36
      const gain = 1 + (.43 / walk) * (high / (high + 220)) * high
      const ground = gain * earthRadius / (earthRadius + altitude)
      flat.set(right * rightAxis.x + forward * rightAxis.z, 0, right * rightAxis.z - forward * rightAxis.x)
      flat.multiplyScalar(ground).clampLength(0, .74 * earthRadius * seconds)
      velocity.lerp(flat, MathUtils.smoothstep(altitude, 36, 168))
    }
    velocity.addScaledVector(camera.up, up)
    // Only the low, occupied part of the column needs collision substeps.
    // Never iterate once per metre when crossing the upper atmosphere.
    const clear = climb && altitude + Math.min(0, velocity.dot(camera.up)) > climb.clearAbove
    const distance = clear ? (globe ? 0 : Math.hypot(forward, right)) : velocity.length()
    const steps = Math.max(1, Math.ceil(distance / 0.96))
    velocity.divideScalar(metersPerUnit)
    const p = camera.position
    for (let i = 0; i < steps; i++) {
      previous.copy(p)
      if (globe) {
        const turn = globe(camera, velocity.x / steps, velocity.z / steps)
        p.y += velocity.y / steps
        if (turn && aim) aim.look(aim.yaw + turn, aim.pitch)
      } else p.addScaledVector(velocity, 1 / steps)
      constrain(p, previous)
    }
  }

  return { fly, travel }
}

// Local metres. X increases downriver and Z runs toward downtown.
const railSlope = Math.tan(0.207)

export function constrain(p, previousX) {
  // Follow the sign face near the island, then the riverbanks as the
  // channel narrows downstream (bank.js and plan.json in the river scene).
  const island = Math.max(2, Math.min(53, 5.5 - 0.33 * p.x))
  const downtown = Math.min(144, Math.max(84, 144 - 0.22 * (p.x - 88)))
  p.z = Math.max(island, Math.min(downtown, p.z))

  // reach.js places the rail bridge at (-245.5, 42) and Third Avenue's
  // nearest piers at (431, 0), (425, 59), (426, 112). Leave about two
  // metres beyond the faces of the widest piers on each crossing.
  const rail = -245.5 - railSlope * (p.z - 42)
  const third = p.z < 59 ? 431 - 6 * p.z / 59 : 425 + (p.z - 59) / 53
  p.x = Math.max(rail + 9, Math.min(third - 16, p.x))

  const bank = Math.min(6, (53 - p.z) * 0.3)
  p.y = Math.max(1, bank, Math.min(100, p.y))

  // Slide along the deck from either side. A flight step is at most 0.96 m.
  if (p.x >= 39 && p.x <= 84 && p.y > 8 && p.y < 13.8) {
    if (previousX < 39) p.x = 38.99
    else if (previousX > 84) p.x = 84.01
    else p.y = p.y < 11 ? 8 : 13.8
  }
}

// Keys: W/S/A/D travel, Space or E rise, Shift or Q descend, Z for precision.
// controls.js publishes analog stick, button and sprint state on camera.userData.input.
const walk = 12, sprint = 30, precise = 2
export function fly(camera, keys, dt, velocity) {
  const input = camera.userData.input
  const axis = (plus, minus) => Number(keys.has(plus)) - Number(keys.has(minus))
  const clamp = value => Math.max(-1, Math.min(1, value))
  const forward = clamp(axis('w', 's') + (input?.forward ?? 0))
  const right = clamp(axis('d', 'a') + (input?.right ?? 0))
  const rise = clamp(Number(keys.has(' ') || keys.has('e')) - Number(keys.has('shift') || keys.has('q')) + (input?.rise ?? 0))
  if (!forward && !right && !rise) return false
  const slow = keys.has('z')
  const speed = slow ? precise : input?.sprint && forward > 0 ? sprint : walk
  const seconds = Math.min(dt, 0.08)
  const run = speed * seconds / Math.max(1, Math.hypot(forward, right))
  // Vertical speed is independent, so climbing never slows horizontal flight.
  travel(camera, velocity, forward * run, right * run, rise * (slow ? precise : walk) * seconds)
  return true
}

// Both keyboard and two-finger travel use the live camera orientation.
// Subdivide long touch swipes so they cannot skip through the bridge deck.
export function travel(camera, velocity, forward, right, up = 0) {
  velocity.set(right, 0, -forward).applyQuaternion(camera.quaternion)
  velocity.y += up
  const steps = Math.ceil(velocity.length() / 0.96)
  const p = camera.position
  for (let i = 0; i < steps; i++) {
    const previousX = p.x
    p.addScaledVector(velocity, 1 / steps)
    constrain(p, previousX)
  }
}

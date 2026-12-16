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

export function fly(camera, keys, dt, velocity) {
  const forward = Number(keys.has('w')) - Number(keys.has('s'))
  const right = Number(keys.has('d')) - Number(keys.has('a'))
  const lift = keys.has(' ')
  const up = lift ? 0 : Number(keys.has('e')) - Number(keys.has('q'))
  if (!forward && !right && !up && !lift) return false
  const speed = keys.has('shift') ? 2 : 12
  const seconds = Math.min(dt, 0.08)
  const distance = speed * seconds / Math.max(1, Math.hypot(forward, right, up))
  // Space adds a vertical climb without slowing horizontal movement.
  travel(camera, velocity, forward * distance, right * distance, lift ? 12 * seconds : up * distance)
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

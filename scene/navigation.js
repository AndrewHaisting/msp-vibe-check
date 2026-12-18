import { Vector3 } from 'three'
import { center, deck, width } from './deck.js'

const left = center - width / 2 - 0.3
const right = center + width / 2 + 0.3
const below = deck - 4.4
const above = deck + 1.4

export function constrain(position, previous) {
  position.x = Math.max(-16, Math.min(88, position.x))
  position.z = Math.max(53, Math.min(144, position.z))
  position.y = Math.max(1, Math.min(100, position.y))

  if (position.x >= left && position.x <= right && position.y > below && position.y < above) {
    if (previous.x < left) position.x = left - 0.01
    else if (previous.x > right) position.x = right + 0.01
    else position.y = position.y < deck - 1.4 ? below : above
  }
}

export const camera = {
  position: new Vector3(4, 2.8, 139),
  up: new Vector3(0, 1, 0),
  frame(aspect) {
    const portrait = Math.max(0, 1 - aspect / 1.6)
    const bearing = 0.157 + portrait * 0.046
    const direction = new Vector3(Math.sin(bearing), Math.tan(0.057), -Math.cos(bearing))
    return { target: direction.add(this.position), fov: 24 * (1 + portrait * 3.45) }
  },
}

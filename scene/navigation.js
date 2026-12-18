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

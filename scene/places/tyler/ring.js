import data from './ring.json' with { type: 'json' }
import { heightField } from '../../library/heights.mjs'
import { core, streetHeight } from './ground.js'

const { bounds, at } = heightField(data)
export const ring = bounds

export function distanceFromCore(x, z) {
  return Math.max(core.left - x, x - core.right, core.top - z, z - core.bottom)
}

export function ringHeight(x, z) {
  const gap = distanceFromCore(x, z)
  if (gap <= 0) return streetHeight(x, z)
  if (gap >= 20) return at(x, z)
  const t = gap / 20
  const inner = streetHeight(x, z)
  return inner + (at(x, z) - inner) * t * t * (3 - 2 * t)
}

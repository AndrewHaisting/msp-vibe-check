import data from './ground.json' with { type: 'json' }
import { toBlock } from './frame.js'
import { heightField } from '../../library/heights.mjs'

const { bounds, at } = heightField(data)
const margin = 20
export const core = {
  left: bounds.left + margin, top: bounds.top + margin,
  right: bounds.right - margin, bottom: bounds.bottom - margin,
}
export const streetHeight = at

export function tylerFloor(worldX, worldZ) {
  const [x, z] = toBlock(worldX, worldZ)
  return x > core.left && x < core.right && z > core.top && z < core.bottom ? streetHeight(x, z) : -Infinity
}

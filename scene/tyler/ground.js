import data from './ground.json' with { type: 'json' }
import { toBlock, toRiver } from './frame.js'

const { left, top, step, columns, rows, datum, unit, deltas } = data
const right = left + step * (columns - 1), bottom = top + step * (rows - 1)
const margin = 20
const bed = .32
const heights = new Float32Array(deltas.length)
for (let row = 0; row < rows; row++) {
  let sum = 0
  for (let i = row * columns; i < (row + 1) * columns; i++) {
    sum += deltas[i]
    heights[i] = datum + sum * unit
  }
}

export const core = { left: left + margin, top: top + margin, right: right - margin, bottom: bottom - margin }

export function streetHeight(x, z) {
  const u = Math.min(columns - 1.001, Math.max(0, (x - left) / step))
  const v = Math.min(rows - 1.001, Math.max(0, (z - top) / step))
  const i = Math.floor(u), j = Math.floor(v)
  const a = u - i, b = v - j
  const k = j * columns + i
  return (heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) +
    (heights[k + columns] * (1 - a) + heights[k + columns + 1] * a) * b
}

function reach(x, z) {
  const inset = Math.min(x - left, right - x, z - top, bottom - z)
  const t = Math.min(1, Math.max(0, inset / margin))
  return t * t * (3 - 2 * t)
}

export function tylerFloor(worldX, worldZ) {
  const [x, z] = toBlock(worldX, worldZ)
  return x > core.left && x < core.right && z > core.top && z < core.bottom ? streetHeight(x, z) : -Infinity
}

const corners = [[left, top], [right, top], [right, bottom], [left, bottom]].map(([x, z]) => toRiver(x, z))
export const tylerGrade = {
  bounds: [
    Math.min(...corners.map(p => p[0])), Math.min(...corners.map(p => p[1])),
    Math.max(...corners.map(p => p[0])), Math.max(...corners.map(p => p[1])),
  ],
  spacing(worldX, worldZ) {
    const [x, z] = toBlock(worldX, worldZ)
    return reach(x, z) > 0 ? 9 : Infinity
  },
  height(worldX, worldZ, y) {
    const [x, z] = toBlock(worldX, worldZ)
    const weight = reach(x, z)
    return weight ? y + (streetHeight(x, z) - bed - y) * weight : y
  },
}

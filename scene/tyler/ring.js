import data from './ring.json' with { type: 'json' }
import { toBlock, toRiver } from './frame.js'

const { left, top, step, columns, rows, datum, unit, deltas } = data
export const ring = { left, top, step, columns, rows, right: left + step * (columns - 1), bottom: top + step * (rows - 1) }
const margin = 32
const bed = .7
const heights = new Float32Array(deltas.length)
for (let row = 0; row < rows; row++) {
  let sum = 0
  for (let i = row * columns; i < (row + 1) * columns; i++) {
    sum += deltas[i]
    heights[i] = datum + sum * unit
  }
}

export function ringHeight(x, z) {
  const u = Math.min(columns - 1.001, Math.max(0, (x - left) / step))
  const v = Math.min(rows - 1.001, Math.max(0, (z - top) / step))
  const i = Math.floor(u), j = Math.floor(v)
  const a = u - i, b = v - j
  const k = j * columns + i
  return (heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) +
    (heights[k + columns] * (1 - a) + heights[k + columns + 1] * a) * b
}

const inset = (x, z) => Math.min(x - ring.left, ring.right - x, z - ring.top, ring.bottom - z)

export function ringed(worldX, worldZ) {
  const [x, z] = toBlock(worldX, worldZ)
  return inset(x, z) > 0
}

export function ringFloor(worldX, worldZ) {
  const [x, z] = toBlock(worldX, worldZ)
  return inset(x, z) > margin ? ringHeight(x, z) : -Infinity
}

const corners = [[ring.left, ring.top], [ring.right, ring.top], [ring.right, ring.bottom], [ring.left, ring.bottom]].map(([x, z]) => toRiver(x, z))
export const ringGrade = {
  bounds: [
    Math.min(...corners.map(p => p[0])), Math.min(...corners.map(p => p[1])),
    Math.max(...corners.map(p => p[0])), Math.max(...corners.map(p => p[1])),
  ],
  spacing(worldX, worldZ) {
    return ringed(worldX, worldZ) ? 26 : Infinity
  },
  height(worldX, worldZ, y) {
    const [x, z] = toBlock(worldX, worldZ)
    const t = Math.min(1, Math.max(0, inset(x, z) / margin))
    return y + (ringHeight(x, z) - bed - y) * t * t * (3 - 2 * t)
  },
}

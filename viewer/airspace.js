// Heights occupied by fixed spans and city blocks. Multiple intervals
// per cell preserve the gap between a deck and a high cable. A second
// layer replaces cells around the open railway trusses.
import data from '../scene/river/clearance.json' with { type: 'json' }
import { unpack } from '../scene/river/encoding.js'
const key = (x, z) => (z >> 5) * 2048 + (x >> 5)
const index = (x, z) => ((z & 31) << 5) + (x & 31)
const wide = new Map(),
  detail = new Map()
const refine = 0xffffffff
const heights = new Int16Array(data.wide.length + data.detail.length + 1)
let n = 1
function load(bytes, tiles) {
  const input = unpack(bytes, false)
  let first = 0,
    lo = 0,
    hi = 0
  for (let i = 0; i < input.length;) {
    first += input[i++]
    const run = input[i++]
    lo += input[i++]
    hi += input[i++]
    const extra = run < 0 ? input[i++] * 2 : 0
    const start = n
    heights[n++] = 2 + extra
    heights[n++] = lo
    heights[n++] = hi
    for (let j = 0; j < extra; j++) heights[n++] = input[i++]
    const z = Math.round(first / 65536)
    let x = first - 65536 * z
    for (let j = 0; j < Math.abs(run); j++, x++) {
      const id = key(x, z)
      let tile = tiles.get(id)
      if (!tile) tiles.set(id, (tile = new Uint32Array(1024)))
      tile[index(x, z)] = start
      if (tiles === detail) wide.get(key(x >> 2, z >> 2))[index(x >> 2, z >> 2)] = refine
    }
    first += Math.abs(run)
  }
}
load(data.wide, wide)
load(data.detail, detail)
export function column(x, z) {
  const i = Math.floor(x * 0.5),
    j = Math.floor(z * 0.5)
  const value = wide.get(key(i, j))?.[index(i, j)] || 0
  if (value !== refine) return value
  const a = Math.floor(x * 2),
    b = Math.floor(z * 2)
  return detail.get(key(a, b))?.[index(a, b)] || 0
}
export function top(id) {
  return id ? heights[id + heights[id]] * 0.5 : -Infinity
}
export function solid(id, y, margin = 0.56) {
  const last = id + heights[id]
  for (let i = id + 1; i < last; i += 2) {
    if (y < heights[i] * 0.5 - margin) break
    if (y <= heights[i + 1] * 0.5 + margin) return true
  }
  return false
}

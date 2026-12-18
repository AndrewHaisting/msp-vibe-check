import { level } from './course.js'
export const cell = (i, j) => i * 1024 + j
export const bins = new Map()
export const xyz = []
export function ground(x, z) {
  const ids = bins.get(cell(Math.floor(x / 48), Math.floor(z / 48)))
  if (ids)
    for (let i = 0; i < ids.length; i += 3) {
      const a = ids[i],
        b = ids[i + 1],
        c = ids[i + 2]
      const dx = x - xyz[a],
        dz = z - xyz[a + 2]
      const bx = xyz[b] - xyz[a],
        bz = xyz[b + 2] - xyz[a + 2]
      const cx = xyz[c] - xyz[a],
        cz = xyz[c + 2] - xyz[a + 2]
      const inv = 1 / (bx * cz - bz * cx)
      const u = (dx * cz - dz * cx) * inv,
        v = (dz * bx - dx * bz) * inv
      if (u >= 0 && v >= 0 && u + v <= 1) return xyz[a + 1] * (1 - u - v) + xyz[b + 1] * u + xyz[c + 1] * v
    }
  return level(x, z) - 1
}

// Detailed ground inside the opening shot replaces portions of the
// coarser corridor mesh. Keep references to the actual vertex arrays:
// the shore and even its X spacing can vary with the quality setting.
export const overlays = []
export function floorHeight(x, z) {
  let top = ground(x, z)
  for (const height of overlays) top = Math.max(top, height(x, z))
  return top
}

// X advances at a fixed step, Z decreases down a column. Each row
// can follow a different curve. The diagonal goes from (0,0) to (1,1).
export function gridHeight(position, columns, rows, rowMajor = false) {
  const p = position.array
  const col = rowMajor ? 3 : 3 * rows
  const row = rowMajor ? -3 * columns : 3
  const start = rowMajor ? (rows - 1) * -row : 0
  const x0 = p[start],
    step = p[start + col] - x0
  return (x, z) => {
    const column = (x - x0) / step
    if (column < 0 || column > columns - 1) return -Infinity
    const i = Math.min(columns - 2, Math.floor(column))
    const left = start + col * i
    const u = column - i
    const edge = (j) => {
      const k = left + row * j + 2
      return p[k] + u * (p[k + col] - p[k])
    }
    let a = 0,
      b = rows - 1
    if (z > edge(a) || z < edge(b)) return -Infinity
    while (b - a > 1) {
      const mid = (a + b) >> 1
      if (z > edge(mid)) b = mid
      else a = mid
    }
    const v = (edge(a) - z) / (edge(a) - edge(b))
    const k = left + row * a + 1
    const lo = Math.min(u, v),
      hi = Math.max(u, v)
    return (1 - hi) * p[k] + (hi - lo) * p[k + (u > v ? col : row)] + lo * p[k + col + row]
  }
}

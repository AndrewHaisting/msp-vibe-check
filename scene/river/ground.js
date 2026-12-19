import { level } from './course.js'
export const cell = (i, j) => i * 1024 + j
const belowPool = (x, z) => level(x, z) - 1
export let ground = belowPool
export let nearbyFaces

// A contiguous list of triangle offsets for each 48 m cell. Index the
// same faces as the renderer, keeping full precision for height queries.
export function indexGround(xyz, faces) {
  const bin = n => Math.floor(n / 48)
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
  for (let i = 0; i < xyz.length; i += 3) {
    const x = bin(xyz[i]), z = bin(xyz[i + 2])
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, z)
    bottom = Math.max(bottom, z)
  }
  const width = right - left + 1
  const start = new Uint32Array(width * (bottom - top + 1) + 1)
  function collect(ids) {
    for (let i = faces.length - 3; i >= 0; i -= 3) {
      const a = faces[i] * 3, b = faces[i + 1] * 3, c = faces[i + 2] * 3
      const x0 = bin(Math.min(xyz[a], xyz[b], xyz[c]))
      const x1 = bin(Math.max(xyz[a], xyz[b], xyz[c]))
      const z0 = bin(Math.min(xyz[a + 2], xyz[b + 2], xyz[c + 2]))
      const z1 = bin(Math.max(xyz[a + 2], xyz[b + 2], xyz[c + 2]))
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          const k = (z - top) * width + x - left
          if (ids) ids[--start[k]] = i
          else start[k]++
        }
    }
  }
  // Count, sum to end offsets, then fill backwards to retain face order.
  collect()
  for (let k = 1; k < start.length; k++) start[k] += start[k - 1]
  const ids = new Uint32Array(start.at(-1))
  collect(ids)
  // Visit a face only in the first of the queried bins that contains
  // it. A long street or a large triangle can span many grid cells.
  nearbyFaces = (x0, z0, x1, z1, visit) => {
    const col = Math.max(left, bin(x0)), row = Math.max(top, bin(z0))
    for (let z = row; z <= Math.min(bottom, bin(z1)); z++) {
      for (let x = col; x <= Math.min(right, bin(x1)); x++) {
        const k = (z - top) * width + x - left
        for (let i = start[k]; i < start[k + 1]; i++) {
          const p = ids[i]
          const a = 3 * faces[p], b = 3 * faces[p + 1], c = 3 * faces[p + 2]
          const u = Math.min(xyz[a], xyz[b], xyz[c])
          const v = Math.min(xyz[a + 2], xyz[b + 2], xyz[c + 2])
          if ((x > col && u < x * 48) || (z > row && v < z * 48)) continue
          if (u > x1 || v > z1 || Math.max(xyz[a], xyz[b], xyz[c]) < x0 ||
              Math.max(xyz[a + 2], xyz[b + 2], xyz[c + 2]) < z0) continue
          visit(xyz, a, b, c)
        }
      }
    }
  }
  ground = (x, z) => {
    const col = bin(x), row = bin(z)
    if (col < left || col > right || row < top || row > bottom) return belowPool(x, z)
    const k = (row - top) * width + col - left
    for (let i = start[k]; i < start[k + 1]; i++) {
      const p = ids[i]
      const a = 3 * faces[p],
        b = 3 * faces[p + 1],
        c = 3 * faces[p + 2]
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
    return belowPool(x, z)
  }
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

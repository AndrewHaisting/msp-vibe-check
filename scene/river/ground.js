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

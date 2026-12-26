import { upperLevel } from './upper-pools.js'
import { MathUtils } from 'three'

const { clamp, smoothstep } = MathUtils

export function falls(x, z) {
  return 0.849 * (x - 611.4) - 0.529 * clamp(z + 153.7, -211, 133)
}
export function lower(x, z) {
  return 0.625 * (x - 1300) - 0.781 * clamp(z + 666.6, -140, 140)
}
export function ford(x, z) {
  return 0.915 * (x - 9228.3) + 0.404 * clamp(z + 48, -370, 190)
}
export function level(x, z) {
  const approach = Math.max(0, -x - 210) * 0.000294
  if (x < 210) return approach
  if (x < 900) return upperLevel(x, z)
  return (
    -15.93 -
    5.1 * smoothstep(lower(x, z), -2, 15) -
    1.0 * clamp((x - 1460) / 7550, 0, 1) -
    8.5 * smoothstep(ford(x, z), 0, 13)
  )
}

export const chambers = [
  [611.4, -153.7, 0.849, -0.529, -182, 137, 90, 113, -0.28],
  [1300, -666.6, 0.625, -0.781, -6, 46, 51, 71, -15.915],
  [9263, -126, 0.915, 0.404, -1, 138, 100, 147, -22.01],
]

export function surfaceLevel(x, z) {
  const h = level(x, z)
  for (const [cx, cz, a, b, from, to, left, right, y] of chambers) {
    const dx = x - cx,
      dz = z - cz
    if (Math.abs(dx) > 300 || Math.abs(dz) > 300) continue
    const u = a * dx + b * dz,
      t = -b * dx + a * dz
    if (u > from - 1 && u < to + 1 && t > left - 1 && t < right + 1) return Math.max(y, h)
  }
  return h
}

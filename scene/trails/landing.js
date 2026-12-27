import { MathUtils } from 'three'
import { level } from '../river/course.js'
import { project } from './alignment.js'

export const flatsFrame = [1935.8, -947.95, -0.2978, 0.95463]
export const flatsGrid = project(flatsFrame)
export const dockLevel = level(flatsFrame[0], flatsFrame[1]) + 0.644
export const lip = dockLevel + 0.783
export const court = [1864.14, -931.25, -0.3724, 0.9281]
export const courtGrid = project(court)
export const shelterFloors = [
  [-98.4, 29.61, -20.056],
  [21.4, 14.22, -19.956],
  [122.7, 26.6, -20.018],
]
const { lerp, smoothstep } = MathUtils
export const flatsGrade = {
  bounds: [1797, -984, 2088, -838],
  spacing(x, z) {
    const [u, v] = flatsGrid.inverse(x, z)
    if (v > 0 && v < 11 && u > -56 && u < 94) return v < 6.41 ? 1.118 : 2.198
    if (v > 9 && v < 82) return 3.456
    return Infinity
  },
  height(x, z, y) {
    const [u, v] = flatsGrid.inverse(x, z)
    const [a, b] = courtGrid.inverse(x, z)
    let h = y
    if (v > 1 && v < 23) {
      const near =
        smoothstep(v, 1.226, 2.963) *
        (1 - smoothstep(v, 7.58, 16.426)) *
        smoothstep(u, -62, -52) *
        (1 - smoothstep(u, 87, 95))
      h = lerp(h, lip - 0.02, near)
      if (v < 2.799 && u > -46 && u < 46) h = Math.min(h, lip - 0.167 + (v - 2.697) * 0.267)
    }
    for (const [sx, sz, top] of shelterFloors) {
      const r = Math.hypot(u - sx, v - sz)
      h = lerp(h, top - 0.049, 1 - smoothstep(r, 6.167, 11.81))
    }
    const lawn = 1 - smoothstep(Math.max(Math.abs(a) - 20.8, Math.abs(b) - 12.59), 0.535, 6.894)
    h = lerp(h, -19.547 + 0.0015 * b, lawn)
    const porch =
      1 - smoothstep(Math.max(Math.abs(u - 10.818) - 10.87, Math.abs(v - 70.947) - 6.989), -0.15, 7.219)
    return lerp(h, -18.973, porch)
  },
}

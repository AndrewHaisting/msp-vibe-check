import { MathUtils } from 'three'
import { towardCampus } from './campus.js'
const b = 0.225
const a = Math.sqrt(1 - b * b)
export const plazaPoint = (x, z) => [28 + a * x - b * z, -146 + b * x + a * z]
export const fromPlaza = ([x, z]) => [(x - 28) * a + (z + 146) * b, -(x - 28) * b + (z + 146) * a]
const [mx, mz] = towardCampus(28, -146)
const [q, r] = towardCampus(28 + a, -146 + b)
const c = q - mx,
  s = mz - r
export const museumFrame = [mx, mz, s, c]
export const toBluff = (x, z) => [mx + c * x + s * z, mz - s * x + c * z]
const local = (x, z) => [(x - mx) * c - (z - mz) * s, (x - mx) * s + (z - mz) * c]
export const museumBlock = (x, z) => Math.hypot(x - 2322.35, z + 1028.68) < 6
const { smoothstep, lerp } = MathUtils
export const museumGrade = {
  bounds: [2233, -1066, 2349, -938],
  spacing(x, z) {
    const [u, v] = local(x, z)
    return v > -21 && v < 51 && u > -18 && u < 47 ? 2.343 : Infinity
  },
  height(x, z, y) {
    const [u, v] = local(x, z)
    const fade =
      smoothstep(u, -16, -9) *
      (1 - smoothstep(u, 18, 49)) *
      smoothstep(v, -20, -6) *
      (1 - smoothstep(v, 41.5, 51))
    const road = -2.103 + 0.015 * smoothstep(v, -2, 4) + 0.441 * smoothstep(v, 6, 41)
    return lerp(y, road, fade)
  },
}
export function garageDrive(visit) {
  const line = (kind, w, rows) => {
    let station = 0
    const path = rows.map(([u, v, r], i) => {
      if (i) station += Math.hypot(u - rows[i - 1][0], v - rows[i - 1][1])
      const [x, z] = toBluff(u, v)
      return { x, z, y: null, station, half: r }
    })
    visit(kind, w, path, false, true)
  }
  line(16, 3.32, [
    [-1.3, -2.7, 4.86],
    [-1.3, 1, 4.86],
    [-1.3, 7, 4.7],
    [-1.3, 13],
    [-1.3, 31],
    [-1.3, 34.8, 4.67],
  ])
  line(17, 1.85, [
    [8.5, -2],
    [8.5, 4.6],
    [4.1, 6.7],
    [2.1, 12.1],
  ])
  line(5, 0.945, [
    [1.4, 31],
    [3.3, 26],
    [3.3, 13],
    [4.6, 9.1],
    [7.7, 7.2],
  ])
}

import { MathUtils } from 'three'
const { smoothstep, lerp, clamp } = MathUtils
export const cx = 802.6,
  cz = 1.9
const angle = Math.atan2(0.46575, 0.88492)
export const along = Math.cos(angle),
  across = Math.sin(angle)
export const millPoint = (s, d) => [cx + along * s - across * d, cz - across * s - along * d]
export const station = (x, z) => along * (x - cx) - across * (z - cz)
export const offset = (x, z) => -across * (x - cx) - along * (z - cz)
const edge = (x, a, b, band = 2) => smoothstep(x, a - band, a) * smoothstep(-x, -b - band, -b)
const channel = (s, d) => Math.abs(d - (55 + 0.086 * s))
export function pathGrade(s) {
  return -0.39 - 0.24 * smoothstep(s, 0, 94) + 0.51 * smoothstep(s, 153, 200)
}
function millGrade(s, d, y) {
  const upper = pathGrade(s)
  const rise = smoothstep(s, 66, 205)
  const flat = lerp(upper, -0.15, smoothstep(d, 1, 5))
  let land = flat - Math.max(0, d - 9) * (0.48 - 0.16 * rise)
  land = lerp(land, Math.max(-14.3, -12.88 - 0.36 * (d - 38.4)), smoothstep(d, 28 + 8 * rise, 37 + 14 * rise))
  const fill = edge(s, -15.8, 5.5, 1.12) * edge(d, 5, 24, 1.4)
  land = lerp(land, -0.06, fill)
  const west = -0.33 - Math.max(0, d - 13) * 0.13
  land = lerp(land, west, (1 - smoothstep(s, -19, -14)) * (1 - smoothstep(d, 39, 44)))
  const pit = -13.53 + 0.11 * Math.sin(s) * Math.sin(d)
  const lower =
    edge(s, -13.9, 66, 3) * smoothstep(d, s < 6 ? 23.5 : s < 19 ? 28 : 33, s < 6 ? 26.2 : s < 19 ? 31.2 : 36)
  land = lerp(land, pit, lower)
  const grade = s < 5 ? -13.8 : -13.4
  land = lerp(land, grade, edge(s, -22, 68, 5) * smoothstep(d, 39.5, 43))
  const cut = channel(s, d)
  const bank = lerp(7.34, 4.96, smoothstep(s, 36, 184))
  const race = edge(s, -21, 182, 3.7) * (1 - smoothstep(cut, bank - 1.1, bank + 1.2))
  const drain = edge(s, -12.6, 14.3, 2.4) * edge(d - 0.58 * s, 42, 47, 1.9)
  const grate = edge(s, 46, 51, 1.2) * edge(d, 36, 60, 1.2)
  const millpond = edge(s, -12.8, 4.6, 1.7) * edge(d, 37.1, 43.5, 2.3)
  const water = Math.max(race, drain, grate, millpond)
  const quay = lerp(-13.4, -11.8, smoothstep(d, 64, 73))
  land = lerp(land, quay, smoothstep(d, 56 + 0.074 * s, 64 + 0.084 * s))
  const apron = lerp(-12.96, -12.54, smoothstep(s, 34, 89))
  land = lerp(land, apron - 0.52, edge(s, 35, 93, 4) * edge(d - 0.158 * s, 60.5, 63.5, 3))
  land = lerp(land, -16.59, water)
  const peninsula = edge(s, 18, 65, 1) * edge(d, 41, 52.46, 1.37) * (1 - edge(s, 45.9, 51.1, 0.51))
  const spur = edge(s, -10.5, -3.21, 1.46) * edge(d, 47, 50.66, 1.33)
  const ledge = edge(s, -12.7, 8.3, 1) * edge(d - 0.23 * s, 60, 63.1, 1.43)
  land = lerp(land, -13.58, Math.max(peninsula, spur, ledge))
  const lip = d - 61.12 - 0.102 * s
  const heel = edge(s, 11, 88, 2) * edge(lip, 1.03, 3, 1.1)
  land = lerp(land, -13.86, heel)
  const portland = -0.24 - Math.min(4.31, Math.max(0, d - 12) * 0.125)
  land = lerp(land, portland, (1 - smoothstep(s, -24.8, -21.6)) * smoothstep(d, 6, 14))
  const inlet = edge(s, -17, -14.6, 3.3) * edge(d, 37, 41, 2)
  land = lerp(land, -16.31, inlet)
  const influence =
    edge(s, -22, 187, 11) * smoothstep(d, -16, -10) * (1 - smoothstep(d, 66 + 0.082 * s, 79 + 0.075 * s))
  const street = edge(s, -35, -25, 6) * edge(d, 8, 61, 13)
  const landing = edge(s, 34, 92, 8) * edge(d - 0.158 * s, 60.2, 64, 5)
  return lerp(y, land, Math.max(influence, landing, street))
}

export const millReach = {
  bounds: [715, -190, 1010, 53],
  spacing(x, z) {
    const s = station(x, z),
      d = offset(x, z)
    if (s < -42 || s > 205 || d < -17 || d > 91) return Infinity
    if (s < 73 && d > 19 && d < 68) return 2.05
    if (channel(s, d) < 12) return 2.51
    return 4.5
  },
  height(x, z, y, strata, index) {
    const s = station(x, z),
      d = offset(x, z)
    const h = millGrade(s, d, y)
    if (h !== y) {
      strata[index] = h + 15.93
      const sand = edge(s, -25, 73, 5) * edge(d, 27, 49, 5)
      strata[index + 1] = lerp(strata[index + 1], 5, sand)
      strata[index + 2] = Math.max(strata[index + 2], sand * 0.75)
      strata[index + 3] *= clamp((d - 67) * 0.17, 0, 1)
    }
    return h
  },
}

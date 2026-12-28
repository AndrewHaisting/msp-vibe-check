import { trackBed } from '../geography/rail-bed.js'
import { MathUtils } from 'three'

const sections = [
  [-348, 32.7, 1.4, 4, 6, 7, 8, 8, 18],
  [-272, 47.1, 1.4, 3, 6.5, 7.8, 8, 8.4, 21],
  [-209, 42.5, 1.5, 3.8, 6.6, 7, 7.5, 7.9, 20],
  [-180, 41.2, 1.9, 4, 6.5, 7.1, 7.1, 7.4, 23],
  [-144, 36, 2, 4.8, 6.6, 7, 7.2, 7.7, 19],
  [-127, 32.7, 2.4, 5.8, 6.8, 7, 7.4, 7.6, 18.6],
  [-100, 30.7, 1.5, 4, 6.6, 6.7, 7.5, 7.8, 15],
  [-83, 27, 1.8, 5.3, 6.7, 6.6, 7.5, 7.8, 12],
  [-66, 23.4, 2.7, 6.4, 6.4, 6.5, 7.5, 7.4, 13.1],
  [-46, 19.8, 2.6, 6, 6.2, 6.4, 7.4, 7.3, 14.4],
  [-25, 18, 1.9, 4, 6.4, 6.1, 6.1, 6.6, 16.8],
  [-12, 11.6, 2.6, 5.6, 6.2, 5.5, 5.9, 6.6, 18.2],
  [0, 7.9, 2.4, 5.3, 6.4, 4.9, 4.6, 6.8, 15.2],
  [12, 5.6, 2.7, 5.8, 7.3, 4.6, 3.8, 7.1, 16.2],
  [22, 4.8, 2.2, 4.1, 6.1, 5.5, 3.7, 5.9, 16.8],
  [30, 3.1, 2.2, 3.5, 4.3, 4.4, 2.8, 6.1, 15.5],
  [40, 3.4, 1.4, 2.3, 2.3, 2.3, 2.6, 5.6, 12],
  [60, 0.5, 1.1, 1.9, 2.1, 2.4, 2.4, 5.6, 0],
  [81, -1.3, 0.9, 1.9, 2, 2.3, 2.3, 6.8, 13],
  [91, -1.6, 1.3, 2.4, 2.3, 2.4, 2.2, 6.6, 16],
  [101, -2.1, 0.8, 2.1, 2.7, 2.6, 2.2, 3.5, 23],
  [117, -3.8, 0.5, 1.9, 2.7, 2.7, 2.5, 3.3, 19.9],
  [135, -12.3, 1.2, 2.5, 2.6, 2.9, 3.1, 3.6, 12],
  [158, -28.9, 0.6, 2.1, 2.5, 3.3, 4.1, 4.6, 20.4],
  [184, -41, 0.7, 1.9, 2.1, 2.8, 3.1, 3.1, 21],
  [220, -64.8, 1.1, 2.3, 2.8, 3.1, 3.4, 4.1, 17],
  [236, -74.5, 1.1, 2.3, 2.8, 3.1, 3.4, 4.1, 20],
]
const offsets = [0, 2, 7, 13, 22, 33, 52]
const { clamp, lerp } = MathUtils
function profile(x, column) {
  let j = 1
  while (j < sections.length - 1 && x > sections[j][0]) j++
  const a = sections[j - 1],
    b = sections[j]
  return lerp(a[column], b[column], clamp((x - a[0]) / (b[0] - a[0]), 0, 1))
}

export const canopy = (x) => profile(x, 8)
const landing = (x) => MathUtils.smoothstep(x, 33, 37.5) * (1 - MathUtils.smoothstep(x, 84.5, 89))
export const shore = (x) =>
  lerp(
    profile(x, 1) +
      0.32 * Math.sin(0.92 * x) +
      0.23 * Math.sin(1.47 * x + 1.4) +
      0.6 * Math.sin(0.21 * x - 0.27),
    0.95 - 0.103 * (x - 60.73),
    landing(x),
  )
export function bed(x, d) {
  if (d < 0) return d * 0.68
  let i = 1
  while (i < offsets.length - 1 && d > offsets[i]) i++
  const t = clamp((d - offsets[i - 1]) / (offsets[i] - offsets[i - 1]), 0, 1)
  const cross = lerp(i === 1 ? 0 : profile(x, i), profile(x, i + 1), t)
  const bump =
    0.12 * Math.sin(0.91 * x + 0.7 * d) +
    0.111 * Math.sin(1.32 * x - 1.8 * d) +
    0.055 * Math.sin(x * 5.12 + d)
  const ground = cross + bump * Math.min(1, d * 1.35)
  const extent = landing(x)
  if (!extent) return trackBed(x, shore(x) - d, ground)
  const inland = d - shore(x)
  const front = d < 6.55 ? d * 0.285 : 1.87 + clamp(inland - 5, 0, 19) * 0.024
  const rear = 2.32 + clamp(inland - 38.5, 0, 10) * 0.298 + clamp(inland - 51, 0, 14) * 0.293
  const ramp = inland < 37 ? front : rear - 1.51 * MathUtils.smoothstep(inland, 65, 76)
  return lerp(ground, ramp, extent * (1 - MathUtils.smoothstep(inland, 66, 89)))
}

import { MathUtils } from 'three'
import { alignment, project } from './alignment.js'

export const plymouthFrame = [-1053, 263, -0.121, 0.99265]
export const graco = -206.09,
  rice = 126.724
export const plymouth = alignment(
  plymouthFrame,
  [[0, 0, 0]],
  [
    [graco, 5.21, 0.0404],
    [-164, 6.891, 0.04024],
    [-102, 9.337, 0.0372],
    [-73, 10.29, 0.0291],
    [-28, 11.194, 0.012],
    [12, 11.461, 0],
    [43, 11.294, -0.01124],
    [87, 10.531, -0.0236],
    [rice, 9.291, -0.0386],
  ],
)
const grid = project(plymouthFrame)
export const passage = -173.825
export function trailPoint(u, d, y) {
  const [x, z] = grid.forward(u, passage + d)
  return [x, 2.311 + y, z]
}
const { smoothstep, lerp } = MathUtils
function approach(east) {
  const t0 = east ? graco : rice
  return {
    bounds: east ? [-1060, 21, -986, 113] : [-1101, 356, -1040, 432],
    spacing(x, z) {
      const [u, t] = grid.inverse(x, z)
      if (Math.abs(u) > 23) return Infinity
      if (Math.abs(t - t0) < 9.83 || (east && Math.abs(t - passage) < 7.3)) return 1.87
      return 4.23
    },
    height(x, z, y) {
      const [u, t] = grid.inverse(x, z)
      const d = Math.abs(u)
      const outward = (t - t0) * (east ? -1 : 1)
      let w =
        smoothstep(outward, -6.14, -1.263) *
        (1 - smoothstep(outward, 4.5, 21)) *
        (1 - smoothstep(d, 11.94, 19.04))
      const grade = plymouth.at(t).y - 0.042
      let h = lerp(y, grade, w)
      if (east) {
        const trail =
          (1 - smoothstep(Math.abs(t - passage), 4.38, 11.7)) * (1 - smoothstep(d, 18.199, 26.678))
        h = lerp(h, 2.278, trail)
        if (outward < 0)
          h = lerp(
            h,
            Math.min(h, grade - 0.22),
            smoothstep(-outward, 0.54, 2.178) * (1 - smoothstep(d, 11.2, 13.4)),
          )
      } else {
        const lower =
          (1 - smoothstep(Math.abs(t - 117.76 + u * 0.0537), 2.142, 4.557)) * (1 - smoothstep(d, 15, 22))
        h = lerp(h, 3.559 - 0.008 * u, lower)
      }
      if (east && u > 10 && u < 36) {
        const a =
          (1 - smoothstep(Math.abs(t + 191.88), 2.12, 4.88)) *
          smoothstep(u, 10, 12) *
          (1 - smoothstep(u, 31, 35))
        const floor = Math.max(1.986, 5.19 - 0.19 * (u - 11))
        h = lerp(h, floor, a)
      }
      return h
    },
  }
}
export const plymouthEnds = [approach(true), approach(false)]
export function lightPassage(field) {
  for (const u of [-8, -2, 4, 10]) {
    const [x, , z] = trailPoint(u, -0.535, 0)
    field.pool(x, z, 0.716)
    field.dab(x, z, 6.044, 0.727)
  }
}
export function lowerPassage(visit) {
  const add = (k, r, points) => {
    let station = 0
    const line = points.map(([u, v], i) => {
      if (i) station += Math.hypot(u - points[i - 1][0], v - points[i - 1][1])
      const [x, z] = grid.forward(u, v)
      return { x, z, station, y: null }
    })
    visit(k, r, line, false, true)
  }
  add(3, 1.52, [
    [-5.773, 126.348],
    [-6.11, 133.544],
    [-8.113, 142.394],
    [-11.931, 152.698],
    [-12.611, 158.29],
    [-12.951, 164.52],
  ])
  add(3, 1.15, [
    [-6.151, 126.45],
    [-8.582, 137.61],
    [-11.042, 143.46],
    [-14.27, 152.569],
  ])
  add(5, 1.064, [
    [-9.671, 125.802],
    [-10.361, 134.14],
  ])
  add(5, 1.04, [
    [10.214, 126.123],
    [10.442, 137.817],
  ])
  add(3, 0.58, [
    [-12.516, passage + 1.961],
    [12.832, passage + 1.939],
  ])
  add(4, 1.51, [
    [-13.06, -173.5],
    [-10.55, passage],
    [9.55, passage],
    [12.183, -174.1],
  ])
  add(5, 1.113, [
    [-34.6, -187.29],
    [-31.224, -182.19],
    [-26.353, -178.481],
    [-21.82, -176.55],
    [-14.35, -176.43],
    [-11.03, passage - 2.629],
    [12.47, passage - 2.629],
    [15.732, -176.471],
    [20.091, -177.74],
  ])
}

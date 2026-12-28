import { definePlace } from '../define.mjs'
import { firstPoint, westFrame } from '../../geography/third-grades.js'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { signFrame } from '../../library/ink.js'
import { streetPlate, stencil, trackMark } from '../../library/lanes.js'

const green = 0x253b35,
  base = 0x46403b,
  cream = 0xd6cbb1,
  steel = 0x343737
const y = (u, v) => {
  const p = firstPoint(u, v)
  return ground(p.x, p.z)
}
const face = signFrame(...westFrame)
function firstStreet({ make, landscape, signs }) {
  const fine = make.sections({ range: 211 })
  const pole = (x, z, h, y0, w = 0.186, tint = green) => fine.box(tint, x, y0 + 0.5 * h, z, w, h, w)
  const blade = streetPlate(signs, 'S 1st St', 0.797)
  const cross = streetPlate(signs, '3rd Ave S')
  const cycle = stencil(signs, true)
  function traffic(x, z, path, dir, at, height, go, sign) {
    const [dx, dz] = path
    const nx = -dz * dir,
      nz = dx * dir
    const p = (along, h, front = 0) => [x + dx * along + nx * front, h, z + dz * along + nz * front]
    const point = firstPoint(x, z)
    const floor = ground(point.x, point.z)
    landscape.shade(point.x, point.z, 1.06, 0.53)
    pole(x, z, height + 0.85, floor - 0.37, 0.187)
    pole(x, z, 1.4, floor - 0.25, 0.31)
    for (const [rise, w] of [
      [0.16, 0.397],
      [0.35, 0.391],
      [1.23, 0.32],
      [height, 0.272],
    ])
      fine.box(green, x, floor + rise, z, w, 0.148, w)
    const h = floor + height
    if (at > 2) {
      fine.beam(green, p(-0.072, h), p(at + 0.49, h), 0.139)
      fine.beam(green, p(0.03, h + 0.332), p(2, h), 0.042)
      fine.beam(green, p(0.02, h), p(0.02, h + 1.567), 0.096)
      fine.beam(green, p(0.02, h + 1.567), p(0.44, h + 2.094), 0.096)
      fine.beam(green, p(0.44, h + 2.094), p(1.807, h + 2.09), 0.092)
      fine.beam(steel, p(1.65, h + 2.03), p(2.381, h + 2.03), 0.44, 0.146)
      fine.beam(0xffe6c2, p(1.674, h + 1.953), p(2.354, h + 1.953), 0.364, 0.068, 1, 4.6)
      landscape.pool(point.x + dx * 2, point.z + dz * 2, 1.44)
      fine.beam(green, p(at * 0.43 - 1.152, h), p(at * 0.43 + 1.152, h), 0.12, 0.508)
      face(sign, p(at * 0.43, h, 0.073), 2.24, 0.481, nx, nz, 0.18)
    }
    function lamps(u, h, k) {
      fine.beam(green, p(0, h - 0.226), p(u, h - 0.226), 0.129)
      fine.beam(steel, p(u - 0.23 * k, h), p(u + 0.23 * k, h), 0.242, 1.221 * k)
      for (let i = -1; i <= 1; i++) {
        const active = go ? i === 1 : i === -1
        const a = h - i * 0.366 * k
        fine.beam(
          0x171b19,
          p(u - 0.167 * k, a + 0.13 * k, 0.17),
          p(u + 0.167 * k, a + 0.13 * k, 0.17),
          0.272,
          0.047,
        )
        const lamp = active ? (go ? 0x32ffd0 : 0xff2e14) : i > 0 ? 0x123c39 : i < 0 ? 0x51201e : 0x573f1d
        fine.beam(
          lamp,
          p(u - 0.112 * k, a, 0.14),
          p(u + 0.112 * k, a, 0.14),
          0.068,
          0.204 * k,
          0.814,
          active ? 3.4 : 0,
        )
      }
    }
    lamps(at, h, 1)
    lamps(0.365, floor + 3.05, 0.822)
    fine.box(0x292a2a, x, floor + 2.166, z, 0.412, 0.452, 0.38)
    fine.box(0xe69b52, ...p(0, floor + 2.16, 0.271), 0.162, 0.174, 0.084, 1.23, 2.3)
  }
  traffic(18.494, 35.773, [-0.941, 0.338], 1, 13.71, 6.13, true, blade)
  traffic(-6.86, 15.41, [0.996, -0.084], 1, 8.82, 5.96, true, blade)
  traffic(15.37, 17.13, [0.186, 0.983], 1, 9.55, 5.89, false, cross)
  traffic(-5.881, 44.11, [-0.274, -0.962], 1, 13.34, 6.04, false, cross)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = i * 3.25,
        b = a + 3.214
      const p = (v) => {
        const x = d * 7.43 + 0.079 * v
        return [x, y(x, v) + 0.083, v]
      }
      fine.beam(i % 2 ? 0xc2b39f : cream, p(a), p(b), 0.398, 0.222, 0.95, 0, 0.24)
      if (i < 4) {
        const x = d * 7.43 + 0.079 * a
        const h = y(x, a)
        fine.box(0xe8d6ab, x, h + 0.354, a + 0.064, 0.095, 0.631, 0.114)
        fine.box(0xffbb52, x, h + 0.557, a + 0.064, 0.128, 0.148, 0.147, 1, 0.255)
      }
    }
    const u = d * 8.943 + 0.53
    const mark = (dx, dz) => {
      const x = u + dx + dz * 0.08,
        v = 8.531 + dz
      const p = firstPoint(x, v)
      return [p.x, y(x, v) + 0.121, p.z]
    }
    trackMark(cycle, mark, d, -d, 1.574, 3.31)
    const rail = d < 0 ? -15.54 : 15.02
    fine.box(cream, rail, 13.149, 0.17, Math.abs(rail) * 0.444, 0.395, 0.62)
  }
  fine.box(cream, -0.372, 6.62, -1.857, 36.3, 13.197, 1.087, 0.986, 0, 3)
  for (const [x, h] of [
    [-16.92, 5.04],
    [-9.53, 4.76],
    [-3.2, 4.09],
    [4, 3.28],
    [10.17, 4.81],
    [14.13, 4.12],
  ]) {
    fine.box(0x91877b, x, 5.64, -2.431, 1.79, 8.25, 0.168, 0.81, 0, 0.3)
    fine.box(0x706963, x, 9.85, -2.447, 2.039, 0.353, 0.29, 0.87)
    fine.box(0x857970, x, h, -2.596, 2.01, 0.54, 0.397, 0.92)
  }
  for (const h of [1.35, 10.135, 12.937]) fine.box(0xbeb29f, -0.372, h, -2.31, 36.4, 0.232, 0.32)
  for (const [a, b, t] of [
    [-19.15, -12.09, 0.21],
    [12.06, 17.614, 0.067],
  ]) {
    for (let x = a; x <= b; x += 0.146) pole(x, t, 1.263, 13.216, 0.032, steel)
    for (const h of [13.324, 14.26, 14.449]) fine.box(base, (a + b) / 2, h, t, b - a, 0.092, 0.091)
  }
  for (const [x, v, dx, dz] of [
    [19.21, 36.161, 2.6, 2.4],
    [-5.83, 44.09, 4.25, 2.35],
    [15.3, 17.14, 2.41, 2.08],
  ]) {
    fine.box(0xafa594, x, y(x, v) - 0.189, v, dx, 0.629, dz, 1, 0, 0.211)
  }
  const p = firstPoint(17.9, 3.82)
  landscape.tree(p.x, y(17.9, 3.82) - 0.24, p.z, 11.43, 0.874, false)
}

export const site = definePlace({
  plantingOrder: 12,
  id: 'first-street', origin: westFrame.slice(0, 2), heading: Math.atan2(westFrame[2], westFrame[3]), floor: 13.2,
}, { skin: firstStreet })

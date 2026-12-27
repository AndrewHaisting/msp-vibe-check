import { ground } from './river/ground.js'
import { westIsland } from './trails/island-grade.js'
import { onStrip } from './trails/lines.js'
import { first } from './parkway/profile.js'
import { railOffset, roadside } from './river/rail-bed.js'
import * as T from 'three'
import { seedRandom, V } from './model.js'
import plan from './plan.json'
import grove from './grove.json'
import allee from './parkway/allee.json'
import { branches } from './grove.js'
import { interiorTrees } from './east-approach.js'
import { shore, canopy, bed } from './bank.js'

const { sin, cos } = Math
function settle(root) {
  if (root.x < -390 || root.x > 210 || root.z < -273 || root.z > 58) return
  const before = root.z
  const street = westIsland(root.x)
  if (street && root.x < -131 && Math.abs(street[0] - root.z) < 7.1 && root.z > 0) {
    root.z = street[0] + 7.16 + ((root.x ** 2 * 0.739) % 2.07)
  }
  const [x, z] = [root.x, root.z]
  if (onStrip(x, z, -0.15)) {
    for (let k = 0; k < 60; k++) {
      const a = k * 2.4,
        d = 1.65 + 0.129 * k
      const u = x + d * cos(a),
        v = z + d * sin(a)
      if (onStrip(u, v, -0.46) || ground(u, v) < 0.63 || Math.abs(railOffset(u, v)) < 9) continue
      root.x = u
      root.z = v
      break
    }
  }
  const inland = shore(root.x) - root.z
  if (root.x !== x || root.z !== before || inland > 7.1) {
    const slope =
      inland < 12 ? bed(root.x, inland) - 2.4 * T.MathUtils.smoothstep(inland, 7.5, 13) : -Infinity
    root.y = Math.max(ground(root.x, root.z), slope) - 0.34
  }
}
function nursery(record) {
  const random = seedRandom(5926)
  const between = (min, max) => min + (max - min) * random()
  return function tree(root, height, tier) {
    const u = railOffset(root.x, root.z)
    if (Math.abs(u) < 11) {
      const dx = (u < 0 ? -1 : 1) * (11 - Math.abs(u))
      root.x += dx * 0.979
      root.z += dx * 0.204
    }
    root.z = roadside(root.x, root.z)
    settle(root)
    const { x, z } = root
    if (x > 109 && x < 188 && z > -212 && z < -158 && onStrip(x,z,.12)) return
    if ((x-173.8)**2+(z+66.7)**2 < 191) return
    if (x > -181 && x < -147 && z > -34 && z < 12 && onStrip(x,z,.12)) return
    record({ x, y: root.y, z, height, spread: between(0.29, 0.43) * (tier === 0 ? 1 : 1.22) / .36, wet: random() < 0.23, form: 'bank' })
  }
}

function plant(tree) {
  const fitted = (x) => (x >= -131 && x < 38) || (x >= 87 && x < 111)
  const random = seedRandom(4429)
  const between = (min, max) => min + (max - min) * random()
  for (const [tier, gap, low, high] of [
    [0, 6.5, 3.9, 9],
    [1, 3.62, 1.14, 4.16],
    [2, 1.48, 0.43, 1.73],
    [2, 2.12, 1.93, 3.42],
  ]) {
    for (let x = -345; x < 236; x += gap * between(0.66, 1.4) * (Math.abs(x) > 148 ? 1.37 : 1)) {
      if (x > 34 && x < 84) continue
      const d = between(low, high)
      const base = bed(x, d) - 0.26
      const ceiling = canopy(x) - base
      const height =
        tier === 0
          ? Math.max(5, ceiling + between(-1.7, 1.2))
          : tier === 1
            ? Math.max(3.5, ceiling * between(0.48, 0.86))
            : between(1.28, 4.96)
      if (tier === 2 || !fitted(x)) tree(V(x, base, shore(x) - d), height, tier)
    }
  }
  for (let x = -324; x < 225; x += between(5.7, 11.5)) {
    if ((x > 29 && x < 85) || (x > -101 && x < -29)) continue
    const d = between(13, 21)
    const y = bed(x, d)
    if (!fitted(x)) tree(V(x, y - 0.25, shore(x) - d), Math.max(4, canopy(x) - y + between(-6.3, -0.6)), 1)
  }
  for (let j = 1; j < plan.west.length; j++) {
    const [a, b] = plan.west[j - 1],
      [u, v] = plan.west[j]
    const span = Math.hypot(u - a, v - b)
    for (let d = 0; d < span; d += between(5.1, 8.7)) {
      const x = a + ((u - a) * d) / span
      if (x >= first || x < -227 && x > -373) continue
      const z = b + ((v - b) * d) / span + (x > -227 && x < -172 ? 8.211 : x < -373 ? 10.142 : 5)
      if(!onStrip(x,z,.53))tree(V(x, ground(x,z)-.227, z), between(7.9, 16.7), 0)
    }
  }
}

export function riparianForest(record) {
  const tree = nursery(record)
  plant(tree)
  for (const [x, z, top] of [
    [-161, 12, 24],
    [-154, 7, 21],
    [-146, -15, 19],
    [-141, -4, 18],
    [-121, 5, 23],
    [-114, 6, 22],
    [-105, 4, 23],
    [-98, -1, 22],
    [-92, 2, 20],
  ]) {
    tree(V(x, 7.15, z), top - 7.15, 1)
  }
  for (const [x, z, h] of [
    [89, -49, 5.13],
    [91, -44, 3.2],
    [94, -49, 6.27],
    [98, -48, 4.96],
    [103, -52, 8.98],
    [107, -47.5, 8.56],
    [31, -47, 5.04],
    [28, -45, 4.24],
    [24, -49, 5.61],
    [35.8, -3, 1.72],
    [37, 2.6, 0.91],
    [84, -2, 1.52],
    [86, -3.3, 1.91],
  ]) {
    tree(V(x, bed(x, shore(x) - z) - 0.16, z), h, 2)
  }
  interiorTrees(tree)
  for (const [form, origin, data] of [...allee, ...grove]) {
    const limbs = branches(origin, data)
    let top = 0, reach = 1
    for (const { p } of limbs) {
      top = Math.max(top, p.y - origin[1] / 100)
      reach = Math.max(reach, Math.hypot(p.x - origin[0] / 100, p.z - origin[2] / 100))
    }
    record({ x: origin[0] / 100, y: origin[1] / 100, z: origin[2] / 100, height: top + .8, spread: reach / top / .36, wet: form === 'trail', form })
  }
}

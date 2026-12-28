import { ground } from './geography/ground.js'
import { westIsland } from './geography/island-grade.js'
import { onStrip } from './geography/lines.js'
import { parkTrees } from './parkway/canopy.js'
import { first } from './geography/parkway.js'
import { railOffset, roadside } from './geography/rail-bed.js'
import { woodland } from './river/woodland.js'
import { compact } from './quality.js'
import * as T from 'three'
import { batch, seedRandom, V } from './model.js'
import plan from './plan.json'
import { fittedForest } from './grove.js'
import { interiorTrees } from './east-approach.js'
import { shore, canopy, bed } from './river/shore.js'
import { foliage, barkMaterial } from './leaves.js'
import spraysURL from './assets/sprays.webp'
import barkURL from './assets/bark.webp'
import bladesURL from './assets/blades.webp'

const { sin, cos, PI } = Math
const up = V(0, 1, 0)
const colorRange = [0x596938, 0x536b35, 0x546140, 0x697f42, 0x5c7046, 0x506746, 0x758142, 0x536f42]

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
function nursery(scene, bark, stands, shade) {
  const random = seedRandom(5926)
  const between = (min, max) => min + (max - min) * random()
  const taper = new T.CylinderGeometry(0.63, 1, 1, compact ? 3 : 6, 1, true)
  const leader = new T.CylinderGeometry(0.86, 1, 1, compact ? 3 : 6, 1, true)
  taper.userData.twigs = leader.userData.twigs = true
  const limbs = new Map()
  let current
  const along = (angle, reach, rise) => V(cos(angle) * reach, rise, sin(angle) * reach)
  function stem(a, b, radius, tint, fitted) {
    if (compact && radius < 0.044) return
    const axis = b.clone().sub(a)
    const size = V(radius, axis.length() + radius * 0.91, radius)
    const q = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
    current.place(fitted ? leader : taper, bark, a.clone().lerp(b, 0.5), size, q, tint)
  }

  const distant = (x, z) => x < -130 || x > 141 || Math.abs(z) > 92
  function newStand(x, z) {
    const far = distant(x, z)
    const stand = Math.floor(x / (far ? 138 : 42)) + (z > 92 ? 100 : z < -92 ? 200 : far ? 300 : 0)
    if (!limbs.has(stand)) limbs.set(stand, batch(scene))
    current = limbs.get(stand)
    if (!stands.has(stand)) stands.set(stand, [])
    return stands.get(stand)
  }

  function tree(root, height, tier) {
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
    if (z < shore(x) - 8) shade(x, z, height, 0.87)
    const far = distant(x, z)
    const leaves = newStand(x, z)
    const willow = random() < 0.23
    const color = new T.Color(colorRange[Math.floor(random() * colorRange.length)]).multiplyScalar(
      between(0.65, 1.19),
    )
    const twist = between(0, 2 * PI)
    const spread = height * between(0.29, 0.43) * (tier === 0 ? 1 : 1.22)
    const drift = V(between(-0.14, 0.14), 0, between(-0.047, 0.21)).multiplyScalar(height)
    const length = Math.min(height * 0.43, (far ? 3.46 : 1.23) + height * 0.029)
    const leaderHeight = height - length * 0.81
    const radius = height * between(0.012, 0.025)
    const count = far ? 5 : tier === 0 ? 16 : tier === 1 ? 11 : 6
    const trunk = [root]
    for (let i = 1; i <= 4; i++) {
      const t = i / 4
      const end = root
        .clone()
        .addScaledVector(drift, t)
        .add(along(twist + i * 1.69, height * 0.033, leaderHeight * t))
      if (i < 4) stem(trunk[i - 1], end, radius * (1.31 - t))
      trunk.push(end)
    }
    for (let i = 0; i < count; i++) {
      const t = (i + random()) / count
      const angle = twist + i * 2.4 + between(-0.49, 0.49)
      const lift = 0.1 + 0.81 * t
      const hub = trunk[Math.floor(lift * 4)].clone().lerp(trunk[Math.ceil(lift * 4)], (lift * 4) % 1)
      if (i === count - 1 && lift > 0.75) stem(trunk[3], hub, radius * 0.32)
      const reach = spread * between(0.58, 1.22) * Math.sqrt(1 - t * t)
      const rise = leaderHeight * (0.29 * (1 - t) + between(-0.04, 0.126))
      const joint = hub.clone().add(along(angle + 0.22, reach * 0.43, rise * 0.62))
      const end = hub.clone().add(along(angle, reach * 0.83, rise))
      if (tier < 2) {
        stem(hub, joint, radius * (0.58 - 0.26 * t))
        stem(joint, end, radius * (0.41 - 0.21 * t))
      } else stem(hub, end, radius * 0.41)
      const forks = far ? 3 : tier === 0 ? 8 : tier === 1 ? 5 : 3
      const tint = color.clone().multiplyScalar(between(0.75, 1.23))
      for (let j = 0; j < forks; j++) {
        const side = angle + (j % 2 === 0 ? -1 : 1) * between(0.21, 1.45)
        const from = j === 0 ? end : (tier < 2 ? joint.clone() : hub.clone()).lerp(end, random())
        const bud = from.clone().add(along(side, reach * between(0.08, 0.62), length * between(-0.53, 0.62)))
        stem(from, bud, radius * (far ? 0.25 : 0.14))
        const sprays = far ? 4 : tier === 0 ? 7 : tier === 1 ? 6 : 4
        for (let k = 0; k < sprays; k++) {
          const azimuth = side + k * 2.4 + between(-0.37, 0.37)
          const dy = between(-0.79, 0.63) + t * 0.77 - (willow ? 0.28 : 0)
          const dir = along(azimuth, between(0.39, 1), dy).normalize()
          const axis = new T.Quaternion().setFromUnitVectors(up, dir)
          axis.multiply(new T.Quaternion().setFromAxisAngle(up, random() * PI * 2))
          const l = length * between(0.68, 1.24)
          const w = l * between(0.68, 1.05) * (willow ? 0.91 : 1.19)
          const tile =
            (willow ? 3 : Math.floor(random() * 3)) + (random() < 0.15 ? 0 : 4 + 4 * Math.floor(random() * 3))
          const matrix = new T.Matrix4().compose(bud, axis, V(w, l, l * 0.75))
          const pigment = tint.clone().multiplyScalar(between(0.77, 1.19))
          leaves.push({ matrix, pigment, tile })
        }
      }
    }
  }
  return {
    tree,
    finish() {
      fittedForest(stem, newStand)
      for (const group of limbs.values()) group.finish()
    },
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

export function riparianForest(scene, texture) {
  const [atlas, bark, blades] = [spraysURL, barkURL, bladesURL].map(texture)
  atlas.anisotropy = 2
  const time = { value: 0 },
    night = { value: 0 }
  const stands = new Map()
  const wood = barkMaterial(bark, time, night)
  const shade = woodland(scene, atlas, bark, time, night)
  const { tree, finish } = nursery(scene, wood, stands, shade)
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
  finish()
  foliage(scene, parkTrees(scene, wood, time), atlas, blades, time, night, true)
  return foliage(scene, stands, atlas, blades, time, night)
}

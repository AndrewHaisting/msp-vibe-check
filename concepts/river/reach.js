import * as T from 'three'
import plan from './plan.json'
import { V, batch, surface, seedRandom } from './model.js'

// Water returns outside the high-resolution bank mesh. These bends keep
// the upper pool in view when the visitor pans the whole way up or downriver.
export const west = [
  [-1420, 319],
  [-1240, 361],
  [-1040, 349],
  [-918, 341],
  [-830, 318],
  [-763, 292],
  [-692, 258],
  [-614, 229],
  [-555, 196],
  [-482, 154],
  [-431, 145],
  ...plan.west,
  [315, 103],
  [380, 98],
  [428, 93],
  [466, 86],
  [512, 70],
  [568, 46],
  [620, 32],
  [656, 12],
  [690, -11],
  [745, -76],
  [882, -137],
  [1050, -187],
]
export const east = [
  [-1420, 84],
  [-1320, 95],
  [-1240, 88],
  [-1120, 65],
  [-1054, 68],
  [-966, 98],
  [-853, 118],
  [-792, 98],
  [-714, 62],
  [-654, 36],
  [-604, 13],
  [-558, -12],
  [-545, -69],
  [-547, -147],
  [-525, -189],
  [-472, -241],
  [-376, -317],
  [-323, -337],
  [-226, -340],
  [-114, -335],
  [-3, -304],
  [94, -293],
  [177, -280],
  [272, -281],
  [333, -294],
  [397, -343],
  [454, -411],
  [522, -469],
  [613, -503],
  [746, -569],
  [966, -731],
  [1230, -863],
]

// In the middle distance a simpler group of woody sprays suffices. The
// island's northern and southern tips come from the mapped perimeter.
export function distantTrees(tree) {
  const random = seedRandom(12119)
  function line(points, offset, spacing, minHeight, maxHeight) {
    let rem = 0
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [u, v] = points[j]
      const len = Math.hypot(u - x, v - z)
      for (; rem < len; rem += spacing * (0.69 + random() * 0.72)) {
        const px = x + ((u - x) * rem) / len
        const pz = z + ((v - z) * rem) / len
        if (Math.abs(px + 237 + 0.205 * pz) < 7.5 || Math.abs(px - 434 + 0.12 * pz) < 16) continue
        const h = minHeight + random() * (maxHeight - minHeight)
        tree(V(px, 1.21, pz + offset * (0.34 + random())), h, 2)
      }
      rem -= len
    }
  }
  line(
    west.filter(([x]) => x < 30),
    1,
    3.7,
    3.7,
    8.7,
  )
  line(
    west.filter(([x]) => x > 555),
    6,
    10.2,
    9,
    18,
  )
  line(
    west.filter(([x]) => x < -372),
    6,
    7,
    10,
    26,
  )
  line(
    west.filter(([x]) => x > 221 && x < 605),
    4,
    7,
    6,
    15,
  )
  line(
    east.filter(([x]) => x < -520),
    -6,
    10,
    6,
    16,
  )
  line(
    east.filter(([x]) => x >= -550 && x < 479),
    -9,
    11,
    10,
    24,
  )
  line(
    plan.island.filter(([x, z]) => x < -335 && z > -130),
    -7,
    6.7,
    15,
    25,
  )
  line(
    plan.island.filter(([x, z]) => x > 234 && z > -218),
    -6,
    6.9,
    7,
    20,
  )
}

// BNSF crossing. X is the track normal, Z runs along the rails. The
// seven-panel through truss sits on the island end of the girder spans.
function railroad(scene, m) {
  const group = new T.Group()
  group.position.set(-245.5, 0, 42)
  group.rotation.y = -0.207
  scene.add(group)
  const { box, beam, finish } = batch(group)
  const iron = surface(0x392f29),
    steel = surface(0x4f4138)
  const lengths = [10.67, 52.12, 30.48, 22.25, 24.99, 13.4, 13.4]
  const rail = 7.43
  const span = lengths[1],
    pitch = span / 7
  for (const x of [-5.52, 5.52]) {
    for (let i = 0; i <= 7; i++) {
      const z = i * pitch
      if (i > 0 && i < 7) {
        box(iron, x, 12, z, 0.44, 9.86, 0.43)
        box(iron, 0, 16.76, z, 11.52, 0.4, 0.34)
        box(iron, x, 11.98, z, 0.64, 0.54, 0.6)
      }
      if (i === 7) continue
      const base = i === 0 || (i > 3 && i < 6) ? rail : 16.8,
        direction = 24.23 - base
      beam(iron, [x, base, z], [x, direction, z + pitch], 0.37)
      if (i > 0 && i < 6) {
        beam(steel, [x, rail, z + 0.5 * pitch], [x, 12.13, z + 0.5 * pitch], 0.19)
        beam(steel, [x, rail, z + (base === rail ? pitch : 0)], [x, 12.13, z + 0.5 * pitch], 0.21)
        if (i === 3) beam(steel, [x, direction, z], [x, base, z + pitch], 0.25)
        beam(iron, [x, 16.8, z], [-x, 16.8, z + pitch], 0.2)
      }
      box(iron, x, 7.22, z + pitch * 0.5, 0.76, 0.89, pitch)
    }
    box(iron, x, 16.82, span * 0.5, 0.64, 0.68, span - 2 * pitch)
  }
  let z = -lengths[0]
  for (const [i, length] of lengths.entries()) {
    const mid = z + length / 2
    box(steel, 0, rail - 0.36, mid, 11.2, 0.57, length)
    box(m.mortar, 0, 2.48, z, 13.28, 6.66, 2.48, 0x827564)
    box(m.stone, 0, 5.59, z, 13.51, 0.66, 2.85, 0x988771)
    for (const x of [-5, -1.5, 1.5, 5]) box(iron, x, 6.41, mid, 0.49, i === 1 ? 0.8 : 1.97, length)
    for (const side of [-1, 1]) {
      box(steel, side * 5.69, 7.93, mid, 0.15, 0.107, length)
      for (let d = 0; d < length; d += 2.1) box(steel, side * 5.69, 7.44, z + d, 0.095, 1.08, 0.095)
    }
    z += length
  }
  finish()
}

// Third Avenue. Sample the slight reverse curve by pier, then fit the
// concrete rib and spandrel silhouette independently in each bay.
function arches(scene, m, lamps) {
  const piers = [
    [414, -405, 14.2],
    [441, -349, 15.1],
    [457, -292, 15.7],
    [458, -236, 15.9],
    [454, -177, 15.9],
    [445, -119, 15.6],
    [437, -61, 15.2],
    [431, 0, 14.9],
    [425, 59, 14.4],
    [426, 112, 13.9],
    [448, 171, 13.3],
  ]
  const rock = surface(0x675b50)
  const { beam, box, finish } = batch(scene)
  for (let i = 1; i < piers.length; i++) {
    const [x, z, h] = piers[i - 1],
      [u, v, top] = piers[i]
    const length = Math.hypot(u - x, v - z)
    const a = Math.atan2(u - x, v - z)
    const cx = (u + x) * 0.5,
      cz = (z + v) * 0.5
    const road = (h + top) * 0.5
    box(m.mortar, cx, road - 0.54, cz, 25.65, 1.34, length + 1.5, 0xc8b59f, a)
    box(rock, x, 2.68, z, 27.1, 7.9, 3.48, 0xffffff, a)
    box(m.stone, x, 5.84, z, 27.7, 0.65, 3.97, 0xae9b85, a)
    box(rock, x, 1, z, 28.1, 2.26, 4.32, 0x978777, a)
    for (const side of [-1, 1])
      box(
        m.stone,
        x + 12.04 * side * Math.cos(a),
        road * 0.5 + 4,
        z - 12.04 * side * Math.sin(a),
        2.12,
        road - 5,
        2.37,
        0x978573,
        a,
      )
    for (const offset of [-10.2, 0, 10.2]) {
      const x0 = x + Math.cos(a) * offset,
        z0 = z - Math.sin(a) * offset
      const at = (t) => [x0 + (u - x) * t, 4.8 + (road - 7.21) * 4 * t * (1 - t), z0 + (v - z) * t]
      for (let j = 0; j < 20; j++) {
        const p = at(j / 20),
          q = at((j + 1) / 20)
        beam(rock, p, q, 1.54)
        if (j % 2 === 0 && p[1] < road - 1.6) beam(rock, p, [p[0], road - 0.6, p[2]], 1.18)
      }
    }
    for (const side of [-1, 1]) {
      const dx = 12.2 * Math.cos(a) * side,
        dz = -12.2 * Math.sin(a) * side
      box(rock, cx + dx, road + 0.61, cz + dz, 0.29, 0.94, length + 0.2, 0x908474, a)
      for (let j = 0; j < 2; j++) {
        const f = (j + 0.25) / 2
        const px = x + dx + (u - x) * f,
          pz = z + dz + (v - z) * f
        box(m.dark, px, road + 2.33, pz, 0.135, 4.72, 0.135)
        box(lamps, px, road + 4.84, pz, 0.39, 0.59, 0.39)
      }
    }
  }
  finish()
}

// The west edge has an abrupt, roughly three-metre step in the returns.
// Face the river with a segmented wall, cap and a narrow strip of railing.
function riverwalk(scene, m, lamps) {
  const { box, finish } = batch(scene)
  const random = seedRandom(802)
  const rail = surface(0x364540)
  for (let j = 1; j < west.length; j++) {
    const [x, z] = west[j - 1],
      [u, v] = west[j]
    if (x < -400 || x > 441) continue
    const width = Math.hypot(v - z, u - x)
    if (width < 0.5) continue
    const angle = Math.atan2(z - v, u - x),
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    function part(mat, t, depth, y, w, h, d, tint) {
      box(mat, x + t * (u - x) + dx * depth, y, z + t * (v - z) + dz * depth, w, h, d, tint, angle)
    }
    part(m.mortar, 0.5, -0.12, 1.46, width + 0.1, 3.34, 0.71, 0x766e5f)
    part(m.stone, 0.5, -0.27, 3.15, width + 0.16, 0.19, 0.93, 0xbcb5a6)
    part(m.stone, 0.5, -0.34, 0.24, width + 0.18, 0.69, 0.64, 0x4c4a41)
    for (let level = 0; level < 4; level++) {
      const n = Math.max(1, Math.floor(width / (1.56 + 0.23 * (level % 2))))
      for (let i = 0; i < n; i++) {
        const tint = new T.Color(0xa79c88).multiplyScalar(0.65 + random() * 0.37)
        part(
          m.stone,
          (i + 0.5) / n,
          -0.42,
          0.89 + level * 0.614,
          width / n - 0.023,
          0.6,
          0.396 + 0.064 * random(),
          tint,
        )
      }
    }
    for (const y of [3.45, 4.21]) part(rail, 0.5, 0.11, y, width + 0.08, 0.08, 0.068)
    for (let i = 0; i < width; i += 1.72) part(rail, i / width, 0.11, 3.74, 0.073, 1.04, 0.073)
    for (let i = 11; i < width; i += 25) {
      part(rail, i / width, 2.43, 5.39, 0.15, 4.91, 0.15)
      part(lamps, i / width, 2.43, 7.99, 0.45, 0.63, 0.45)
      part(rail, i / width, 2.43, 8.36, 0.68, 0.15, 0.68)
    }
  }
  finish()
}

export function crossings(scene, m) {
  const lamps = surface(0xbaad87)
  riverwalk(scene, m, lamps)
  railroad(scene, m)
  arches(scene, m, lamps)
  return (night) => lamps.emissive.set(night ? 0xffdc98 : 0).multiplyScalar(3.6)
}
